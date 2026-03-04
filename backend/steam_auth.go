package main

import (
	"crypto/rand"
	"encoding/base64"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"os"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/yohcop/openid-go"
)

// newUUID generates a random UUID v4.
func newUUID() string {
	b := make([]byte, 16)
	_, _ = rand.Read(b)
	b[6] = (b[6] & 0x0f) | 0x40 // version 4
	b[8] = (b[8] & 0x3f) | 0x80 // variant bits
	return fmt.Sprintf("%08x-%04x-%04x-%04x-%012x", b[0:4], b[4:6], b[6:8], b[8:10], b[10:])
}

// steamLoginHandler redirects the browser to Steam's OpenID login page.
// GET /api/v1/auth/steam/login
func steamLoginHandler(c *gin.Context) {
	backendURL := os.Getenv("BACKEND_URL")
	if backendURL == "" {
		backendURL = "http://localhost:8080"
	}
	returnURL := backendURL + "/api/v1/auth/steam/callback"
	realm := backendURL + "/"

	steamURL := "https://steamcommunity.com/openid/login" +
		"?openid.ns=http://specs.openid.net/auth/2.0" +
		"&openid.mode=checkid_setup" +
		"&openid.return_to=" + url.QueryEscape(returnURL) +
		"&openid.realm=" + url.QueryEscape(realm) +
		"&openid.identity=http://specs.openid.net/auth/2.0/identifier_select" +
		"&openid.claimed_id=http://specs.openid.net/auth/2.0/identifier_select"

	c.Redirect(http.StatusFound, steamURL)
}

// steamCallbackHandler handles the OpenID return from Steam.
// GET /api/v1/auth/steam/callback
func steamCallbackHandler(c *gin.Context) {
	fmt.Println("[AUTH] Steam callback received")

	// Reconstruct the full URL so openid-go can verify the assertion
	scheme := c.Request.Header.Get("X-Forwarded-Proto")
	if scheme == "" {
		scheme = "http"
	}
	fullURL := scheme + "://" + c.Request.Host + c.Request.RequestURI

	// ── 1. Verify OpenID assertion with Steam ──────────────────────────────────
	id, err := openid.Verify(fullURL, openid.NewSimpleDiscoveryCache(), openid.NewSimpleNonceStore())
	if err != nil {
		fmt.Println("[AUTH] OpenID verification failed:", err)
		frontendURL := os.Getenv("FRONTEND_URL")
		if frontendURL == "" {
			frontendURL = "http://localhost:3000"
		}
		c.Redirect(http.StatusFound, frontendURL+"/?login=error")
		return
	}

	// id = "https://steamcommunity.com/openid/id/76561198..."
	steamID := id[strings.LastIndex(id, "/")+1:]
	fmt.Println("[AUTH] Verified Steam ID:", steamID)

	// ── 2. Fetch player summary from Steam Web API ─────────────────────────────
	steamAPIKey := os.Getenv("STEAM_AUTH_API_KEY")
	if steamAPIKey == "" {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "STEAM_AUTH_API_KEY not set"})
		return
	}

	apiURL := fmt.Sprintf(
		"https://api.steampowered.com/ISteamUser/GetPlayerSummaries/v2/?key=%s&steamids=%s",
		steamAPIKey, steamID,
	)
	resp, err := http.Get(apiURL)
	if err != nil {
		c.JSON(http.StatusBadGateway, gin.H{"error": "Failed to contact Steam API"})
		return
	}
	defer resp.Body.Close()
	body, _ := io.ReadAll(resp.Body)

	var steamResp struct {
		Response struct {
			Players []struct {
				SteamID     string `json:"steamid"`
				PersonaName string `json:"personaname"`
				AvatarFull  string `json:"avatarfull"`
			} `json:"players"`
		} `json:"response"`
	}
	if err := json.Unmarshal(body, &steamResp); err != nil || len(steamResp.Response.Players) == 0 {
		c.JSON(http.StatusBadGateway, gin.H{"error": "Invalid Steam API response"})
		return
	}
	player := steamResp.Response.Players[0]
	fmt.Printf("[AUTH] Player: %s (%s)\n", player.PersonaName, player.SteamID)

	// ── 3. Upsert user into the database ──────────────────────────────────────
	ctx := c.Request.Context()
	_, err = dbpool.Exec(ctx, `
		INSERT INTO users (id, steam_id, username, avatar_url, created_at, last_login)
		VALUES ($1, $2, $3, $4, NOW(), NOW())
		ON CONFLICT (steam_id) DO UPDATE
		  SET username   = EXCLUDED.username,
		      avatar_url = EXCLUDED.avatar_url,
		      last_login = NOW()
	`, newUUID(), player.SteamID, player.PersonaName, player.AvatarFull)
	if err != nil {
		fmt.Println("[AUTH] DB upsert failed:", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "DB error", "details": err.Error()})
		return
	}
	fmt.Println("[AUTH] User upserted:", player.SteamID)

	// ── 4. Trigger background inventory refresh ───────────────────────────────
	go func(sid string) {
		fmt.Printf("[AUTH] Background inventory refresh scheduled for: %s\n", sid)
		time.Sleep(3 * time.Second)
		// refreshInventoryInBackground(sid) – implement when inventory module is added
	}(player.SteamID)

	// ── 5. Build base64 cookie and redirect to frontend ───────────────────────
	cookiePayload := map[string]interface{}{
		"steamId":  player.SteamID,
		"username": player.PersonaName,
		"avatar":   player.AvatarFull,
	}
	cookieJSON, _ := json.Marshal(cookiePayload)
	encodedCookie := base64.StdEncoding.EncodeToString(cookieJSON)
	encodedForURL := url.QueryEscape(encodedCookie)

	frontendURL := os.Getenv("FRONTEND_URL")
	if frontendURL == "" {
		frontendURL = "http://localhost:3000"
	}
	c.Redirect(http.StatusFound, frontendURL+"/?login=success&token="+encodedForURL)
}
