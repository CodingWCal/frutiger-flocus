"use client"

import { cn } from "@/lib/utils"
import type { TimerMode, TimerStatus } from "@/lib/timer/timer-machine"
import { formatRemainingTime } from "@/lib/timer/format"

const MODE_LABELS: Record<TimerMode, string> = {
  focus: "FOCUS",
  break: "BREAK",
  longBreak: "LONG BREAK",
}

const MODE_COLORS: Record<TimerMode, string> = {
  focus: "oklch(0.55 0.16 230)",
  break: "oklch(0.58 0.18 170)",
  longBreak: "oklch(0.60 0.14 260)",
}

interface TimerDisplayProps {
  remainingMs: number
  mode: TimerMode
  status: TimerStatus
  completedSessions: number
}

export function TimerDisplay({
  remainingMs,
  mode,
  status,
  completedSessions,
}: TimerDisplayProps) {
  const modeColor = MODE_COLORS[mode]

  return (
    <div
      className="timer-display-root relative flex w-full min-w-0 flex-col items-center gap-3 px-2 py-3 sm:py-4"
    >
      <span
        className="relative inline-flex items-center px-4 py-1 rounded-full text-[11px] font-bold tracking-[0.25em] uppercase overflow-hidden"
        style={{
          background: `linear-gradient(180deg, ${modeColor} 0%, oklch(0.45 0.14 235) 100%)`,
          color: "oklch(0.98 0.005 220)",
          textShadow: "0 1px 2px oklch(0.30 0.10 230 / 0.5)",
          boxShadow: `inset 0 1px 0 oklch(1 0 0 / 0.4), 0 2px 6px ${modeColor.replace(")", " / 0.35)")}`,
        }}
      >
        <span className="relative z-10">{MODE_LABELS[mode]}</span>
        <span
          className="absolute top-0 left-[15%] right-[15%] h-[45%] rounded-b-full pointer-events-none"
          style={{
            background: "linear-gradient(180deg, oklch(1 0 0 / 0.4) 0%, transparent 100%)",
          }}
        />
      </span>

      <div
        className="lcd-display relative w-full max-w-[30rem] overflow-hidden rounded-2xl px-4 py-5 sm:px-8 sm:py-6"
        style={
          status === "running"
            ? { animation: "soft-pulse 2.5s ease-in-out infinite" }
            : undefined
        }
      >
        {status === "running" && (
          <div
            className="absolute top-0 left-0 w-32 h-full opacity-30 pointer-events-none"
            style={{
              background:
                "linear-gradient(90deg, transparent 0%, oklch(0.70 0.16 220 / 0.6) 50%, transparent 100%)",
              animation: "chrome-sweep 3s ease-in-out infinite",
            }}
          />
        )}
        <time
          data-testid="timer-readout"
          className={cn(
            "timer-readout relative z-10 inline-flex w-full justify-center select-none text-center font-mono tabular-nums leading-none text-[clamp(2.8rem,12vw,6.4rem)] tracking-[0em]",
            status === "running" ? "opacity-100" : "opacity-95"
          )}
          style={{ fontFeatureSettings: '"tnum" 1, "lnum" 1' }}
        >
          {formatRemainingTime(remainingMs, status)}
        </time>
      </div>

      <div className="flex items-center gap-2 mt-1">
        {Array.from({ length: 4 }).map((_, i) => {
          const isActive = i < completedSessions % 4
          return (
            <span
              key={i}
              className="w-3 h-3 rounded-full transition-all relative"
              style={{
                background: isActive
                  ? "radial-gradient(circle at 35% 35%, oklch(0.85 0.12 210) 0%, oklch(0.55 0.16 230) 70%)"
                  : "radial-gradient(circle at 35% 35%, oklch(0.92 0.02 220 / 0.5) 0%, oklch(0.80 0.03 220 / 0.3) 70%)",
                boxShadow: isActive
                  ? "inset 2px 2px 4px oklch(1 0 0 / 0.5), inset -1px -1px 3px oklch(0.40 0.14 235 / 0.5), 0 0 8px oklch(0.58 0.16 230 / 0.5)"
                  : "inset 2px 2px 3px oklch(1 0 0 / 0.25), inset -1px -1px 2px oklch(0.50 0.03 220 / 0.2)",
              }}
            >
              <span
                className="absolute top-[15%] left-[20%] w-[35%] h-[35%] rounded-full pointer-events-none"
                style={{
                  background: "radial-gradient(circle, oklch(1 0 0 / 0.7) 0%, transparent 70%)",
                }}
              />
            </span>
          )
        })}
      </div>
    </div>
  )
}
