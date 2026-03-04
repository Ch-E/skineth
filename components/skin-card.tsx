"use client"

import { ShoppingCart } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"

export interface SkinItem {
  id: string
  name: string
  weapon: string
  image: string
  price: number
  wear: string
  rarity: "consumer" | "industrial" | "mil-spec" | "restricted" | "classified" | "covert" | "contraband"
  float?: number
  stattrak?: boolean
  seller?: string
}

const rarityColors: Record<string, string> = {
  consumer: "border-b-[#b0c3d9]",
  industrial: "border-b-[#5e98d9]",
  "mil-spec": "border-b-[#4b69ff]",
  restricted: "border-b-[#8847ff]",
  classified: "border-b-[#d32ce6]",
  covert: "border-b-[#eb4b4b]",
  contraband: "border-b-[#e4ae39]",
}

const rarityBgColors: Record<string, string> = {
  consumer: "bg-[#b0c3d9]/10",
  industrial: "bg-[#5e98d9]/10",
  "mil-spec": "bg-[#4b69ff]/10",
  restricted: "bg-[#8847ff]/10",
  classified: "bg-[#d32ce6]/10",
  covert: "bg-[#eb4b4b]/10",
  contraband: "bg-[#e4ae39]/10",
}

interface SkinCardProps {
  skin: SkinItem
  mode?: "marketplace" | "inventory" | "stall"
  onAction?: (skin: SkinItem) => void
}

export function SkinCard({ skin, mode = "marketplace", onAction }: SkinCardProps) {
  return (
    <div
      className={cn(
        "group relative flex flex-col overflow-hidden rounded-lg border-b-2 bg-card transition-all hover:shadow-lg hover:shadow-primary/5",
        rarityColors[skin.rarity],
        "border border-border hover:border-primary/30"
      )}
    >
      {/* StatTrak badge */}
      {skin.stattrak && (
        <Badge className="absolute left-2 top-2 z-10 border-0 bg-[#cf6a32] text-[10px] font-bold text-foreground">
          StatTrak
        </Badge>
      )}

      {/* Image Area */}
      <div className={cn("relative flex items-center justify-center px-4 py-6", rarityBgColors[skin.rarity])}>
        <img
          src={skin.image}
          alt={`${skin.weapon} | ${skin.name}`}
          className="h-24 w-auto object-contain transition-transform group-hover:scale-110"
          draggable={false}
        />
      </div>

      {/* Info Area */}
      <div className="flex flex-1 flex-col gap-1.5 p-3">
        <p className="text-xs text-muted-foreground">{skin.weapon}</p>
        <p className="text-sm font-semibold leading-tight text-foreground">{skin.name}</p>
        <p className="text-[11px] text-muted-foreground">
          {skin.wear}
          {skin.float !== undefined && (
            <span className="ml-1 font-mono text-muted-foreground/70">
              {skin.float.toFixed(4)}
            </span>
          )}
        </p>

        <div className="mt-auto flex items-center justify-between pt-2">
          <div className="flex items-center gap-1">
            <EthSmall />
            <span className="font-mono text-sm font-bold text-foreground">
              {skin.price.toFixed(3)}
            </span>
          </div>

          {mode === "marketplace" && (
            <button
              onClick={() => onAction?.(skin)}
              className="flex size-8 items-center justify-center rounded-md bg-primary/10 text-primary transition-colors hover:bg-primary hover:text-primary-foreground"
              aria-label="Add to cart"
            >
              <ShoppingCart className="size-4" />
            </button>
          )}

          {mode === "inventory" && (
            <button
              onClick={() => onAction?.(skin)}
              className="rounded-md bg-primary/10 px-3 py-1 text-xs font-medium text-primary transition-colors hover:bg-primary hover:text-primary-foreground"
            >
              List
            </button>
          )}

          {mode === "stall" && (
            <button
              onClick={() => onAction?.(skin)}
              className="rounded-md bg-destructive/10 px-3 py-1 text-xs font-medium text-destructive transition-colors hover:bg-destructive hover:text-foreground"
            >
              Delist
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

function EthSmall() {
  return (
    <svg width="10" height="10" viewBox="0 0 256 417" className="text-eth">
      <path fill="currentColor" d="M127.961 0l-2.795 9.5v275.668l2.795 2.79 127.962-75.638z" opacity="0.6" />
      <path fill="currentColor" d="M127.962 0L0 212.32l127.962 75.639V154.158z" />
      <path fill="currentColor" d="M127.961 312.187l-1.575 1.92v98.199l1.575 4.601L256 236.587z" opacity="0.6" />
      <path fill="currentColor" d="M127.962 416.905v-104.72L0 236.585z" />
    </svg>
  )
}
