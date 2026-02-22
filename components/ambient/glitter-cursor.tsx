"use client"

import { useEffect, useRef, useState } from "react"

type Sparkle = {
  id: number
  x: number
  y: number
  hue: number
  size: number
  life: number
}

type Ripple = {
  id: number
  x: number
  y: number
  hue: number
  size: number
  life: number
  strong: boolean
}

export function GlitterCursor() {
  const [sparkles, setSparkles] = useState<Sparkle[]>([])
  const [ripples, setRipples] = useState<Ripple[]>([])
  const pointerId = useRef(0)
  const lastRippleAtRef = useRef(0)
  const cleanupRef = useRef<ReturnType<typeof setInterval> | null>(null)

  useEffect(() => {
    function addRipple(x: number, y: number, strong = false) {
      pointerId.current += 1
      const id = pointerId.current
      const hue = (Math.random() * 360) | 0
      setRipples((prev) => [
        ...prev.slice(-26),
        {
          id: id * 100 + (strong ? 1 : 0),
          x,
          y,
          hue,
          size: strong ? 64 + Math.random() * 22 : 34 + Math.random() * 16,
          life: strong ? 900 + Math.random() * 250 : 620 + Math.random() * 180,
          strong,
        },
      ])
    }

    function onPointerMove(event: PointerEvent) {
      pointerId.current += 1
      const id = pointerId.current
      const count = 4
      const next = Array.from({ length: count }).map((_, i) => ({
        id: id * 10 + i,
        x: event.clientX + (Math.random() - 0.5) * 10,
        y: event.clientY + (Math.random() - 0.5) * 10,
        hue: (Math.random() * 360) | 0,
        size: 5 + Math.random() * 7,
        life: 520 + Math.random() * 560,
      }))
      setSparkles((prev) => [...prev.slice(-70), ...next])

      const now = performance.now()
      if (now - lastRippleAtRef.current >= 56) {
        lastRippleAtRef.current = now
        addRipple(event.clientX, event.clientY, false)
      }
    }

    function onPointerDown(event: PointerEvent) {
      addRipple(event.clientX, event.clientY, true)
    }

    window.addEventListener("pointermove", onPointerMove, { passive: true })
    window.addEventListener("pointerdown", onPointerDown, { passive: true })
    cleanupRef.current = setInterval(() => {
      setSparkles((prev) => prev.slice(Math.max(0, prev.length - 50)))
      setRipples((prev) => prev.slice(Math.max(0, prev.length - 20)))
    }, 140)

    return () => {
      window.removeEventListener("pointermove", onPointerMove)
      window.removeEventListener("pointerdown", onPointerDown)
      if (cleanupRef.current) clearInterval(cleanupRef.current)
    }
  }, [])

  return (
    <div className="glitter-cursor-layer" aria-hidden="true">
      {ripples.map((r) => (
        <span
          key={r.id}
          className={`cursor-ripple ${r.strong ? "cursor-ripple-strong" : ""}`}
          style={
            {
              left: `${r.x}px`,
              top: `${r.y}px`,
              width: `${r.size}px`,
              height: `${r.size}px`,
              "--ripple-hue": r.hue,
              animationDuration: `${r.life}ms`,
            } as React.CSSProperties
          }
        />
      ))}
      {sparkles.map((s) => (
        <span
          key={s.id}
          className="glitter-sparkle"
          style={
            {
              left: `${s.x}px`,
              top: `${s.y}px`,
              width: `${s.size}px`,
              height: `${s.size}px`,
              "--sparkle-hue": s.hue,
              animationDuration: `${s.life}ms`,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  )
}
