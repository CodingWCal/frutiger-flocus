"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "@/lib/utils"
import { Timer, BarChart3, Settings } from "lucide-react"

const NAV_ITEMS = [
  { href: "/", label: "Player", icon: Timer },
  { href: "/stats", label: "Stats", icon: BarChart3 },
  { href: "/settings", label: "Settings", icon: Settings },
]

export function PlayerShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const [rainbowTick, setRainbowTick] = useState(0)
  const isHome = pathname === "/"

  useEffect(() => {
    setRainbowTick((v) => v + 1)
  }, [pathname])

  useEffect(() => {
    if (!isHome) return

    function visibleRatio(el: HTMLElement) {
      const rect = el.getBoundingClientRect()
      const vw = window.innerWidth
      const vh = window.innerHeight
      const w = Math.max(0, Math.min(rect.right, vw) - Math.max(rect.left, 0))
      const h = Math.max(0, Math.min(rect.bottom, vh) - Math.max(rect.top, 0))
      const area = w * h
      const total = Math.max(1, rect.width * rect.height)
      return area / total
    }

    function recoverMainWindow() {
      const main = document.querySelector<HTMLElement>('[data-modular-id="main_window_shell"]')
      if (!main) return
      const rect = main.getBoundingClientRect()
      const handleHidden = rect.top < 8 || rect.top > window.innerHeight - 84
      const outOfViewport =
        rect.right < -80 ||
        rect.left > window.innerWidth + 80 ||
        rect.bottom < -80 ||
        rect.top > window.innerHeight + 80
      const ratio = visibleRatio(main)
      if (!outOfViewport && ratio >= 0.46 && !handleHidden) return

      main.style.transform = "translate(0px, 0px)"
      main.style.removeProperty("width")
      main.style.removeProperty("height")
      try {
        localStorage.removeItem("modular_card_main_window_shell")
      } catch {}
    }

    const t1 = window.setTimeout(recoverMainWindow, 50)
    const t2 = window.setTimeout(recoverMainWindow, 260)
    return () => {
      window.clearTimeout(t1)
      window.clearTimeout(t2)
    }
  }, [isHome, pathname])

  return (
    <div
      className={cn(
        "player-shell-wrap min-h-screen flex flex-col items-center p-4 sm:p-6",
        isHome ? "justify-start" : "justify-center"
      )}
    >
      {/* Main player window — frosted glass */}
        <div
          className={cn(
            "aero-glass wet-hover-target hover-glow relative w-full max-w-2xl rounded-2xl overflow-hidden",
            isHome && "modular-card"
          )}
        data-modular-id={isHome ? "main_window_shell" : undefined}
        data-modular-snap-home={isHome ? "true" : undefined}
        data-modular-min-w={isHome ? "620" : undefined}
        data-modular-min-h={isHome ? "360" : undefined}
        data-modular-reset-size-on-snap={isHome ? "true" : undefined}
      >
        <div key={`window-rainbow-${rainbowTick}`} className="window-rainbow-transition" />
        {/* Chrome title bar */}
        <div
          data-modular-drag-handle={isHome ? "true" : undefined}
          className={cn(
            "chrome-bezel rounded-t-2xl relative flex items-center justify-between px-5 py-2.5",
            isHome && "cursor-grab active:cursor-grabbing"
          )}
        >
          {/* Window dots */}
          <div className="flex items-center gap-2.5">
            <div className="flex gap-1.5">
              <span
                className="w-3 h-3 rounded-full"
                style={{
                  background:
                    "linear-gradient(180deg, oklch(0.70 0.20 25) 0%, oklch(0.55 0.22 20) 100%)",
                  boxShadow:
                    "inset 0 1px 0 oklch(1 0 0 / 0.35), 0 1px 2px oklch(0 0 0 / 0.2)",
                }}
              />
              <span
                className="w-3 h-3 rounded-full"
                style={{
                  background:
                    "linear-gradient(180deg, oklch(0.80 0.16 90) 0%, oklch(0.65 0.18 85) 100%)",
                  boxShadow:
                    "inset 0 1px 0 oklch(1 0 0 / 0.35), 0 1px 2px oklch(0 0 0 / 0.2)",
                }}
              />
              <span
                className="w-3 h-3 rounded-full"
                style={{
                  background:
                    "linear-gradient(180deg, oklch(0.75 0.14 160) 0%, oklch(0.58 0.18 170) 100%)",
                  boxShadow:
                    "inset 0 1px 0 oklch(1 0 0 / 0.35), 0 1px 2px oklch(0 0 0 / 0.2)",
                }}
              />
            </div>
            <span className="text-xs font-mono tracking-widest uppercase text-foreground/60 select-none">
              Frutiger Flocus v1.0
            </span>
          </div>
          {/* Nav tabs — glossy pill buttons */}
          <nav className="flex items-center gap-1" aria-label="Main navigation">
            {NAV_ITEMS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "relative flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all duration-200 overflow-hidden wet-hover-target hover:scale-[1.06] active:scale-[0.98]",
                  pathname === item.href
                    ? "aqua-btn nav-tab-active font-bold text-white"
                    : "text-foreground/85 hover:text-foreground hover:bg-glass-highlight/55 border border-border/35"
                )}
              >
                <item.icon className="w-3.5 h-3.5 relative z-10" />
                <span className="hidden sm:inline relative z-10">{item.label}</span>
              </Link>
            ))}
          </nav>
        </div>

        {/* Content area */}
        <div
          className={cn(
            "player-shell-content relative p-5 sm:p-6 overflow-hidden",
            isHome && "pb-4"
          )}
          data-main-dropzone={isHome ? "true" : undefined}
        >
          {children}
        </div>
      </div>
    </div>
  )
}
