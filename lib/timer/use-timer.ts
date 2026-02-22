"use client"

import { useState, useRef, useCallback, useEffect } from "react"
import {
  type TimerState,
  type TimerConfig,
  DEFAULT_CONFIG,
  createInitialState,
  transitionToNextMode,
  resetTimer,
} from "./timer-machine"
import { logSession } from "@/lib/sessions/storage"

export function useTimer(configOverride?: Partial<TimerConfig>) {
  const initialConfig: TimerConfig = {
    focusMin: configOverride?.focusMin ?? DEFAULT_CONFIG.focusMin,
    breakMin: configOverride?.breakMin ?? DEFAULT_CONFIG.breakMin,
    longBreakMin: configOverride?.longBreakMin ?? DEFAULT_CONFIG.longBreakMin,
    longBreakInterval:
      configOverride?.longBreakInterval ?? DEFAULT_CONFIG.longBreakInterval,
    autoStartNextSession:
      configOverride?.autoStartNextSession ?? DEFAULT_CONFIG.autoStartNextSession,
  }
  const [state, setState] = useState<TimerState>(() =>
    createInitialState(initialConfig)
  )
  const configRef = useRef<TimerConfig>(initialConfig)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const endTimeRef = useRef<number>(0)

  useEffect(() => {
    const nextConfig: TimerConfig = {
      focusMin: configOverride?.focusMin ?? DEFAULT_CONFIG.focusMin,
      breakMin: configOverride?.breakMin ?? DEFAULT_CONFIG.breakMin,
      longBreakMin: configOverride?.longBreakMin ?? DEFAULT_CONFIG.longBreakMin,
      longBreakInterval:
        configOverride?.longBreakInterval ?? DEFAULT_CONFIG.longBreakInterval,
      autoStartNextSession:
        configOverride?.autoStartNextSession ?? DEFAULT_CONFIG.autoStartNextSession,
    }
    configRef.current = nextConfig
    setState((prev) => {
      if (prev.status === "running") return prev
      return resetTimer(prev, nextConfig)
    })
  }, [
    configOverride?.focusMin,
    configOverride?.breakMin,
    configOverride?.longBreakMin,
    configOverride?.longBreakInterval,
    configOverride?.autoStartNextSession,
  ])

  const clearTick = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current)
      intervalRef.current = null
    }
  }, [])

  const start = useCallback(() => {
    setState((prev) => {
      if (prev.status === "running") return prev
      endTimeRef.current = Date.now() + prev.remainingMs
      return { ...prev, status: "running" }
    })
  }, [])

  const pause = useCallback(() => {
    clearTick()
    setState((prev) => {
      if (prev.status !== "running") return prev
      const remaining = Math.max(0, endTimeRef.current - Date.now())
      return { ...prev, status: "paused", remainingMs: remaining }
    })
  }, [clearTick])

  const reset = useCallback(() => {
    clearTick()
    endTimeRef.current = 0
    setState((prev) => resetTimer(prev, configRef.current))
  }, [clearTick])

  const skip = useCallback(() => {
    clearTick()
    endTimeRef.current = 0
    setState((prev) => transitionToNextMode(prev, configRef.current))
  }, [clearTick])

  const seekToProgress = useCallback((nextProgress: number) => {
    setState((prev) => {
      const clamped = Math.max(0, Math.min(1, nextProgress))
      const remaining = Math.max(0, prev.totalMs * (1 - clamped))
      if (prev.status === "running") {
        endTimeRef.current = Date.now() + remaining
      }
      return { ...prev, remainingMs: remaining }
    })
  }, [])

  // Tick loop
  useEffect(() => {
    if (state.status !== "running") return
    const tick = () => {
      setState((prev) => {
        if (prev.status !== "running") return prev
        const remaining = endTimeRef.current - Date.now()
        if (remaining <= 0) {
          // Session complete
          if (prev.mode === "focus" || prev.mode === "break" || prev.mode === "longBreak") {
            logSession({
              type: prev.mode === "focus" ? "focus" : "break",
              durationSec: Math.round(prev.totalMs / 1000),
            })
          }
          const nextState = transitionToNextMode(prev, configRef.current)
          if (configRef.current.autoStartNextSession) {
            endTimeRef.current = Date.now() + nextState.totalMs
            return { ...nextState, status: "running" }
          }
          return { ...nextState, status: "idle" }
        }
        return { ...prev, remainingMs: remaining }
      })
    }

    // Run once immediately so the display starts updating right away.
    tick()
    intervalRef.current = setInterval(tick, 100)
    return () => clearTick()
  }, [state.status, clearTick])

  const progress =
    state.totalMs > 0 ? 1 - state.remainingMs / state.totalMs : 0

  return { state, progress, start, pause, reset, skip, seekToProgress }
}
