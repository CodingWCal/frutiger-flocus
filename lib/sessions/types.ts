export interface Session {
  id: string
  type: "focus" | "break"
  startAt: string
  endAt: string
  durationSec: number
  createdAt: string
}
