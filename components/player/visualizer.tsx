"use client"

import { useRef, useState } from "react"

export function Visualizer({ active }: { active: boolean }) {
  const [dragging, setDragging] = useState(false)
  const [hoveringCore, setHoveringCore] = useState(false)
  const [offset, setOffset] = useState({ x: 0, y: 0 })
  const [pinch, setPinch] = useState({ scale: 1, sx: 1, sy: 1, rot: 0 })
  const [parallax, setParallax] = useState({ x: 0, y: 0 })
  const startRef = useRef({ x: 0, y: 0, ox: 0, oy: 0 })

  function onCorePointerDown(event: React.PointerEvent<HTMLDivElement>) {
    event.currentTarget.setPointerCapture(event.pointerId)
    setDragging(true)
    startRef.current = {
      x: event.clientX,
      y: event.clientY,
      ox: offset.x,
      oy: offset.y,
    }
  }

  function onCorePointerMove(event: React.PointerEvent<HTMLDivElement>) {
    if (!dragging) return
    const dx = event.clientX - startRef.current.x
    const dy = event.clientY - startRef.current.y
    const x = Math.max(-52, Math.min(52, startRef.current.ox + dx))
    const y = Math.max(-42, Math.min(42, startRef.current.oy + dy))
    setOffset({ x, y })
    const dist = Math.hypot(dx, dy)
    const base = 1 + Math.min(0.22, dist / 210)
    const sx = 1 + Math.min(0.28, Math.abs(dx) / 120)
    const sy = 1 + Math.min(0.28, Math.abs(dy) / 120)
    const rot = Math.max(-9, Math.min(9, dx * 0.07))
    setPinch({ scale: base, sx, sy, rot })
  }

  function onCorePointerUp(event: React.PointerEvent<HTMLDivElement>) {
    event.currentTarget.releasePointerCapture(event.pointerId)
    setDragging(false)
    setOffset({ x: 0, y: 0 })
    setPinch({ scale: 1, sx: 1, sy: 1, rot: 0 })
  }

  function onVisualizerPointerMove(event: React.PointerEvent<HTMLDivElement>) {
    const bounds = event.currentTarget.getBoundingClientRect()
    const nx = ((event.clientX - bounds.left) / Math.max(1, bounds.width) - 0.5) * 2
    const ny = ((event.clientY - bounds.top) / Math.max(1, bounds.height) - 0.5) * 2
    setParallax({
      x: Math.max(-1, Math.min(1, nx)),
      y: Math.max(-1, Math.min(1, ny)),
    })
  }

  function onVisualizerPointerLeave() {
    setParallax({ x: 0, y: 0 })
  }

  return (
    <div
      className="aero-glass wet-hover-target visualizer-surface relative flex h-32 min-h-[8rem] w-full min-w-0 items-center justify-center rounded-2xl overflow-visible isolate"
      role="img"
      aria-label={active ? "Abstract shapes animating" : "Abstract shapes paused"}
      onPointerMove={onVisualizerPointerMove}
      onPointerLeave={onVisualizerPointerLeave}
      style={{
        transformStyle: "preserve-3d",
        perspective: "920px",
      }}
    >
      <div
        className="visualizer-depth-halo absolute inset-0 pointer-events-none"
        style={{
          transform: `translate(${(parallax.x * -14).toFixed(2)}px, ${(parallax.y * -12).toFixed(2)}px) rotateX(${(-parallax.y * 8).toFixed(2)}deg) rotateY(${(parallax.x * 11).toFixed(2)}deg) scale(1.08)`,
          opacity: active ? 0.9 : 0.34,
          animation: active ? undefined : "none",
        }}
      />
      <div
        className="visualizer-aurora absolute inset-0 pointer-events-none"
        style={{
          animation: active ? undefined : "none",
          opacity: active ? 0.96 : 0.36,
          transform: `translate(${(parallax.x * -10).toFixed(2)}px, ${(parallax.y * -8).toFixed(2)}px) rotateX(${(-parallax.y * 6).toFixed(2)}deg) rotateY(${(parallax.x * 8).toFixed(2)}deg) scale(1.09)`,
        }}
      />
      <div
        className="visualizer-rainbow-panel absolute inset-0 pointer-events-none"
        style={{
          animation: active ? undefined : "none",
          opacity: active ? 0.72 : 0.28,
          transform: `translate(${(parallax.x * 8).toFixed(2)}px, ${(parallax.y * 6).toFixed(2)}px) rotateX(${(parallax.y * 5).toFixed(2)}deg) rotateY(${(-parallax.x * 7).toFixed(2)}deg) scale(1.08)`,
        }}
      />
      <div
        className="visualizer-wave-backdrop absolute inset-0 pointer-events-none"
        style={{
          animation: active ? undefined : "none",
          opacity: active ? 0.38 : 0.16,
          transform: `translate(${(parallax.x * 6).toFixed(2)}px, ${(parallax.y * 5).toFixed(2)}px) scale(1.06)`,
        }}
      />
      <div className="visualizer-rings absolute inset-0 pointer-events-none">
        {Array.from({ length: 8 }).map((_, i) => (
          <span
            key={`ring-${i}`}
            className="visualizer-wave-ring"
            style={
              {
                "--ring-delay": `${(i * 0.28).toFixed(2)}s`,
                "--ring-scale": (1 + i * 0.07).toFixed(2),
                animation: active ? undefined : "none",
                opacity: active ? 0.98 : 0.2,
              } as React.CSSProperties
            }
          />
        ))}
      </div>
      {/* Orbiting glass spheres */}
      <div className="absolute inset-0 flex items-center justify-center">
        <div
          className="absolute w-24 h-24 cursor-grab active:cursor-grabbing"
          onPointerEnter={() => setHoveringCore(true)}
          onPointerLeave={() => setHoveringCore(false)}
          onPointerDown={onCorePointerDown}
          onPointerMove={onCorePointerMove}
          onPointerUp={onCorePointerUp}
          onPointerCancel={onCorePointerUp}
          style={{
            transform: `translate(${(offset.x + parallax.x * 9).toFixed(2)}px, ${(offset.y + parallax.y * 7).toFixed(2)}px) scale(${pinch.scale}) rotate(${pinch.rot}deg) scaleX(${pinch.sx}) scaleY(${pinch.sy})`,
            transition: dragging ? "none" : "transform 220ms ease-out",
            touchAction: "none",
            zIndex: 6,
            filter: dragging ? "drop-shadow(0 0 22px oklch(0.84 0.20 165 / 0.65))" : undefined,
          }}
        >
          <div
            className="w-full h-full rounded-full visualizer-green-core"
            style={{
              background:
                "radial-gradient(circle at 35% 35%, oklch(0.90 0.16 145 / 0.72) 0%, oklch(0.70 0.20 170 / 0.48) 44%, oklch(0.52 0.16 205 / 0.28) 100%)",
              boxShadow:
                "inset 3px 3px 8px oklch(1 0 0 / 0.64), inset -2px -2px 6px oklch(0.40 0.14 170 / 0.55), 0 0 22px oklch(0.64 0.20 165 / 0.48)",
              animation:
                active
                ? dragging
                  ? "visualizer-center-hue 1.6s linear infinite, spin-reflect 2.4s linear infinite"
                  : hoveringCore
                    ? "visualizer-center-idle 1.4s ease-in-out infinite, visualizer-center-hue 2s linear infinite"
                    : "visualizer-center-bounce 0.85s cubic-bezier(0.42, 0, 0.2, 1) infinite, visualizer-center-hue 1.9s linear infinite, visualizer-center-drift 2.3s ease-in-out infinite, spin-reflect 3.8s linear infinite"
                : "none",
            }}
          />
        </div>
        <div
          className="absolute w-16 h-16 rounded-full visualizer-orb-a"
          style={{
            background:
              "radial-gradient(circle at 30% 30%, oklch(0.84 0.18 140 / 0.58) 0%, oklch(0.64 0.20 175 / 0.30) 72%)",
            boxShadow:
              "inset 3px 3px 6px oklch(1 0 0 / 0.5), inset -2px -2px 5px oklch(0.50 0.16 140 / 0.4), 0 0 18px oklch(0.65 0.18 145 / 0.35)",
            animation: active
              ? "spin-reflect 4.6s linear infinite reverse, visualizer-orb-hue 2.8s linear infinite"
              : "none",
            transform: `translate(${(50 + parallax.x * 8).toFixed(1)}px, ${(-30 + parallax.y * 7).toFixed(1)}px)`,
            opacity: active ? 1 : 0.45,
          }}
        />
        <div
          className="absolute w-12 h-12 rounded-full visualizer-orb-b"
          style={{
            background:
              "radial-gradient(circle at 40% 40%, oklch(0.80 0.20 280 / 0.60) 0%, oklch(0.56 0.22 315 / 0.32) 72%)",
            boxShadow:
              "inset 2px 2px 5px oklch(1 0 0 / 0.6), inset -1px -1px 4px oklch(0.45 0.18 280 / 0.45), 0 0 15px oklch(0.60 0.20 285 / 0.4)",
            animation: active
              ? "spin-reflect 7s linear infinite, visualizer-orb-hue 3.1s linear infinite reverse"
              : "none",
            transform: `translate(${(-60 + parallax.x * -7).toFixed(1)}px, ${(20 + parallax.y * -6).toFixed(1)}px)`,
            opacity: active ? 1 : 0.45,
          }}
        />
      </div>

      {/* Floating water droplets */}
      {Array.from({ length: 16 }).map((_, i) => (
        <div
          key={i}
          className="water-drop absolute opacity-30"
          style={{
            width: `${10 + (i % 6) * 3}px`,
            height: `${10 + (i % 6) * 3}px`,
            left: `${4 + (i % 8) * 12}%`,
            top: `${8 + Math.floor(i / 8) * 38 + (i % 3) * 6}%`,
            animation: active 
              ? `ripple ${2.8 + (i % 7) * 0.45}s ease-out infinite`
              : "none",
            animationDelay: `${i * 0.18}s`,
            opacity: active ? 0.3 : 0.12,
          }}
        />
      ))}

      {/* Rainbow chrome sweep */}
      <div className="glass-sparkle" />
    </div>
  )
}
