package main

import (
	"fmt"
	"os"

	"github.com/gin-gonic/gin"
	"github.com/joho/godotenv"
)

func main() {
	// Load .env from backend dir, then fall back to root .env.local
	_ = godotenv.Load(".env")
	_ = godotenv.Load("../.env.local")

	// Initialise DB and run migrations
	if err := initDB(); err != nil {
		panic("Failed to connect to database: " + err.Error())
	}
	defer dbpool.Close()
	fmt.Println("[INIT] Database connected")

	r := gin.Default()

	// CORS – allow the Next.js frontend and local dev
	r.Use(func(c *gin.Context) {
		origin := c.GetHeader("Origin")
		if origin == "" {
			origin = "http://localhost:3000"
		}
		c.Header("Access-Control-Allow-Origin", origin)
		c.Header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS")
		c.Header("Access-Control-Allow-Headers", "Content-Type, Authorization")
		c.Header("Access-Control-Allow-Credentials", "true")

		if c.Request.Method == "OPTIONS" {
			c.AbortWithStatus(204)
			return
		}
		c.Next()
	})

	api := r.Group("/api/v1")

	// Steam OpenID authentication
	api.GET("/auth/steam/login", steamLoginHandler)
	api.GET("/auth/steam/callback", steamCallbackHandler)

	// Health check
	api.GET("/health", func(c *gin.Context) {
		c.JSON(200, gin.H{"status": "ok"})
	})

	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}
	fmt.Printf("[INIT] SkinETH backend listening on :%s\n", port)
	if err := r.Run(":" + port); err != nil {
		panic(err)
	}
}
