"use client"

import { useEffect, useRef, useState } from "react"
import { usePathname } from "next/navigation"
import { CheckSquare, MessageCircle, Quote, StickyNote, Pin } from "lucide-react"

interface WidgetDockProps {
  rightRail?: boolean
  lockedInMain?: boolean
  sessionTick?: number
}

const POSITIVE_QUOTES = [
  "Small progress is still progress. Keep going.",
  "You are building momentum one focused block at a time.",
  "Consistency beats intensity. Show up for this session.",
  "Your future self will thank you for this discipline.",
  "Breathe, focus, and finish the next right thing.",
]

type Presence = "online" | "away" | "busy" | "invisible"

const PRESENCE_META: Record<
  Presence,
  {
    label: string
    dotClass: string
    chipClass: string
  }
> = {
  online: {
    label: "Online",
    dotClass: "bg-emerald-400 shadow-[0_0_8px_rgba(16,185,129,0.65)]",
    chipClass: "border-emerald-300/60 bg-emerald-100/60 text-emerald-700",
  },
  away: {
    label: "Away",
    dotClass: "bg-amber-400 shadow-[0_0_8px_rgba(245,158,11,0.65)]",
    chipClass: "border-amber-300/60 bg-amber-100/60 text-amber-700",
  },
  busy: {
    label: "Busy",
    dotClass: "bg-rose-400 shadow-[0_0_8px_rgba(244,63,94,0.65)]",
    chipClass: "border-rose-300/60 bg-rose-100/60 text-rose-700",
  },
  invisible: {
    label: "Invisible",
    dotClass: "bg-slate-400 shadow-[0_0_8px_rgba(100,116,139,0.5)]",
    chipClass: "border-slate-300/60 bg-slate-100/60 text-slate-700",
  },
}

