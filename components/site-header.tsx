"use client"

import {
  User,
  Plus,
  Minus,
  ArrowLeftRight,
  FileText,
  HelpCircle,
  LogOut,
  LogIn,
  ChevronDown,
  ShoppingCart,
  Hexagon,
} from "lucide-react"
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { useUser } from "@/contexts/UserContext"

interface SiteHeaderProps {
  activeTab: string
  onTabChange: (tab: string) => void
}

export function SiteHeader({ activeTab, onTabChange }: SiteHeaderProps) {
  const { user, isLoading, login, logout } = useUser()

  const navItems = [
    { id: "marketplace", label: "Marketplace" },
    { id: "inventory", label: "Inventory" },
    { id: "my-stall", label: "My Stall" },
  ]

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4">
        {/* Logo */}
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-2">
            <Hexagon className="size-7 text-primary" strokeWidth={2.5} />
            <span className="text-lg font-bold tracking-tight text-foreground">
              SkinETH
            </span>
          </div>
          <span className="ml-1 rounded bg-primary/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold tracking-wider text-primary">
            ETH
          </span>
        </div>

        {/* Navigation Tabs */}
        <nav className="hidden items-center gap-1 md:flex">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => onTabChange(item.id)}
              className={`relative rounded-md px-4 py-2 text-sm font-medium transition-colors ${
                activeTab === item.id
                  ? "text-primary"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {item.label}
              {activeTab === item.id && (
                <span className="absolute inset-x-2 -bottom-[13px] h-0.5 rounded-full bg-primary" />
              )}
            </button>
          ))}
        </nav>

        {/* Right Side: Balance + Cart + User */}
        <div className="flex items-center gap-3">
          {!isLoading && user ? (
            <>
              {/* ETH Balance */}
              <div className="hidden items-center gap-1.5 rounded-md bg-secondary px-3 py-1.5 sm:flex">
                <EthIcon />
                <span className="font-mono text-sm font-semibold text-foreground">
                  0.42
                </span>
              </div>

              {/* Cart */}
              <Button variant="ghost" size="icon" className="relative text-muted-foreground hover:text-foreground">
                <ShoppingCart className="size-5" />
                <span className="absolute -right-0.5 -top-0.5 flex size-4 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground">
                  2
                </span>
              </Button>

              {/* User Dropdown */}
              <UserDropdown user={user} onLogout={logout} />
            </>
          ) : (
            <Button
              onClick={login}
              disabled={isLoading}
              className="gap-2 bg-primary text-primary-foreground hover:bg-primary/90"
            >
              <LogIn className="size-4" />
              <span className="hidden sm:inline">Sign in with Steam</span>
              <span className="sm:hidden">Sign in</span>
            </Button>
          )}
        </div>
      </div>

      {/* Mobile Navigation */}
      <div className="flex border-t border-border md:hidden">
        {navItems.map((item) => (
          <button
            key={item.id}
            onClick={() => onTabChange(item.id)}
            className={`flex-1 py-2.5 text-center text-sm font-medium transition-colors ${
              activeTab === item.id
                ? "border-b-2 border-primary text-primary"
                : "text-muted-foreground"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>
    </header>
  )
}

function UserDropdown({ user, onLogout }: { user: { username: string; avatar: string } | null; onLogout: () => void }) {
  const initials = user?.username?.slice(0, 2).toUpperCase() ?? "??"
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button className="flex items-center gap-2 rounded-md px-2 py-1.5 transition-colors hover:bg-secondary outline-none">
          <Avatar className="size-8 border border-border">
            <AvatarImage src={user?.avatar} alt={user?.username} />
            <AvatarFallback className="bg-secondary text-foreground text-xs">{initials}</AvatarFallback>
          </Avatar>
          <span className="hidden text-sm font-medium text-foreground lg:block">
            {user?.username}
          </span>
          <ChevronDown className="size-4 text-muted-foreground" />
        </button>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-52 bg-popover border-border">
        <DropdownMenuGroup>
          <DropdownMenuItem className="gap-3 px-3 py-2.5 cursor-pointer">
            <User className="size-4 text-muted-foreground" />
            <span>Profile</span>
          </DropdownMenuItem>
          <DropdownMenuItem className="gap-3 px-3 py-2.5 cursor-pointer">
            <Plus className="size-4 text-success" />
            <span>Deposit</span>
          </DropdownMenuItem>
          <DropdownMenuItem className="gap-3 px-3 py-2.5 cursor-pointer">
            <Minus className="size-4 text-destructive" />
            <span>Withdraw</span>
          </DropdownMenuItem>
          <DropdownMenuItem className="gap-3 px-3 py-2.5 cursor-pointer">
            <ArrowLeftRight className="size-4 text-eth" />
            <span>Trades</span>
          </DropdownMenuItem>
          <DropdownMenuItem className="gap-3 px-3 py-2.5 cursor-pointer">
            <FileText className="size-4 text-muted-foreground" />
            <span>Transactions</span>
          </DropdownMenuItem>
          <DropdownMenuItem className="gap-3 px-3 py-2.5 cursor-pointer">
            <HelpCircle className="size-4 text-muted-foreground" />
            <span>Support</span>
          </DropdownMenuItem>
        </DropdownMenuGroup>
        <DropdownMenuSeparator className="bg-border" />
        <DropdownMenuItem
          className="gap-3 px-3 py-2.5 cursor-pointer text-destructive"
          onClick={onLogout}
        >
          <LogOut className="size-4" />
          <span>Logout</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function EthIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 256 417" className="text-eth">
      <path fill="currentColor" d="M127.961 0l-2.795 9.5v275.668l2.795 2.79 127.962-75.638z" opacity="0.6" />
      <path fill="currentColor" d="M127.962 0L0 212.32l127.962 75.639V154.158z" />
      <path fill="currentColor" d="M127.961 312.187l-1.575 1.92v98.199l1.575 4.601L256 236.587z" opacity="0.6" />
      <path fill="currentColor" d="M127.962 416.905v-104.72L0 236.585z" />
      <path fill="currentColor" d="M127.961 287.958l127.96-75.637-127.96-58.162z" opacity="0.45" />
      <path fill="currentColor" d="M0 212.32l127.96 75.638v-133.8z" opacity="0.8" />
    </svg>
  )
}
