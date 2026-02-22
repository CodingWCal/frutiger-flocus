"use client"

import { useEffect, useState } from "react"
import { PlayerShell } from "@/components/player/player-shell"
import {
  getSessions,
  getStreak,
  getTodayFocusMinutes,
  getTodayBreakMinutes,
} from "@/lib/sessions/storage"
import type { Session } from "@/lib/sessions/types"
import { Flame, Clock, Calendar, Hash } from "lucide-react"

function getWeeklyTotals(sessions: Session[]) {
  const now = new Date()
  const days: { label: string; minutes: number }[] = []
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now)
    d.setDate(d.getDate() - i)
    const dateStr = d.toLocaleDateString()
    const dayLabel = d.toLocaleDateString(undefined, { weekday: "short" })
    const mins =
      sessions
        .filter(
          (s) =>
            s.type === "focus" &&
            new Date(s.createdAt).toLocaleDateString() === dateStr
        )
        .reduce((sum, s) => sum + s.durationSec, 0) / 60
    days.push({ label: dayLabel, minutes: Math.round(mins) })
  }
  return days
}

export default function StatsPage() {
  const [mounted, setMounted] = useState(false)
  const [sessions, setSessions] = useState<Session[]>([])
  const [streak, setStreak] = useState(0)
  const [todayMin, setTodayMin] = useState(0)
  const [todayBreakMin, setTodayBreakMin] = useState(0)
  const [showAll, setShowAll] = useState(false)

  useEffect(() => {
    setMounted(true)
    setSessions(getSessions())
    setStreak(getStreak())
    setTodayMin(getTodayFocusMinutes())
    setTodayBreakMin(getTodayBreakMinutes())
  }, [])

  if (!mounted) return null

  const weekly = getWeeklyTotals(sessions)
  const maxMin = Math.max(...weekly.map((d) => d.minutes), 1)
  const totalFocusSessions = sessions.filter((s) => s.type === "focus").length
  const totalBreakSessions = sessions.filter((s) => s.type === "break").length
  const totalFocusMinutes = Math.round(
    sessions
      .filter((s) => s.type === "focus")
      .reduce((sum, s) => sum + s.durationSec, 0) / 60
  )
  const totalBreakMinutes = Math.round(
    sessions
      .filter((s) => s.type === "break")
      .reduce((sum, s) => sum + s.durationSec, 0) / 60
  )
  const totalSessions = sessions.length

  return (
    <PlayerShell>
      <div className="flex flex-col gap-5">
        {/* Stat cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <StatCard
            icon={<Clock className="w-5 h-5" />}
            iconColor="oklch(0.55 0.16 230)"
            label="Today Focus"
            value={`${Math.round(todayMin)}m`}
          />
          <StatCard
            icon={<Clock className="w-5 h-5" />}
            iconColor="oklch(0.58 0.18 170)"
            label="Today Break"
            value={`${Math.round(todayBreakMin)}m`}
          />
          <StatCard
            icon={<Flame className="w-5 h-5" />}
            iconColor="oklch(0.60 0.20 30)"
            label="Streak"
            value={`${streak}d`}
          />
        </div>

        <button
          type="button"
          onClick={() => setShowAll((v) => !v)}
          className="aqua-btn self-center px-3 py-1.5 rounded-full text-xs font-semibold tracking-wide"
        >
          {showAll ? "Hide Extra Stats" : "Show All Stats"}
        </button>

        {showAll && (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <StatCard
              icon={<Hash className="w-5 h-5" />}
              iconColor="oklch(0.58 0.18 170)"
              label="Focus Sessions"
              value={`${totalFocusSessions}`}
            />
            <StatCard
              icon={<Calendar className="w-5 h-5" />}
              iconColor="oklch(0.72 0.14 90)"
              label="Break Sessions"
              value={`${totalBreakSessions}`}
            />
            <StatCard
              icon={<Calendar className="w-5 h-5" />}
              iconColor="oklch(0.72 0.14 90)"
              label="Focus Total"
              value={`${totalFocusMinutes}m`}
            />
            <StatCard
              icon={<Calendar className="w-5 h-5" />}
              iconColor="oklch(0.60 0.14 260)"
              label="Break Total"
              value={`${totalBreakMinutes}m`}
            />
            <StatCard
              icon={<Hash className="w-5 h-5" />}
              iconColor="oklch(0.55 0.16 230)"
              label="All Sessions"
              value={`${totalSessions}`}
            />
          </div>
        )}

        {/* Weekly chart */}
        <div className="aero-glass relative rounded-xl p-5 overflow-hidden">
          <span className="relative z-10 text-[10px] font-bold text-foreground/50 uppercase tracking-wider">
            This Week
          </span>
          <div className="relative z-10 flex items-end justify-between gap-2 mt-5 h-36">
            {weekly.map((day) => (
              <div
                key={day.label}
                className="flex-1 flex flex-col items-center gap-1.5"
              >
                <div className="w-full flex items-end justify-center h-28">
                  <div
                    className="w-full max-w-8 rounded-full transition-all relative overflow-hidden"
                    style={{
                      height: `${(day.minutes / maxMin) * 100}%`,
                      minHeight: day.minutes > 0 ? "6px" : "0px",
                      background:
                        "linear-gradient(180deg, oklch(0.72 0.12 215) 0%, oklch(0.55 0.16 230) 100%)",
                      boxShadow:
                        "inset 0 1px 0 oklch(1 0 0 / 0.35), 0 2px 6px oklch(0.55 0.16 230 / 0.3)",
                    }}
                  >
                    {/* Specular highlight on bar */}
                    <span
                      className="absolute top-0 left-[20%] right-[20%] h-[40%] rounded-b-full"
                      style={{
                        background:
                          "linear-gradient(180deg, oklch(1 0 0 / 0.35) 0%, transparent 100%)",
                      }}
                    />
                  </div>
                </div>
                <span className="text-[10px] font-medium text-muted-foreground">
                  {day.label}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Session log */}
        <div className="aero-glass relative rounded-xl p-5 overflow-hidden">
          <span className="relative z-10 text-[10px] font-bold text-foreground/50 uppercase tracking-wider">
            All Sessions
          </span>
          {sessions.length === 0 ? (
            <p className="relative z-10 text-xs text-muted-foreground text-center py-6">
              No sessions logged yet.
            </p>
          ) : (
            <ul className="relative z-10 flex flex-col gap-1.5 mt-3 max-h-48 overflow-y-auto">
              {[...sessions].reverse().map((s) => (
                <li
                  key={s.id}
                  className="flex items-center justify-between text-xs font-medium px-3 py-2 rounded-lg"
                  style={{
                    background: "oklch(1 0 0 / 0.15)",
                    backdropFilter: "blur(4px)",
                  }}
                >
                  <span className="text-foreground capitalize">{s.type}</span>
                  <span className="text-muted-foreground">
                    {Math.round(s.durationSec / 60)}m
                  </span>
                  <span className="text-muted-foreground">
                    {new Date(s.createdAt).toLocaleDateString()}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </PlayerShell>
  )
}

function StatCard({
  icon,
  iconColor,
  label,
  value,
}: {
  icon: React.ReactNode
  iconColor: string
  label: string
  value: string
}) {
  return (
    <div className="aero-glass relative rounded-xl p-4 flex flex-col items-center gap-1.5 overflow-hidden">
      {/* Icon orb */}
      <span
        className="relative z-10 w-9 h-9 rounded-full flex items-center justify-center"
        style={{
          background: `linear-gradient(180deg, ${iconColor.replace(")", " / 0.3)")} 0%, ${iconColor.replace(")", " / 0.1)")} 100%)`,
          color: iconColor,
          boxShadow: `inset 0 1px 0 oklch(1 0 0 / 0.3)`,
        }}
      >
        {icon}
      </span>
      <span className="relative z-10 text-2xl font-bold text-foreground tabular-nums">
        {value}
      </span>
      <span className="relative z-10 text-[10px] font-bold text-foreground/50 uppercase tracking-wider">
        {label}
      </span>
    </div>
  )
}