export function WidgetDock({
  rightRail = false,
  lockedInMain = false,
  sessionTick = 0,
}: WidgetDockProps) {
  const pathname = usePathname()
  const rootRef = useRef<HTMLDivElement | null>(null)
  const lastSessionTickRef = useRef(sessionTick)
  const [tab, setTab] = useState<"notes" | "tasks" | "quote" | "status">("notes")
  const [note, setNote] = useState("")
  const [tasks, setTasks] = useState<Array<{ id: string; text: string; done: boolean }>>([])
  const [newTask, setNewTask] = useState("")
  const [quote, setQuote] = useState(POSITIVE_QUOTES[0])
  const [quoteIndex, setQuoteIndex] = useState(0)
  const [presence, setPresence] = useState<Presence>("online")
  const [statusMessage, setStatusMessage] = useState("Focused and making progress.")
  const [pinned, setPinned] = useState(false)

  const isRightRail = rightRail && !lockedInMain
  const presenceMeta = PRESENCE_META[presence]

  useEffect(() => {
    try {
      const saved = localStorage.getItem("quick_focus_note")
      if (saved) setNote(saved)
      const savedTasks = localStorage.getItem("quick_focus_tasks")
      if (savedTasks) setTasks(JSON.parse(savedTasks))
      const savedQuoteIndex = localStorage.getItem("quick_focus_quote_idx")
      if (savedQuoteIndex) {
        const parsed = Number.parseInt(savedQuoteIndex, 10)
        if (Number.isFinite(parsed)) {
          const normalized = ((parsed % POSITIVE_QUOTES.length) + POSITIVE_QUOTES.length) % POSITIVE_QUOTES.length
          setQuoteIndex(normalized)
          setQuote(POSITIVE_QUOTES[normalized])
        }
      }
      const savedPresence = localStorage.getItem("quick_focus_presence")
      if (
        savedPresence === "online" ||
        savedPresence === "away" ||
        savedPresence === "busy" ||
        savedPresence === "invisible"
      ) {
        setPresence(savedPresence)
      }
      const savedStatusMessage = localStorage.getItem("quick_focus_status_message")
      if (savedStatusMessage) setStatusMessage(savedStatusMessage)
      if (!isRightRail && !lockedInMain) {
        setPinned(localStorage.getItem("modular_pin_main_widget_dock") === "1")
      } else {
        setPinned(false)
      }
    } catch {}
  }, [isRightRail, lockedInMain])

  useEffect(() => {
    try {
      localStorage.setItem("quick_focus_note", note)
    } catch {}
  }, [note])

  useEffect(() => {
    try {
      localStorage.setItem("quick_focus_tasks", JSON.stringify(tasks))
    } catch {}
  }, [tasks])

  useEffect(() => {
    try {
      localStorage.setItem("quick_focus_quote_idx", String(quoteIndex))
    } catch {}
  }, [quoteIndex])

  useEffect(() => {
    try {
      localStorage.setItem("quick_focus_presence", presence)
    } catch {}
  }, [presence])

  useEffect(() => {
    try {
      localStorage.setItem("quick_focus_status_message", statusMessage)
    } catch {}
  }, [statusMessage])

  useEffect(() => {
    if (isRightRail || lockedInMain) return
    try {
      localStorage.setItem("modular_pin_main_widget_dock", pinned ? "1" : "0")
    } catch {}
  }, [pinned, isRightRail, lockedInMain])

  useEffect(() => {
    if (sessionTick === lastSessionTickRef.current) return
    lastSessionTickRef.current = sessionTick
    if (sessionTick <= 0) return
    setQuoteIndex((prev) => {
      if (POSITIVE_QUOTES.length <= 1) {
        setQuote(POSITIVE_QUOTES[0])
        return 0
      }
      let next = prev
      while (next === prev) {
        next = Math.floor(Math.random() * POSITIVE_QUOTES.length)
      }
      setQuote(POSITIVE_QUOTES[next])
      return next
    })
  }, [sessionTick])

  useEffect(() => {
    const node = rootRef.current
    if (!node || pathname !== "/" || isRightRail || lockedInMain) return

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
        localStorage.removeItem("modular_card_main_widget_dock")
      } catch {}
    }

    const t1 = window.setTimeout(recoverIfHidden, 40)
    const t2 = window.setTimeout(recoverIfHidden, 240)
    return () => {
      window.clearTimeout(t1)
      window.clearTimeout(t2)
    }
  }, [pathname, isRightRail, lockedInMain])

  function addTask() {
    const text = newTask.trim()
    if (!text) return
    setTasks((prev) => [...prev, { id: `${Date.now()}-${prev.length}`, text, done: false }])
    setNewTask("")
  }

  return (
    <div
      ref={rootRef}
      className={
        isRightRail
          ? "aero-glass wet-hover-target fixed right-[18px] z-[46] h-[220px] min-h-[220px] rounded-xl p-4 overflow-hidden flex flex-col"
          : lockedInMain
          ? "widget-dock-main aero-glass wet-hover-target w-full h-[220px] min-h-[220px] relative rounded-xl p-4 overflow-hidden flex flex-col"
          : "aero-glass wet-hover-target modular-card w-full h-full min-h-[220px] relative rounded-xl p-4 overflow-hidden flex flex-col"
      }
      style={
        isRightRail
          ? {
              top: "min(708px, calc(100vh - 236px))",
              width: "min(360px, calc(100vw - 24px))",
            }
          : undefined
      }
      data-modular-id={isRightRail ? undefined : "main_widget_dock"}
      data-modular-snap-home={isRightRail || lockedInMain ? undefined : "true"}
      data-modular-reset-size-on-snap={isRightRail || lockedInMain ? undefined : "true"}
      data-modular-min-w={isRightRail || lockedInMain ? undefined : "320"}
      data-modular-min-h={isRightRail || lockedInMain ? undefined : "220"}
      data-modular-pinned={isRightRail || lockedInMain ? undefined : pinned ? "true" : undefined}
    >
      <div
        data-modular-drag-handle={isRightRail || lockedInMain ? undefined : "true"}
        className={`relative z-10 shrink-0 flex items-center gap-1.5 px-1 py-1 mb-2.5 ${
          isRightRail || lockedInMain || pinned ? "cursor-default" : "cursor-grab active:cursor-grabbing"
        }`}
      >
        <StickyNote className="w-3.5 h-3.5 text-primary shrink-0" />
        <span className="text-[10px] font-bold text-foreground/80 uppercase tracking-wider">
          Quick Widgets
        </span>
        {!isRightRail && !lockedInMain && (
          <button
            type="button"
            className={`floating-media-pin ml-auto ${pinned ? "is-pinned" : ""}`}
            onPointerDown={(e) => {
              e.preventDefault()
              e.stopPropagation()
              setPinned((prev) => !prev)
            }}
            onClick={(e) => {
              e.preventDefault()
              e.stopPropagation()
            }}
            aria-label={pinned ? "Unpin quick widgets panel" : "Pin quick widgets panel"}
            title={pinned ? "Unpin panel" : "Pin panel"}
          >
            <Pin className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      <div className="relative z-10 shrink-0 flex flex-wrap items-center gap-2 mb-3">
        <button type="button" onClick={() => setTab("notes")} className={`px-3 py-1 rounded-full text-[11px] font-semibold ${tab === "notes" ? "aqua-btn" : "bg-input/60 border border-border text-foreground/75"}`}>Notes</button>
        <button type="button" onClick={() => setTab("tasks")} className={`px-3 py-1 rounded-full text-[11px] font-semibold inline-flex items-center gap-1 ${tab === "tasks" ? "aqua-btn" : "bg-input/60 border border-border text-foreground/75"}`}><CheckSquare className="w-3 h-3" />Tasks</button>
        <button type="button" onClick={() => setTab("quote")} className={`px-3 py-1 rounded-full text-[11px] font-semibold inline-flex items-center gap-1 ${tab === "quote" ? "aqua-btn" : "bg-input/60 border border-border text-foreground/75"}`}><Quote className="w-3 h-3" />Quote</button>
        <button type="button" onClick={() => setTab("status")} className={`px-3 py-1 rounded-full text-[11px] font-semibold inline-flex items-center gap-1 ${tab === "status" ? "aqua-btn" : "bg-input/60 border border-border text-foreground/75"}`}><MessageCircle className="w-3 h-3" />Status</button>
      </div>

      {tab === "notes" && (
        <div className="relative z-10 flex-1 min-h-0">
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Quick note..."
            className="quick-note-input relative z-10 block h-full w-full min-h-0 max-h-full rounded-lg border border-border bg-input/55 p-2.5 text-xs text-foreground/90 outline-none focus:ring-2 focus:ring-primary/35 resize-none overflow-y-auto"
          />
        </div>
      )}

      {tab === "tasks" && (
        <div className="relative z-10 flex-1 min-h-0 flex flex-col">
          <div className="flex gap-2 mb-2 shrink-0">
            <input
              value={newTask}
              onChange={(e) => setNewTask(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && addTask()}
              placeholder="Add task..."
              className="w-full h-8 rounded-lg border border-border bg-input/55 px-2 text-xs"
            />
            <button type="button" onClick={addTask} className="aqua-btn px-3 rounded-lg text-xs font-semibold">Add</button>
          </div>
          <ul className="min-h-0 flex-1 overflow-y-auto space-y-1 pr-1">
            {tasks.map((task) => (
              <li key={task.id} className="flex items-center gap-2 text-xs">
                <input
                  type="checkbox"
                  checked={task.done}
                  onChange={() =>
                    setTasks((prev) =>
                      prev.map((t) => (t.id === task.id ? { ...t, done: !t.done } : t))
                    )
                  }
                />
                <span className={task.done ? "line-through opacity-60" : ""}>{task.text}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {tab === "quote" && (
        <p className="relative z-10 flex-1 min-h-0 overflow-y-auto pr-1 text-xs leading-relaxed text-foreground/85 italic">
          "{quote}"
        </p>
      )}

      {tab === "status" && (
        <div className="relative z-10 flex-1 min-h-0 overflow-y-auto pr-1 text-xs text-foreground/85">
          <div className="rounded-lg border border-sky-200/70 bg-[linear-gradient(180deg,rgba(235,249,255,0.9),rgba(218,239,251,0.76))] p-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.7),0_4px_14px_rgba(34,130,196,0.15)]">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-sky-800/80">
                FLOCUS BUD
              </span>
              <span className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${presenceMeta.chipClass}`}>
                {presenceMeta.label}
              </span>
            </div>
            <div className="mb-2 flex items-center gap-2 rounded-md border border-sky-200/70 bg-white/50 px-2 py-2">
              <div className="relative h-9 w-9 shrink-0 rounded-md border border-sky-300/75 bg-[radial-gradient(circle_at_28%_22%,rgba(255,255,255,0.85),rgba(111,212,255,0.72)_45%,rgba(26,155,222,0.76)_100%)]">
                <span className="absolute -right-1 -bottom-1 inline-block h-3.5 w-3.5 rounded-full border-2 border-white/85 bg-emerald-400 shadow-[0_0_7px_rgba(16,185,129,0.55)]" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-[11px] font-bold tracking-[0.02em] text-sky-900/85">focusbuddy_24</p>
                <p className="truncate text-[10px] text-sky-900/65">Now Playing: Focus Mode</p>
              </div>
            </div>
            <div className="mb-2 grid grid-cols-2 gap-1.5">
              {([
                ["online", "Online"],
                ["away", "Away"],
                ["busy", "Busy"],
                ["invisible", "Invisible"],
              ] as const).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setPresence(value)}
                  className={`rounded-md border px-2 py-1 text-[11px] font-semibold transition ${
                    presence === value
                      ? "border-sky-400/70 bg-sky-200/55 text-sky-800 shadow-[0_0_0_1px_rgba(56,189,248,0.25)_inset]"
                      : "border-sky-200/70 bg-white/45 text-sky-800/75 hover:bg-white/65"
                  }`}
                >
                  <span className="inline-flex items-center gap-1">
                    <span
                      className={`inline-block h-2.5 w-2.5 rounded-full ${
                        PRESENCE_META[value].dotClass
                      }`}
                    />
                    {label}
                  </span>
                </button>
              ))}
            </div>
            <input
              value={statusMessage}
              onChange={(event) => setStatusMessage(event.target.value)}
              placeholder="Set away message..."
              className="h-8 w-full rounded-md border border-sky-200/80 bg-white/70 px-2 text-[11px] text-sky-900/80 outline-none focus:ring-2 focus:ring-sky-300/55"
            />
            <p className="mt-1.5 truncate text-[10px] text-sky-900/60">Status: {statusMessage || "No status set."}</p>
          </div>
        </div>
      )}
    </div>
  )
}
