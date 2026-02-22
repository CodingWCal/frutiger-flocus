import type { TimerStatus } from "./timer-machine"

export function formatRemainingTime(ms: number, status: TimerStatus): string {
  const safeMs = Math.max(0, ms)
  const totalSec =
    status === "running"
      ? Math.max(0, Math.floor(safeMs / 1000))
      : Math.max(0, Math.ceil(safeMs / 1000))
  const min = Math.floor(totalSec / 60)
  const sec = totalSec % 60
  return `${min.toString().padStart(2, "0")}:${sec.toString().padStart(2, "0")}`
}
