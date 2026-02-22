import type { Session } from "./types"

const STORAGE_KEY = "pomodoro_sessions"

function generateId(): string {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36)
}

export function getSessions(): Session[] {
  if (typeof window === "undefined") return []
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? (JSON.parse(raw) as Session[]) : []
  } catch {
    return []
  }
}

export function logSession(params: {
  type: "focus" | "break"
  durationSec: number
}): Session {
  const now = new Date()
  const session: Session = {
    id: generateId(),
    type: params.type,
    startAt: new Date(
      now.getTime() - params.durationSec * 1000
    ).toISOString(),
    endAt: now.toISOString(),
    durationSec: params.durationSec,
    createdAt: now.toISOString(),
  }
  const sessions = getSessions()
  sessions.push(session)
  localStorage.setItem(STORAGE_KEY, JSON.stringify(sessions))
  return session
}

export function getTodaySessions(): Session[] {
  const today = new Date().toLocaleDateString()
  return getSessions().filter(
    (s) => new Date(s.createdAt).toLocaleDateString() === today
  )
}

export function getTodayFocusMinutes(): number {
  return getTodaySessions()
    .filter((s) => s.type === "focus")
    .reduce((sum, s) => sum + s.durationSec, 0) / 60
}

export function getTodayBreakMinutes(): number {
  return getTodaySessions()
    .filter((s) => s.type === "break")
    .reduce((sum, s) => sum + s.durationSec, 0) / 60
}

export function getStreak(): number {
  const sessions = getSessions().filter((s) => s.type === "focus")
  if (sessions.length === 0) return 0

  const daySet = new Set(
    sessions.map((s) => new Date(s.createdAt).toLocaleDateString())
  )
  const days = Array.from(daySet).sort(
    (a, b) => new Date(b).getTime() - new Date(a).getTime()
  )

  let streak = 0
  const now = new Date()
  for (let i = 0; i < days.length; i++) {
    const expected = new Date(now)
    expected.setDate(expected.getDate() - i)
    if (days[i] === expected.toLocaleDateString()) {
      streak++
    } else {
      break
    }
  }
  return streak
}
