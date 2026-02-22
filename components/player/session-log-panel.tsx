"use client"

import { useEffect, useRef, useState } from "react"
import { usePathname } from "next/navigation"
import {
  getTodaySessions,
  getTodayFocusMinutes,
  getTodayBreakMinutes,
  getStreak,
} from "@/lib/sessions/storage"
import type { Session } from "@/lib/sessions/types"
import { Flame, Clock, Pin } from "lucide-react"

interface SessionLogPanelProps {
  lockedInMain?: boolean
}

export function SessionLogPanel({ lockedInMain = false }: SessionLogPanelProps) {
  const pathname = usePathname()
  const rootRef = useRef<HTMLDivElement | null>(null)
  const [sessions, setSessions] = useState<Session[]>([])
  const [focusMin, setFocusMin] = useState(0)
  const [breakMin, setBreakMin] = useState(0)
  const [streak, setStreak] = useState(0)
  const [showAll, setShowAll] = useState(false)
  const [pinned, setPinned] = useState(false)
  const defaultVisibleCount = 3

  useEffect(() => {
    if (lockedInMain) {
      setPinned(false)
      return
    }
    try {
      setPinned(localStorage.getItem("modular_pin_main_session_log") === "1")
    } catch {}
  }, [lockedInMain])

  useEffect(() => {
    if (lockedInMain) return
    try {
      localStorage.setItem("modular_pin_main_session_log", pinned ? "1" : "0")
    } catch {}
  }, [pinned, lockedInMain])

  useEffect(() => {
    function refresh() {
      setSessions(getTodaySessions().reverse())
      setFocusMin(getTodayFocusMinutes())
      setBreakMin(getTodayBreakMinutes())
      setStreak(getStreak())
    }
    refresh()
    const id = setInterval(refresh, 5000)
    return () => clearInterval(id)
  }, [])

  useEffect(() => {
    const node = rootRef.current
    if (!node || pathname !== "/" || lockedInMain) return

    function visibleRatio(rect: DOMRect) {
      const vw = window.innerWidth
      const vh = window.innerHeight
      const w = Math.max(0, Math.min(rect.right, vw) - Math.max(rect.left, 0))
      const h = Math.max(0, Math.min(rect.bottom, vh) - Math.max(rect.top, 0))
      const area = w * h
      const total = Math.max(1, rect.width * rect.height)
      return area / total
    }

    function recoverIfHidden() {
      const rect = node!.getBoundingClientRect()
      const ratio = visibleRatio(rect)
      const handleHidden = rect.top < 8 || rect.top > window.innerHeight - 84
      if (ratio >= 0.32 && rect.bottom > 24 && rect.top < window.innerHeight - 24 && !handleHidden) return
      node!.style.transform = "translate(0px, 0px)"
      node!.style.removeProperty("width")
      node!.style.removeProperty("height")
      try {
        localStorage.removeItem("modular_card_main_session_log")
      } catch {}
    }

    const t1 = window.setTimeout(recoverIfHidden, 40)
    const t2 = window.setTimeout(recoverIfHidden, 240)
    return () => {
      window.clearTimeout(t1)
      window.clearTimeout(t2)
    }
  }, [pathname, lockedInMain])

  const hasOverflow = sessions.length > defaultVisibleCount
  useEffect(() => {
    if (!hasOverflow && showAll) {
      setShowAll(false)
    }
  }, [hasOverflow, showAll])

  const visibleSessions = showAll
    ? sessions
    : sessions.slice(0, defaultVisibleCount)

  return (
    <div
      ref={rootRef}
      className={
        lockedInMain
          ? "session-log-panel-main aero-glass wet-hover-target w-full h-[220px] min-h-[220px] relative rounded-xl p-4 overflow-hidden flex flex-col"
          : "aero-glass wet-hover-target modular-card w-full h-full min-h-[188px] relative rounded-xl p-4 overflow-hidden flex flex-col"
      }
      data-modular-id="main_session_log"
      data-modular-snap-home={lockedInMain ? undefined : "true"}
      data-modular-reset-size-on-snap={lockedInMain ? undefined : "true"}
      data-modular-min-w={lockedInMain ? undefined : "360"}
      data-modular-min-h={lockedInMain ? undefined : "188"}
      data-modular-pinned={lockedInMain ? undefined : pinned ? "true" : undefined}
    >
      <div
        data-modular-drag-handle={lockedInMain ? undefined : "true"}
        className={`relative z-10 shrink-0 flex flex-wrap items-center justify-between gap-2 mb-3 ${
          lockedInMain || pinned ? "cursor-default" : "cursor-grab active:cursor-grabbing"
        }`}
      >
        <span className="text-[10px] font-bold text-foreground/80 uppercase tracking-wider">
          Today
        </span>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="flex items-center gap-1 text-xs font-bold text-primary">
            <Clock className="w-3.5 h-3.5" />
            {Math.round(focusMin)}m
          </span>
          <span className="flex items-center gap-1 text-xs font-bold text-chart-2">
            Break {Math.round(breakMin)}m
          </span>
          <span className="flex items-center gap-1 text-xs font-bold text-chart-5">
            <Flame className="w-3.5 h-3.5" />
            {streak}d
          </span>
          {!lockedInMain && (
            <button
              type="button"
              className={`floating-media-pin ${pinned ? "is-pinned" : ""}`}
              onPointerDown={(e) => {
                e.preventDefault()
                e.stopPropagation()
                setPinned((prev) => !prev)
              }}
              onClick={(e) => {
                e.preventDefault()
                e.stopPropagation()
              }}
              aria-label={pinned ? "Unpin today panel" : "Pin today panel"}
              title={pinned ? "Unpin panel" : "Pin panel"}
            >
              <Pin className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
      {sessions.length === 0 ? (
        <p className="relative z-10 flex-1 flex items-center justify-center text-xs font-medium text-foreground/70 text-center py-3">
          No sessions yet. Start focusing!
        </p>
      ) : (
        <>
          <ul className="relative z-10 min-h-0 flex-1 flex flex-col gap-1.5 overflow-y-auto pr-1">
            {visibleSessions.map((s) => (
              <li
                key={s.id}
                className="flex items-center justify-between gap-2 text-xs font-medium px-3 py-1.5 rounded-lg"
                style={{
                  background: "oklch(1 0 0 / 0.15)",
                  backdropFilter: "blur(4px)",
                }}
              >
                <span className="text-foreground/90 capitalize font-semibold truncate">{s.type}</span>
                <span className="text-foreground/60 shrink-0">
                  {Math.round(s.durationSec / 60)}m
                </span>
              </li>
            ))}
          </ul>
          {hasOverflow && (
            <div className="relative z-10 mt-2">
              <button
                type="button"
                onClick={() => setShowAll((prev) => !prev)}
                className="aqua-btn px-3 py-1 rounded-full text-[11px] font-semibold"
              >
                {showAll ? "Show less" : `Show all (${sessions.length})`}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  )
}
