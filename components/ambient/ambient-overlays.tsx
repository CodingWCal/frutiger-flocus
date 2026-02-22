"use client"

import { useEffect, useState } from "react"
import { usePathname } from "next/navigation"
import { InteractiveBubbles } from "@/components/ambient/interactive-bubbles"
import { GlitterCursor } from "@/components/ambient/glitter-cursor"
import { Hover3D } from "@/components/ambient/hover-3d"
import { ModularCards } from "@/components/ambient/modular-cards"
import { FloatingMediaPanels } from "@/components/player/floating-media-panels"
import { FloatingSunClock } from "@/components/player/floating-sun-clock"

export function AmbientOverlays() {
  const [mounted, setMounted] = useState(false)
  const pathname = usePathname()
  const isHome = pathname === "/"

  useEffect(() => {
    // Let the core player hydrate first to avoid overlay setup contention.
    const id = window.setTimeout(() => setMounted(true), 700)
    return () => window.clearTimeout(id)
  }, [])

  if (!mounted) return null

  return (
    <>
      {isHome && <InteractiveBubbles />}
      {isHome && <GlitterCursor />}
      {isHome && <Hover3D />}
      {isHome && <ModularCards />}
      <FloatingMediaPanels />
      <FloatingSunClock />
    </>
  )
}
