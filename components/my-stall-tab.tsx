"use client"

import { useState } from "react"
import { Store, TrendingUp, Clock, DollarSign } from "lucide-react"
import { SkinCard, type SkinItem } from "@/components/skin-card"
import { stallSkins } from "@/lib/mock-data"

export function MyStallTab() {
  const [listedSkins, setListedSkins] = useState(stallSkins)

  const totalListedValue = listedSkins.reduce((sum, skin) => sum + skin.price, 0)

  const handleDelist = (skin: SkinItem) => {
    setListedSkins((prev) => prev.filter((s) => s.id !== skin.id))
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Stall Header */}
      <div>
        <h2 className="text-xl font-bold text-foreground">My Stall</h2>
        <p className="text-sm text-muted-foreground">
          Manage your active listings and track sales
        </p>
      </div>

      {/* Stall Stats */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StallStatCard
          icon={<Store className="size-4 text-primary" />}
          label="Active Listings"
          value={listedSkins.length.toString()}
        />
        <StallStatCard
          icon={<DollarSign className="size-4 text-primary" />}
          label="Total Value"
          value={`${totalListedValue.toFixed(3)} ETH`}
        />
        <StallStatCard
          icon={<TrendingUp className="size-4 text-success" />}
          label="Items Sold"
          value="47"
        />
        <StallStatCard
          icon={<Clock className="size-4 text-warning" />}
          label="Avg. List Time"
          value="3.2 hrs"
        />
      </div>

      {/* Listed Items */}
      {listedSkins.length > 0 ? (
        <>
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">
              <span className="font-medium text-foreground">{listedSkins.length}</span>{" "}
              active listings
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
            {listedSkins.map((skin) => (
              <SkinCard
                key={skin.id}
                skin={skin}
                mode="stall"
                onAction={handleDelist}
              />
            ))}
          </div>
        </>
      ) : (
        <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border bg-card/50 py-20">
          <Store className="mb-4 size-12 text-muted-foreground/40" />
          <p className="text-lg font-medium text-foreground">No active listings</p>
          <p className="mt-1 max-w-sm text-center text-sm text-muted-foreground">
            Go to your inventory to list items for sale on the marketplace.
          </p>
        </div>
      )}
    </div>
  )
}

function StallStatCard({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode
  label: string
  value: string
}) {
  return (
    <div className="flex items-center gap-3 rounded-lg border border-border bg-card p-3">
      <div className="flex size-9 items-center justify-center rounded-md bg-secondary">
        {icon}
      </div>
      <div>
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="font-mono text-sm font-bold text-foreground">{value}</p>
      </div>
    </div>
  )
}
