"use client"

import { useEffect, useMemo, useState } from "react"

export function TrackProgress({
  progress,
  onSeek,
}: {
  progress: number
  onSeek: (nextProgress: number) => void
}) {
  const [isSeeking, setIsSeeking] = useState(false)
  const [dragPct, setDragPct] = useState(0)

  const clampedProgress = Math.max(0, Math.min(1, progress))

  useEffect(() => {
    if (!isSeeking) {
      setDragPct(clampedProgress * 100)
    }
  }, [clampedProgress, isSeeking])

  const pct = useMemo(() => {
    if (isSeeking) return Math.max(0, Math.min(100, dragPct))
    return clampedProgress * 100
  }, [isSeeking, dragPct, clampedProgress])

  function seekFromPct(nextPct: number) {
    const safePct = Math.max(0, Math.min(100, nextPct))
    setDragPct(safePct)
    onSeek(safePct / 100)
  }

  return (
    <div className="liquid-track w-full h-4 relative">
      {/* Liquid fill with animated shimmer */}
      <div
        className="liquid-fill h-full transition-[width] duration-100 relative overflow-hidden"
        style={{
          width: `${pct}%`,
          background:
            "linear-gradient(90deg, oklch(0.76 0.14 150) 0%, oklch(0.68 0.18 190) 18%, oklch(0.58 0.18 230) 35%, oklch(0.68 0.16 270) 52%, oklch(0.74 0.17 320) 68%, oklch(0.80 0.18 35) 82%, oklch(0.76 0.14 150) 100%)",
          backgroundSize: "220% 220%",
          animation: "rainbow-shift 4.2s linear infinite",
        }}
      >
        {/* Liquid shimmer animation */}
        {pct > 5 && (
          <div
            className="absolute inset-0 opacity-40"
            style={{
              background:
                "linear-gradient(90deg, transparent 0%, oklch(1 0 0 / 0.4) 50%, transparent 100%)",
              animation: "chrome-sweep 2s ease-in-out infinite",
            }}
          />
        )}
      </div>
      
      {/* Metallic chrome seek knob with spinning reflection */}
      {pct > 0 && (
        <span
          className="absolute top-1/2 -translate-y-1/2 w-6 h-6 rounded-full transition-all hover:scale-110 cursor-pointer pointer-events-none"
          style={{
            left: `calc(${pct}% - 12px)`,
            background:
              "radial-gradient(circle at 35% 35%, oklch(0.98 0.005 220) 0%, oklch(0.82 0.02 225) 40%, oklch(0.70 0.04 230) 70%, oklch(0.80 0.02 225) 100%)",
            border: "1px solid oklch(0.65 0.04 230 / 0.6)",
            boxShadow:
              "inset 2px 2px 4px oklch(1 0 0 / 0.7), inset -1px -1px 3px oklch(0.50 0.05 235 / 0.4), 0 3px 8px oklch(0.30 0.05 230 / 0.35)",
          }}
        >
          {/* Spinning reflection on knob */}
          <span
            className="absolute inset-0 rounded-full opacity-30"
            style={{
              background:
                "conic-gradient(from 0deg, transparent 0%, oklch(1 0 0 / 0.8) 5%, transparent 15%, oklch(1 0 0 / 0.6) 35%, transparent 45%)",
              animation: "spin-reflect 4s linear infinite",
            }}
          />
        </span>
      )}

      <input
        type="range"
        min={0}
        max={100}
        value={pct}
        onPointerDown={() => setIsSeeking(true)}
        onPointerUp={() => setIsSeeking(false)}
        onPointerCancel={() => setIsSeeking(false)}
        onInput={(e) => seekFromPct(Number((e.target as HTMLInputElement).value))}
        onChange={(e) => seekFromPct(Number(e.target.value))}
        className="absolute inset-0 w-full h-full opacity-0 cursor-grab active:cursor-grabbing z-20"
        aria-label="Timer progress seek"
        title="Drag to seek timer"
      />
    </div>
  )
}
