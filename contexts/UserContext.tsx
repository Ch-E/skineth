"use client"

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  ReactNode,
} from "react"

export interface SteamUser {
  steamId: string
  username: string
  avatar: string
}

interface UserContextType {
  user: SteamUser | null
  isLoading: boolean
  login: () => void
  logout: () => void
}

const UserContext = createContext<UserContextType | undefined>(undefined)

export function useUser() {
  const context = useContext(UserContext)
  if (context === undefined) throw new Error("useUser must be used within a UserProvider")
  return context
}

function parseToken(raw: string): SteamUser | null {
  try {
    const decoded = decodeURIComponent(raw)
    const json = JSON.parse(atob(decoded))
    if (!json.steamId) return null
    return {
      steamId: json.steamId,
      username: (json.username ?? "").replace(/\+/g, " "),
      avatar: json.avatar ?? "",
    }
  } catch {
    return null
  }
}

export function UserProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<SteamUser | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    if (typeof window === "undefined") return

    // Token arrives in URL after Steam redirects back from the Go backend
    const params = new URLSearchParams(window.location.search)
    const token = params.get("token")

    if (token) {
      const parsed = parseToken(token)
      if (parsed) {
        document.cookie = `steam_user=${encodeURIComponent(decodeURIComponent(token))}; path=/; max-age=${60 * 60 * 24 * 7}; SameSite=Lax`
        setUser(parsed)
      }
      window.history.replaceState({}, "", "/")
      setIsLoading(false)
      return
    }

    // Restore session from cookie on subsequent page loads
    const match = document.cookie.match(/steam_user=([^;]+)/)
    if (match) {
      const parsed = parseToken(match[1])
      if (parsed) setUser(parsed)
    }
    setIsLoading(false)
  }, [])

  function login() {
    const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:8080"
    window.location.href = `${backendUrl}/api/v1/auth/steam/login`
  }

  function logout() {
    setUser(null)
    document.cookie = "steam_user=; path=/; max-age=0"
    window.location.href = "/"
  }

  return (
    <UserContext.Provider value={{ user, isLoading, login, logout }}>
      {children}
    </UserContext.Provider>
  )
}
