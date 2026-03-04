"use client"

import { useState } from "react"
import { Search, SlidersHorizontal, X } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { SkinCard, type SkinItem } from "@/components/skin-card"
import {
  marketplaceSkins,
  weaponCategories,
  wearConditions,
  sortOptions,
} from "@/lib/mock-data"

export function MarketplaceTab() {
  const [searchQuery, setSearchQuery] = useState("")
  const [activeCategory, setActiveCategory] = useState("All")
  const [activeWear, setActiveWear] = useState("All")
  const [activeSort, setActiveSort] = useState("price-asc")
  const [showFilters, setShowFilters] = useState(false)

  const filteredSkins = marketplaceSkins
    .filter((skin) => {
      const matchesSearch =
        skin.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        skin.weapon.toLowerCase().includes(searchQuery.toLowerCase())
      const matchesWear = activeWear === "All" || skin.wear === activeWear
      return matchesSearch && matchesWear
    })
    .sort((a, b) => {
      switch (activeSort) {
        case "price-asc":
          return a.price - b.price
        case "price-desc":
          return b.price - a.price
        case "float-asc":
          return (a.float ?? 1) - (b.float ?? 1)
        default:
          return 0
      }
    })

  const handleAddToCart = (skin: SkinItem) => {
    console.log("Added to cart:", skin.name)
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Stats Banner */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard label="Listed Items" value="12,847" />
        <StatCard label="24h Volume" value="142.5 ETH" />
        <StatCard label="Active Traders" value="3,291" />
        <StatCard label="Avg. Savings" value="23%" accent />
      </div>

      {/* Search & Filter Bar */}
      <div className="flex flex-col gap-3">
        <div className="flex items-center gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search skins, weapons, collections..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="h-10 bg-secondary pl-10 text-foreground placeholder:text-muted-foreground border-border focus-visible:ring-primary"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                <X className="size-4" />
              </button>
            )}
          </div>

          <Button
            variant="outline"
            size="default"
            className="gap-2 border-border text-foreground hover:bg-secondary"
            onClick={() => setShowFilters(!showFilters)}
          >
            <SlidersHorizontal className="size-4" />
            <span className="hidden sm:inline">Filters</span>
          </Button>

          <select
            value={activeSort}
            onChange={(e) => setActiveSort(e.target.value)}
            className="h-10 rounded-md border border-border bg-secondary px-3 text-sm text-foreground outline-none focus:ring-2 focus:ring-primary"
          >
            {sortOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        {/* Expanded Filters */}
        {showFilters && (
          <div className="flex flex-col gap-4 rounded-lg border border-border bg-card p-4">
            <div>
              <p className="mb-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Category
              </p>
              <div className="flex flex-wrap gap-2">
                {weaponCategories.map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setActiveCategory(cat)}
                    className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                      activeCategory === cat
                        ? "bg-primary text-primary-foreground"
                        : "bg-secondary text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="mb-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Condition
              </p>
              <div className="flex flex-wrap gap-2">
                {wearConditions.map((wear) => (
                  <button
                    key={wear}
                    onClick={() => setActiveWear(wear)}
                    className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                      activeWear === wear
                        ? "bg-primary text-primary-foreground"
                        : "bg-secondary text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {wear}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Active Filters */}
      {(activeCategory !== "All" || activeWear !== "All") && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Active:</span>
          {activeCategory !== "All" && (
            <Badge
              variant="secondary"
              className="cursor-pointer gap-1 bg-secondary text-foreground hover:bg-secondary/80"
              onClick={() => setActiveCategory("All")}
            >
              {activeCategory}
              <X className="size-3" />
            </Badge>
          )}
          {activeWear !== "All" && (
            <Badge
              variant="secondary"
              className="cursor-pointer gap-1 bg-secondary text-foreground hover:bg-secondary/80"
              onClick={() => setActiveWear("All")}
            >
              {activeWear}
              <X className="size-3" />
            </Badge>
          )}
        </div>
      )}

      {/* Results Count */}
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          Showing{" "}
          <span className="font-medium text-foreground">{filteredSkins.length}</span>{" "}
          items
        </p>
      </div>

      {/* Skin Grid */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
        {filteredSkins.map((skin) => (
          <SkinCard
            key={skin.id}
            skin={skin}
            mode="marketplace"
            onAction={handleAddToCart}
          />
        ))}
      </div>

      {filteredSkins.length === 0 && (
        <div className="flex flex-col items-center justify-center py-20">
          <Search className="mb-4 size-12 text-muted-foreground/50" />
          <p className="text-lg font-medium text-foreground">No skins found</p>
          <p className="text-sm text-muted-foreground">
            Try adjusting your search or filters
          </p>
        </div>
      )}
    </div>
  )
}

function StatCard({
  label,
  value,
  accent = false,
}: {
  label: string
  value: string
  accent?: boolean
}) {
  return (
    <div className="rounded-lg border border-border bg-card p-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p
        className={`mt-1 font-mono text-lg font-bold ${
          accent ? "text-primary" : "text-foreground"
        }`}
      >
        {value}
      </p>
    </div>
  )
}
