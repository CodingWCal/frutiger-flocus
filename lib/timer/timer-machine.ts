export type TimerStatus = "idle" | "running" | "paused" | "complete"
export type TimerMode = "focus" | "break" | "longBreak"

export interface TimerState {
  status: TimerStatus
  mode: TimerMode
  remainingMs: number
  totalMs: number
  completedFocusSessions: number
}

export interface TimerConfig {
  focusMin: number
  breakMin: number
  longBreakMin: number
  longBreakInterval: number
  autoStartNextSession?: boolean
}

export const DEFAULT_CONFIG: TimerConfig = {
  focusMin: 25,
  breakMin: 5,
  longBreakMin: 15,
  longBreakInterval: 4,
  autoStartNextSession: false,
}

function modeToMs(mode: TimerMode, config: TimerConfig): number {
  switch (mode) {
    case "focus":
      return config.focusMin * 60 * 1000
    case "break":
      return config.breakMin * 60 * 1000
    case "longBreak":
      return config.longBreakMin * 60 * 1000
  }
}

export function createInitialState(config: TimerConfig): TimerState {
  const totalMs = modeToMs("focus", config)
  return {
    status: "idle",
    mode: "focus",
    remainingMs: totalMs,
    totalMs,
    completedFocusSessions: 0,
  }
}

export function nextMode(state: TimerState, config: TimerConfig): TimerMode {
  if (state.mode === "focus") {
    const next = state.completedFocusSessions + 1
    return next % config.longBreakInterval === 0 ? "longBreak" : "break"
  }
  return "focus"
}

export function transitionToNextMode(
  state: TimerState,
  config: TimerConfig
): TimerState {
  const mode = nextMode(state, config)
  const totalMs = modeToMs(mode, config)
  const completedFocusSessions =
    state.mode === "focus"
      ? state.completedFocusSessions + 1
      : state.completedFocusSessions
  return {
    status: "idle",
    mode,
    remainingMs: totalMs,
    totalMs,
    completedFocusSessions,
  }
}

export function resetTimer(state: TimerState, config: TimerConfig): TimerState {
  const totalMs = modeToMs(state.mode, config)
  return { ...state, status: "idle", remainingMs: totalMs, totalMs }
}
