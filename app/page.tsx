"use client"

import { useState } from "react"
import { SiteHeader } from "@/components/site-header"
import { MarketplaceTab } from "@/components/marketplace-tab"
import { InventoryTab } from "@/components/inventory-tab"
import { MyStallTab } from "@/components/my-stall-tab"
import { SiteFooter } from "@/components/site-footer"

export default function Home() {
  const [activeTab, setActiveTab] = useState("marketplace")

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <SiteHeader activeTab={activeTab} onTabChange={setActiveTab} />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6">
        {activeTab === "marketplace" && <MarketplaceTab />}
        {activeTab === "inventory" && <InventoryTab />}
        {activeTab === "my-stall" && <MyStallTab />}
      </main>

      <SiteFooter />
    </div>
  )
}
