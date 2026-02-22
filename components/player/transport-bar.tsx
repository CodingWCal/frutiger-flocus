"use client"

import { Play, Pause, RotateCcw, SkipForward } from "lucide-react"
import { cn } from "@/lib/utils"
import type { TimerStatus } from "@/lib/timer/timer-machine"

interface TransportBarProps {
  status: TimerStatus
  onStart: () => void
  onPause: () => void
  onReset: () => void
  onSkip: () => void
}

function TransportButton({
  onClick,
  large,
  active,
  label,
  children,
}: {
  onClick: () => void
  large?: boolean
  active?: boolean
  label: string
  children: React.ReactNode
}) {
  return (
    <button
      onClick={onClick}
      aria-label={label}
      className={cn(
        "relative rounded-full flex items-center justify-center transition-all overflow-hidden cursor-pointer wet-hover-target",
        large ? "w-16 h-16" : "w-12 h-12",
        active ? "aqua-btn" : "chrome-rainbow",
        "active:scale-95 hover:scale-105"
      )}
      style={
        active
          ? { animation: "soft-pulse 2s ease-in-out infinite" }
          : undefined
      }
    >
      <span className="relative z-10">{children}</span>
      <div className="timer-control-slow-spin absolute inset-0 opacity-16 pointer-events-none" />
      {/* Spinning reflection for chrome buttons */}
      {!active && (
        <div
          className="absolute inset-0 opacity-20 pointer-events-none"
          style={{
            background:
              "conic-gradient(from 0deg, transparent 0%, oklch(1 0 0 / 0.6) 10%, transparent 20%, oklch(1 0 0 / 0.4) 40%, transparent 50%)",
            animation: "spin-reflect 6s linear infinite",
          }}
        />
      )}
    </button>
  )
}

export function TransportBar({
  status,
  onStart,
  onPause,
  onReset,
  onSkip,
}: TransportBarProps) {
  return (
    <div className="transport-bar flex items-center justify-center gap-4 py-4">
      <TransportButton onClick={onReset} label="Reset timer">
        <RotateCcw className="w-5 h-5 text-foreground/70" />
      </TransportButton>

      {status === "running" ? (
        <TransportButton onClick={onPause} large active label="Pause timer">
          <Pause className="w-7 h-7" />
        </TransportButton>
      ) : (
        <TransportButton onClick={onStart} large active label="Start timer">
          <Play className="w-7 h-7 ml-0.5" />
        </TransportButton>
      )}

      <TransportButton onClick={onSkip} label="Skip to next">
        <SkipForward className="w-5 h-5 text-foreground/70" />
      </TransportButton>
    </div>
  )
}
