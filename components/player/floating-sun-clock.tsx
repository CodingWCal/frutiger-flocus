"use client"

import { useEffect, useMemo, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from "react"
import { getSettings } from "@/lib/settings"
import { Pin, SunMedium } from "lucide-react"

type SunClockLayout = {
  x: number
  y: number
  w: number
  h: number
  pinned: boolean
}

const CLOCK_STORAGE_KEY = "floating_sun_clock_layout"
const CLOCK_MIN_W = 186
const CLOCK_MIN_H = 208
const CLOCK_MAX_W = 360
const CLOCK_MAX_H = 420

function clamp(v: number, min: number, max: number) {
  return Math.min(max, Math.max(min, v))
}

function clampLayout(next: SunClockLayout): SunClockLayout {
  const maxW = Math.max(CLOCK_MIN_W, Math.min(CLOCK_MAX_W, window.innerWidth - 12))
  const maxH = Math.max(CLOCK_MIN_H, Math.min(CLOCK_MAX_H, window.innerHeight - 12))
  const w = clamp(next.w, CLOCK_MIN_W, maxW)
  const h = clamp(next.h, CLOCK_MIN_H, maxH)

  const minVisible = 80
  const minX = -w + minVisible
  const maxX = window.innerWidth - minVisible
  const minY = 8
  const maxY = window.innerHeight - 26

  return {
    ...next,
    x: clamp(next.x, Math.min(minX, maxX), Math.max(minX, maxX)),
    y: clamp(next.y, Math.min(minY, maxY), Math.max(minY, maxY)),
    w,
    h,
  }
}

export function FloatingSunClock() {
  const [enabled, setEnabled] = useState(true)
  const [dragging, setDragging] = useState(false)
  const [resizing, setResizing] = useState(false)
  const [parallax, setParallax] = useState({ x: 0, y: 0 })
  const [layout, setLayout] = useState<SunClockLayout>({
    x: 28,
    y: 116,
    w: 218,
    h: 246,
    pinned: false,
  })
  const [now, setNow] = useState<Date | null>(null)

  useEffect(() => {
    function refreshClockSetting() {
      const settings = getSettings()
      setEnabled(Boolean(settings.showSunClock))
    }
    refreshClockSetting()
    window.addEventListener("app-settings-changed", refreshClockSetting)
    window.addEventListener("storage", refreshClockSetting)
    return () => {
      window.removeEventListener("app-settings-changed", refreshClockSetting)
      window.removeEventListener("storage", refreshClockSetting)
    }
  }, [])

  useEffect(() => {
    try {
      const raw = localStorage.getItem(CLOCK_STORAGE_KEY)
      if (!raw) return
      const parsed = JSON.parse(raw) as Partial<SunClockLayout>
      setLayout((prev) =>
        clampLayout({
          x: typeof parsed.x === "number" ? parsed.x : prev.x,
          y: typeof parsed.y === "number" ? parsed.y : prev.y,
          w: typeof parsed.w === "number" ? parsed.w : prev.w,
          h: typeof parsed.h === "number" ? parsed.h : prev.h,
          pinned: typeof parsed.pinned === "boolean" ? parsed.pinned : prev.pinned,
        })
      )
    } catch {}
  }, [])

  useEffect(() => {
    try {
      localStorage.setItem(CLOCK_STORAGE_KEY, JSON.stringify(layout))
    } catch {}
  }, [layout])

  useEffect(() => {
    function onResize() {
      setLayout((prev) => clampLayout(prev))
    }
    window.addEventListener("resize", onResize)
    return () => {
      window.removeEventListener("resize", onResize)
    }
  }, [])

  useEffect(() => {
    setNow(new Date())
    const id = window.setInterval(() => setNow(new Date()), 250)
    return () => window.clearInterval(id)
  }, [])

  const angles = useMemo(() => {
    if (!now) {
      return {
        second: 0,
        minute: 0,
        hour: 0,
      }
    }
    const seconds = now.getSeconds() + now.getMilliseconds() / 1000
    const minutes = now.getMinutes() + seconds / 60
    const hours = (now.getHours() % 12) + minutes / 60
    return {
      second: seconds * 6,
      minute: minutes * 6,
      hour: hours * 30,
    }
  }, [now])

  const digitalTime = useMemo(
    () =>
      now
        ? now.toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
          })
        : "--:--:--",
    [now]
  )

  const faceSize = useMemo(
    () => clamp(Math.round(Math.min(layout.w - 66, layout.h - 106)), 116, 186),
    [layout.w, layout.h]
  )
  const coreSize = faceSize + 56
  const rayOrbit = Math.round(faceSize / 2 + 14)
  const tickOrbit = Math.round(faceSize / 2 - 11)
  const hourLen = Math.round(faceSize * 0.27)
  const minuteLen = Math.round(faceSize * 0.37)
  const secondLen = Math.round(faceSize * 0.43)

  const rays = useMemo(
    () =>
      Array.from({ length: 20 }).map((_, i) => ({
        angle: i * 18,
        scale: 0.72 + ((i * 13) % 7) / 13,
        offset: (i % 4) - 1,
        flare: i % 4 === 0 || i % 7 === 0,
        delay: `${(i * -0.17).toFixed(2)}s`,
      })),
    []
  )

  function beginDrag(event: ReactPointerEvent<HTMLDivElement>) {
    if (event.pointerType === "mouse" && event.button !== 0) return
    if (layout.pinned) return
    const target = event.target as HTMLElement | null
    if (target?.closest(".sun-clock-pin") || target?.closest(".sun-clock-resize-handle")) return

    const startX = event.clientX
    const startY = event.clientY
    const startLayoutX = layout.x
    const startLayoutY = layout.y
    const handleEl = event.currentTarget
    setParallax({ x: 0, y: 0 })
    setDragging(true)

    try {
      handleEl.setPointerCapture(event.pointerId)
    } catch {}

    function onMove(e: PointerEvent) {
      const dx = e.clientX - startX
      const dy = e.clientY - startY
      setLayout((prev) =>
        clampLayout({
          ...prev,
          x: startLayoutX + dx,
          y: startLayoutY + dy,
        })
      )
    }

    function onUp() {
      setDragging(false)
      try {
        handleEl.releasePointerCapture(event.pointerId)
      } catch {}
      window.removeEventListener("pointermove", onMove)
      window.removeEventListener("pointerup", onUp)
      window.removeEventListener("pointercancel", onUp)
    }

    event.preventDefault()
    window.addEventListener("pointermove", onMove, { passive: true })
    window.addEventListener("pointerup", onUp, { once: true })
    window.addEventListener("pointercancel", onUp, { once: true })
  }

  function beginResize(event: ReactPointerEvent<HTMLDivElement>) {
    if (event.pointerType === "mouse" && event.button !== 0) return
    if (layout.pinned) return

    const startX = event.clientX
    const startY = event.clientY
    const startW = layout.w
    const startH = layout.h
    const handleEl = event.currentTarget
    setParallax({ x: 0, y: 0 })
    setResizing(true)

    try {
      handleEl.setPointerCapture(event.pointerId)
    } catch {}

    function onMove(e: PointerEvent) {
      const dx = e.clientX - startX
      const dy = e.clientY - startY
      setLayout((prev) =>
        clampLayout({
          ...prev,
          w: startW + dx,
          h: startH + dy,
        })
      )
    }

    function onUp() {
      setResizing(false)
      try {
        handleEl.releasePointerCapture(event.pointerId)
      } catch {}
      window.removeEventListener("pointermove", onMove)
      window.removeEventListener("pointerup", onUp)
      window.removeEventListener("pointercancel", onUp)
    }

    event.preventDefault()
    window.addEventListener("pointermove", onMove, { passive: true })
    window.addEventListener("pointerup", onUp, { once: true })
    window.addEventListener("pointercancel", onUp, { once: true })
  }

  if (!enabled) return null

  function handlePanelPointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    if (dragging || resizing || event.pointerType === "touch") return
    const rect = event.currentTarget.getBoundingClientRect()
    const nx = ((event.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 2
    const ny = ((event.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 2
    setParallax({
      x: Math.max(-1, Math.min(1, nx)),
      y: Math.max(-1, Math.min(1, ny)),
    })
  }

  function handlePanelPointerLeave() {
    setParallax({ x: 0, y: 0 })
  }

  const tiltX = dragging || resizing ? 0 : -parallax.y * 7.5
  const tiltY = dragging || resizing ? 0 : parallax.x * 9.5
  const shiftX = dragging || resizing ? 0 : parallax.x * 6
  const shiftY = dragging || resizing ? 0 : parallax.y * 4
  const liftZ = dragging || resizing ? 0 : 13
  const innerShiftX = dragging || resizing ? 0 : parallax.x * 3.6
  const innerShiftY = dragging || resizing ? 0 : parallax.y * 3.1
  const innerLiftZ = dragging || resizing ? 0 : 10

  return (
    <div
      className={`sun-clock-panel ${layout.pinned ? "sun-clock-panel-pinned" : ""}`}
      data-dragging={dragging ? "true" : "false"}
      data-resizing={resizing ? "true" : "false"}
      onPointerMove={handlePanelPointerMove}
      onPointerLeave={handlePanelPointerLeave}
      style={{
        left: `${layout.x}px`,
        top: `${layout.y}px`,
        width: `${layout.w}px`,
        height: `${layout.h}px`,
        transform: `perspective(980px) translate3d(${shiftX.toFixed(2)}px, ${shiftY.toFixed(2)}px, ${liftZ.toFixed(2)}px) rotateX(${tiltX.toFixed(2)}deg) rotateY(${tiltY.toFixed(2)}deg)`,
        transformOrigin: "center center",
        transition: dragging || resizing ? "none" : "transform 180ms ease-out",
        willChange: "transform",
      }}
    >
      <div
        className={`sun-clock-handle ${layout.pinned ? "sun-clock-handle-pinned" : ""}`}
        onPointerDown={beginDrag}
      >
        <SunMedium className="h-3.5 w-3.5 text-[oklch(0.72_0.16_95)]" />
        <span className="sun-clock-title">Sun Clock</span>
        <button
          type="button"
          className={`sun-clock-pin ${layout.pinned ? "is-pinned" : ""}`}
          onPointerDown={(e) => {
            e.preventDefault()
            e.stopPropagation()
            setLayout((prev) => ({ ...prev, pinned: !prev.pinned }))
          }}
          onClick={(e) => {
            e.preventDefault()
            e.stopPropagation()
          }}
          aria-label={layout.pinned ? "Unpin sun clock" : "Pin sun clock"}
          title={layout.pinned ? "Unpin sun clock" : "Pin sun clock"}
        >
          <Pin className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="sun-clock-body">
        <div
          className="sun-clock-core"
          style={{
            width: `${coreSize}px`,
            height: `${coreSize}px`,
            transform: `translate3d(${innerShiftX.toFixed(2)}px, ${innerShiftY.toFixed(2)}px, ${innerLiftZ.toFixed(2)}px)`,
            transition: dragging || resizing ? "none" : "transform 180ms ease-out",
          }}
        >
          <div className="sun-clock-rays">
            {rays.map((ray, i) => (
              <span
                key={i}
                className={`sun-clock-ray ${ray.flare ? "sun-clock-ray-flare" : ""}`}
                style={
                  {
                    transform: `translate(-50%, -50%) rotate(${ray.angle}deg) translateY(-${rayOrbit + ray.offset}px) scaleY(${ray.scale})`,
                    animationDelay: ray.delay,
                  } as CSSProperties
                }
              />
            ))}
          </div>

          <div className="sun-clock-face" style={{ width: `${faceSize}px`, height: `${faceSize}px` }}>
            {Array.from({ length: 12 }).map((_, i) => (
              <span
                key={`tick-${i}`}
                className="sun-clock-tick"
                style={{
                  transform: `translate(-50%, -50%) rotate(${i * 30}deg) translateY(-${tickOrbit}px)`,
                }}
              />
            ))}
            <span
              className="sun-clock-hand sun-clock-hour"
              style={{ transform: `translateX(-50%) rotate(${angles.hour}deg)`, height: `${hourLen}px` }}
            />
            <span
              className="sun-clock-hand sun-clock-minute"
              style={{ transform: `translateX(-50%) rotate(${angles.minute}deg)`, height: `${minuteLen}px` }}
            />
            <span
              className="sun-clock-hand sun-clock-second"
              style={{ transform: `translateX(-50%) rotate(${angles.second}deg)`, height: `${secondLen}px` }}
            />
            <span className="sun-clock-center-dot" />
          </div>
        </div>

        <div className="sun-clock-digital">{digitalTime}</div>
      </div>
      <div
        className={`sun-clock-resize-handle ${layout.pinned ? "is-disabled" : ""}`}
        onPointerDown={beginResize}
      />
    </div>
  )
}
