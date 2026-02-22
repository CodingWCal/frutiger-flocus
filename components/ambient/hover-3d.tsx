"use client"

import { useEffect } from "react"

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value))
}

function resetElement(el: HTMLElement) {
  el.style.setProperty("--hx", "0")
  el.style.setProperty("--hy", "0")
  el.style.setProperty("--tilt-rx", "0deg")
  el.style.setProperty("--tilt-ry", "0deg")
  delete el.dataset.hover3d
}

export function Hover3D() {
  useEffect(() => {
    let active: HTMLElement | null = null

    function onPointerMove(event: PointerEvent) {
      const target = event.target as HTMLElement | null
      const candidate = target?.closest(".wet-hover-target") as HTMLElement | null

      if (candidate !== active) {
        if (active) resetElement(active)
        active = candidate
        if (active) active.dataset.hover3d = "active"
      }

      if (!active) return
      const rect = active.getBoundingClientRect()
      if (rect.width <= 0 || rect.height <= 0) return

      const nx = clamp(((event.clientX - rect.left) / rect.width - 0.5) * 2, -1, 1)
      const ny = clamp(((event.clientY - rect.top) / rect.height - 0.5) * 2, -1, 1)

      active.style.setProperty("--hx", nx.toFixed(3))
      active.style.setProperty("--hy", ny.toFixed(3))
      active.style.setProperty("--tilt-rx", `${(ny * 2).toFixed(2)}deg`)
      active.style.setProperty("--tilt-ry", `${(-nx * 2).toFixed(2)}deg`)
    }

    function clearActive() {
      if (active) {
        resetElement(active)
        active = null
      }
    }

    document.addEventListener("pointermove", onPointerMove, true)
    window.addEventListener("blur", clearActive)
    document.addEventListener("pointerleave", clearActive)

    return () => {
      document.removeEventListener("pointermove", onPointerMove, true)
      window.removeEventListener("blur", clearActive)
      document.removeEventListener("pointerleave", clearActive)
      clearActive()
    }
  }, [])

  return null
}
