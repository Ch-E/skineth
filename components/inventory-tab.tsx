"use client"

import { useState } from "react"
import { Search, RefreshCw, Package, ArrowUpRight } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { SkinCard, type SkinItem } from "@/components/skin-card"
import { inventorySkins } from "@/lib/mock-data"

export function InventoryTab() {
  const [searchQuery, setSearchQuery] = useState("")

  const filteredSkins = inventorySkins.filter(
    (skin) =>
      skin.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      skin.weapon.toLowerCase().includes(searchQuery.toLowerCase())
  )

  const totalValue = inventorySkins.reduce((sum, skin) => sum + skin.price, 0)

  const handleList = (skin: SkinItem) => {
    console.log("Listing skin:", skin.name)
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Inventory Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-foreground">Steam Inventory</h2>
          <p className="text-sm text-muted-foreground">
            {inventorySkins.length} items{" "}
            <span className="mx-1 text-border">|</span>
            Est. value:{" "}
            <span className="font-mono font-semibold text-foreground">
              {totalValue.toFixed(3)} ETH
            </span>
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="sm"
            className="gap-2 border-border text-foreground hover:bg-secondary"
          >
            <RefreshCw className="size-4" />
            Sync Inventory
          </Button>
          <Button
            size="sm"
            className="gap-2 bg-primary text-primary-foreground hover:bg-primary/90"
          >
            <ArrowUpRight className="size-4" />
            List All
          </Button>
        </div>
      </div>

      {/* Search */}
      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder="Search your inventory..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="h-10 bg-secondary pl-10 text-foreground placeholder:text-muted-foreground border-border focus-visible:ring-primary"
        />
      </div>

      {/* Grid */}
      {filteredSkins.length > 0 ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
          {filteredSkins.map((skin) => (
            <SkinCard
              key={skin.id}
              skin={skin}
              mode="inventory"
              onAction={handleList}
            />
          ))}
        </div>
      ) : (
        <EmptyState
          title="No items found"
          description={
            searchQuery
              ? "Try a different search term"
              : "Connect your Steam account and sync your inventory to get started."
          }
        />
      )}
    </div>
  )
}

function EmptyState({
  title,
  description,
}: {
  title: string
  description: string
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border bg-card/50 py-20">
      <Package className="mb-4 size-12 text-muted-foreground/40" />
      <p className="text-lg font-medium text-foreground">{title}</p>
      <p className="mt-1 max-w-sm text-center text-sm text-muted-foreground">
        {description}
      </p>
    </div>
  )
}
