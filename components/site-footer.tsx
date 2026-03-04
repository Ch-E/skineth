import { Hexagon } from "lucide-react"

export function SiteFooter() {
  return (
    <footer className="border-t border-border bg-card">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 py-6 sm:flex-row">
        <div className="flex items-center gap-2">
          <Hexagon className="size-5 text-primary" strokeWidth={2.5} />
          <span className="text-sm font-semibold text-foreground">SkinVault</span>
          <span className="text-xs text-muted-foreground">
            CS2 Marketplace on Ethereum
          </span>
        </div>

        <div className="flex items-center gap-6">
          <a
            href="#"
            className="text-xs text-muted-foreground transition-colors hover:text-foreground"
          >
            Terms
          </a>
          <a
            href="#"
            className="text-xs text-muted-foreground transition-colors hover:text-foreground"
          >
            Privacy
          </a>
          <a
            href="#"
            className="text-xs text-muted-foreground transition-colors hover:text-foreground"
          >
            FAQ
          </a>
          <a
            href="#"
            className="text-xs text-muted-foreground transition-colors hover:text-foreground"
          >
            Discord
          </a>
        </div>

        <p className="text-xs text-muted-foreground">
          Not affiliated with Valve. All trademarks belong to their respective owners.
        </p>
      </div>
    </footer>
  )
}
