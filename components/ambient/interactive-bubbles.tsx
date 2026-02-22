"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { getSettings } from "@/lib/settings"

type BubblePhysics = {
  x: number
  y: number
  vx: number
  vy: number
  size: number
  impact: number
}

function seededRandom(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296
    return seed / 4294967296
  }
}

function spacedPercents(count: number, random: () => number, min = 2, max = 98) {
  const values: number[] = []
  const span = max - min
  for (let i = 0; i < count; i++) {
    const base = min + ((i + 0.5) / count) * span
    const jitter = (random() - 0.5) * (span / count) * 0.75
    values.push(Math.min(max, Math.max(min, base + jitter)))
  }
  for (let i = values.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[values[i], values[j]] = [values[j], values[i]]
  }
  return values
}

export function InteractiveBubbles() {
  const [mounted, setMounted] = useState(false)
  const [mouse, setMouse] = useState({ x: 0, y: 0 })
  const [bubbles, setBubbles] = useState<BubblePhysics[]>([])
  const [bubbleCount, setBubbleCount] = useState(15)
  const [popping, setPopping] = useState<Set<number>>(new Set())
  const [hidden, setHidden] = useState<Set<number>>(new Set())
  const cursorRef = useRef({ x: -9999, y: -9999 })
  const rafRef = useRef<number | null>(null)

  useEffect(() => {
    setMounted(true)
  }, [])

  const ambientDroplets = useMemo(() => {
    const random = seededRandom(81)
    const lefts = spacedPercents(26, random, 2, 98)
    const tops = spacedPercents(26, random, 4, 94)
    return Array.from({ length: 26 }).map((_, i) => ({
      size: 8 + Math.floor(random() * 10),
      left: `${lefts[i]}%`,
      top: `${tops[i]}%`,
      delay: `${(random() * 4.5).toFixed(2)}s`,
      depth: 1 + Math.floor(random() * 3),
    }))
  }, [])

  useEffect(() => {
    function refreshBubbleCount() {
      const rawCount = Math.round(getSettings().largeBubbleCount)
      setBubbleCount(Math.max(0, Math.min(15, rawCount)))
    }
    refreshBubbleCount()
    window.addEventListener("app-settings-changed", refreshBubbleCount)
    window.addEventListener("storage", refreshBubbleCount)
    return () => {
      window.removeEventListener("app-settings-changed", refreshBubbleCount)
      window.removeEventListener("storage", refreshBubbleCount)
    }
  }, [])

  useEffect(() => {
    function handlePointerMove(event: PointerEvent) {
      cursorRef.current = { x: event.clientX, y: event.clientY }
      const x = event.clientX / window.innerWidth - 0.5
      const y = event.clientY / window.innerHeight - 0.5
      setMouse({ x: x * 2, y: y * 2 })
    }

    window.addEventListener("pointermove", handlePointerMove, { passive: true })
    return () => {
      window.removeEventListener("pointermove", handlePointerMove)
    }
  }, [])

  useEffect(() => {
    if (bubbleCount <= 0) {
      setBubbles([])
      setHidden(new Set())
      setPopping(new Set())
      return
    }

    const random = seededRandom(440)
    const width = window.innerWidth
    const height = window.innerHeight
    const xPercents = spacedPercents(bubbleCount, random, 6, 94)
    const yPercents = spacedPercents(bubbleCount, random, 8, 90)
    setHidden(new Set())
    setPopping(new Set())
    setBubbles(
      Array.from({ length: bubbleCount }).map((_, i) => ({
        x: (xPercents[i] / 100) * width,
        y: (yPercents[i] / 100) * height,
        vx: (random() - 0.5) * 1.4,
        vy: (random() - 0.5) * 1.4,
        size: 82 + Math.round(random() * 28),
        impact: 0,
      }))
    )
  }, [bubbleCount])

  useEffect(() => {
    if (bubbles.length === 0) return

    const step = () => {
      setBubbles((prev) => {
        const next = prev.map((bubble) => ({ ...bubble }))
        const width = window.innerWidth
        const height = window.innerHeight
        const cursorRadius = 88
        const t = performance.now() * 0.0013

        for (let i = 0; i < next.length; i++) {
          const b = next[i]
          const radius = b.size * 0.5
          const driftX = Math.sin(t + i * 0.9) * 0.012
          const driftY = Math.cos(t * 0.85 + i * 1.1) * 0.012
          b.vx += driftX
          b.vy += driftY
          b.x += b.vx
          b.y += b.vy

          if (b.x - radius < 0) {
            b.x = radius
            b.vx = Math.abs(b.vx)
            b.impact = Math.min(1.4, b.impact + 0.46)
          }
          if (b.x + radius > width) {
            b.x = width - radius
            b.vx = -Math.abs(b.vx)
            b.impact = Math.min(1.4, b.impact + 0.46)
          }
          if (b.y - radius < 0) {
            b.y = radius
            b.vy = Math.abs(b.vy)
            b.impact = Math.min(1.4, b.impact + 0.46)
          }
          if (b.y + radius > height) {
            b.y = height - radius
            b.vy = -Math.abs(b.vy)
            b.impact = Math.min(1.4, b.impact + 0.46)
          }

          const dx = b.x - cursorRef.current.x
          const dy = b.y - cursorRef.current.y
          const dist = Math.hypot(dx, dy) || 1
          const minDist = radius + cursorRadius

          if (dist < minDist && dist > radius * 0.58) {
            const nx = dx / dist
            const ny = dy / dist
            const overlap = minDist - dist
            b.x += nx * overlap * 0.2
            b.y += ny * overlap * 0.2
            const push = 0.06 + overlap * 0.008
            b.vx += nx * push
            b.vy += ny * push
          }

          const speed = Math.hypot(b.vx, b.vy)
          const max = 2.2
          if (speed > max) {
            b.vx = (b.vx / speed) * max
            b.vy = (b.vy / speed) * max
          }
          const min = 0.18
          if (speed < min) {
            const angle = Math.atan2(b.vy || 0.1, b.vx || 0.1)
            b.vx += Math.cos(angle) * 0.04
            b.vy += Math.sin(angle) * 0.04
          }
          b.vx *= 0.997
          b.vy *= 0.997
          b.impact *= 0.9
        }

        for (let i = 0; i < next.length; i++) {
          for (let j = i + 1; j < next.length; j++) {
            const a = next[i]
            const b = next[j]
            const dx = b.x - a.x
            const dy = b.y - a.y
            const dist = Math.hypot(dx, dy) || 1
            const minDist = (a.size + b.size) * 0.5

            if (dist < minDist) {
              const nx = dx / dist
              const ny = dy / dist
              const overlap = minDist - dist
              a.x -= nx * overlap * 0.5
              a.y -= ny * overlap * 0.5
              b.x += nx * overlap * 0.5
              b.y += ny * overlap * 0.5

              const rvx = b.vx - a.vx
              const rvy = b.vy - a.vy
              const velAlongNormal = rvx * nx + rvy * ny
              if (velAlongNormal < 0) {
                const restitution = 0.9
                const impulse = (-(1 + restitution) * velAlongNormal) / 2
                a.vx -= impulse * nx
                a.vy -= impulse * ny
                b.vx += impulse * nx
                b.vy += impulse * ny
                a.impact = Math.min(1.4, a.impact + 0.62)
                b.impact = Math.min(1.4, b.impact + 0.62)
              }
            }
          }
        }

        return next
      })
      rafRef.current = window.requestAnimationFrame(step)
    }

    rafRef.current = window.requestAnimationFrame(step)
    return () => {
      if (rafRef.current) window.cancelAnimationFrame(rafRef.current)
    }
  }, [bubbles.length])

  function popBubble(index: number) {
    setPopping((prev) => {
      if (prev.has(index) || hidden.has(index)) return prev
      const next = new Set(prev)
      next.add(index)
      return next
    })
    window.setTimeout(() => {
      setPopping((prev) => {
        if (!prev.has(index)) return prev
        const next = new Set(prev)
        next.delete(index)
        return next
      })
      setHidden((prev) => {
        const next = new Set(prev)
        next.add(index)
        return next
      })
    }, 220)
    window.setTimeout(() => {
      setHidden((prev) => {
        if (!prev.has(index)) return prev
        const next = new Set(prev)
        next.delete(index)
        return next
      })
    }, 5200)
  }

  if (!mounted) return null

  return (
    <div className="fixed inset-0 z-0 pointer-events-none" aria-hidden="true">
      {bubbles.map((b, i) => {
        if (hidden.has(i)) return null
        return (
          <div
            key={`interactive-bubble-${i}`}
            className="interactive-bubble-shell"
            style={{
              width: `${b.size}px`,
              height: `${b.size}px`,
              transform: `translate(${b.x - b.size * 0.5}px, ${b.y - b.size * 0.5}px)`,
            }}
          >
            <button
              type="button"
              tabIndex={-1}
              className={`screensaver-bubble interactive-bubble ${popping.has(i) ? "bubble-popping" : ""}`}
              onPointerDown={() => popBubble(i)}
              onClick={() => popBubble(i)}
              style={
                {
                  width: "100%",
                  height: "100%",
                  "--impact": b.impact.toFixed(3),
                } as React.CSSProperties
              }
            />
          </div>
        )
      })}

      {ambientDroplets.map((d, i) => (
        <div
          key={`ambient-droplet-${i}`}
          className="ambient-droplet"
          style={{
            width: `${d.size}px`,
            height: `${d.size}px`,
            left: d.left,
            top: d.top,
            animationDelay: d.delay,
            transform: `translate(${mouse.x * d.depth}px, ${mouse.y * d.depth}px)`,
          }}
        />
      ))}
    </div>
  )
}
