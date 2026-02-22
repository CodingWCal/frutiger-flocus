"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { PlayerShell } from "@/components/player/player-shell"
import { TimerDisplay } from "@/components/player/timer-display"
import { TrackProgress } from "@/components/player/track-progress"
import { TransportBar } from "@/components/player/transport-bar"
import { Visualizer } from "@/components/player/visualizer"
import { SessionLogPanel } from "@/components/player/session-log-panel"
import { WidgetDock } from "@/components/player/widget-dock"
import { useTimer } from "@/lib/timer/use-timer"
import { DEFAULT_SETTINGS, getSettings } from "@/lib/settings"

type SunflowerItem = {
  id: number
  xPct: number
  bottomPx: number
  scale: number
  tilt: number
  plucked: boolean
  inPot: boolean
  potSlot: number | null
  dropX: number
  dropY: number
}

type FlowerDragState = {
  id: number
  pointerOffsetX: number
  pointerOffsetY: number
  startClientX: number
  startClientY: number
  startLeft: number
  startTop: number
}

type FlowerDragRuntime = FlowerDragState & {
  moved: boolean
  lastLeft: number
  lastTop: number
}

type PetalParticle = {
  id: number
  x: number
  y: number
  dx: number
  dy: number
  rot: number
  duration: number
  scale: number
  hue: number
}

type GrassParticle = {
  id: number
  x: number
  y: number
  dx: number
  dy: number
  rot: number
  duration: number
  scale: number
}

type SunnyConfettiParticle = {
  id: number
  x: number
  y: number
  dx: number
  dy: number
  rot: number
  duration: number
  scale: number
  hue: number
  kind: "ribbon" | "dot" | "sun"
}

const FLOWER_WIDTH = 66
const FLOWER_HEIGHT = 138
const FLOWER_DRAG_THRESHOLD = 2

function clampNumber(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value))
}

function getLayerBounds(rect: DOMRect | null) {
  if (rect) {
    return {
      left: rect.left,
      top: rect.top,
      width: rect.width,
      height: rect.height,
    }
  }
  return {
    left: 0,
    top: 0,
    width: window.innerWidth,
    height: window.innerHeight,
  }
}

export default function HomePage() {
  const [settings, setSettings] = useState(DEFAULT_SETTINGS)
  const [mouse, setMouse] = useState({ x: 0, y: 0 })
  const [popping, setPopping] = useState<Set<number>>(new Set())
  const [hidden, setHidden] = useState<Set<number>>(new Set())
  const [burstTick, setBurstTick] = useState(0)
  const [burstActive, setBurstActive] = useState(false)
  const [balloonActive, setBalloonActive] = useState(false)
  const [mowActive, setMowActive] = useState(false)
  const [waterActive, setWaterActive] = useState(false)
  const [stubbleActive, setStubbleActive] = useState(false)
  const [sessionTick, setSessionTick] = useState(0)
  const [sunflowerGameEnabled, setSunflowerGameEnabled] = useState(false)
  const [flowerParallax, setFlowerParallax] = useState({ x: 0, y: 0 })
  const [sunflowers, setSunflowers] = useState<SunflowerItem[]>([])
  const [flowerDrag, setFlowerDrag] = useState<FlowerDragState | null>(null)
  const [petals, setPetals] = useState<PetalParticle[]>([])
  const [grassBits, setGrassBits] = useState<GrassParticle[]>([])
  const [sunnyConfetti, setSunnyConfetti] = useState<SunnyConfettiParticle[]>([])
  const flowerPotRef = useRef<HTMLDivElement | null>(null)
  const sunflowerLayerRef = useRef<HTMLDivElement | null>(null)
  const flowerDragRuntimeRef = useRef<FlowerDragRuntime | null>(null)
  const sunflowerCompletionRef = useRef(false)
  const petalIdRef = useRef(0)
  const grassBitIdRef = useRef(0)
  const sunnyConfettiIdRef = useRef(0)
  const lastPetalAtRef = useRef(0)
  const lastGrassTrailAtRef = useRef(0)
  const prevStateRef = useRef<{ status: string; remainingMs: number; mode: string } | null>(
    null
  )
  const { state, progress, start, pause, reset, skip, seekToProgress } = useTimer({
    focusMin: settings.focusMin,
    breakMin: settings.breakMin,
    longBreakMin: settings.longBreakMin,
    longBreakInterval: settings.longBreakInterval,
    autoStartNextSession: settings.autoStartNextSession,
  })
  const isBreakMode = state.mode === "break" || state.mode === "longBreak"

  useEffect(() => {
    function refreshSettings() {
      setSettings(getSettings())
    }
    refreshSettings()
    window.addEventListener("app-settings-changed", refreshSettings)
    window.addEventListener("storage", refreshSettings)
    return () => {
      window.removeEventListener("app-settings-changed", refreshSettings)
      window.removeEventListener("storage", refreshSettings)
    }
  }, [])

  useEffect(() => {
    if (typeof document !== "undefined") {
      document.documentElement.style.setProperty(
        "--timer-progress",
        `${Math.max(0, Math.min(1, progress)).toFixed(3)}`
      )
      document.documentElement.style.setProperty(
        "--timer-running",
        state.status === "running" ? "1" : "0"
      )
      document.documentElement.style.setProperty("--grass-water", waterActive ? "1" : "0")
    }
  }, [progress, state.status, waterActive])

  useEffect(() => {
    function onWindowPointerMove(event: PointerEvent) {
      if (typeof document === "undefined") return
      const pct = Math.max(0, Math.min(1, event.clientX / Math.max(1, window.innerWidth)))
      const shift = (pct - 0.5) * 28
      document.documentElement.style.setProperty("--grass-cursor-shift", `${shift.toFixed(2)}px`)
    }

    window.addEventListener("pointermove", onWindowPointerMove, { passive: true })
    return () => {
      window.removeEventListener("pointermove", onWindowPointerMove)
    }
  }, [])

  useEffect(() => {
    const previous = prevStateRef.current
    const completedSession =
      !!previous &&
      previous.status === "running" &&
      previous.mode !== state.mode
    const completedWithAutoStart =
      completedSession && state.status === "running"
    const completedToIdleNearZero =
      completedSession && state.status === "idle" && previous.remainingMs <= 500
    if (completedSession) {
      setSessionTick((value) => value + 1)
    }
    if (completedWithAutoStart || completedToIdleNearZero) {
      setBurstTick((v) => v + 1)
      setBurstActive(true)
      setBalloonActive(true)
      setMowActive(true)
      setStubbleActive(true)
      window.setTimeout(() => setBurstActive(false), 1400)
      window.setTimeout(() => setBalloonActive(false), 4200)
      window.setTimeout(() => setMowActive(false), 9600)
      window.setTimeout(() => setWaterActive(true), 3000)
      window.setTimeout(() => setWaterActive(false), 16600)
      window.setTimeout(() => setStubbleActive(false), 12800)
    }
    prevStateRef.current = {
      status: state.status,
      remainingMs: state.remainingMs,
      mode: state.mode,
    }
  }, [state.status, state.remainingMs, state.mode])

  function seededRandom(seed: number) {
    return () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296
      return seed / 4294967296
    }
  }

  const buildSpacedPercents = useCallback((count: number, random: () => number, min = 2, max = 98) => {
    const values: number[] = []
    const span = max - min
    for (let i = 0; i < count; i++) {
      const base = min + ((i + 0.5) / count) * span
      const jitter = (random() - 0.5) * (span / count) * 0.8
      values.push(Math.min(max, Math.max(min, base + jitter)))
    }
    for (let i = values.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1))
      ;[values[i], values[j]] = [values[j], values[i]]
    }
    return values
  }, [])

  const createSunflowers = useCallback((): SunflowerItem[] => {
    const random = seededRandom(Math.floor(Date.now() / 1000) % 100000)
    const count = 11
    const lefts = buildSpacedPercents(count, random, 6, 94)
    return Array.from({ length: count }).map((_, i) => ({
      id: i,
      xPct: lefts[i],
      bottomPx: 24 + Math.floor(random() * 78),
      scale: 0.88 + random() * 0.34,
      tilt: (random() * 16 - 8),
      plucked: false,
      inPot: false,
      potSlot: null,
      dropX: 0,
      dropY: 0,
    }))
  }, [buildSpacedPercents])

  function emitPetals(centerX: number, centerY: number, count: number, stronger = false) {
    const random = seededRandom((Math.floor(centerX) * 31 + Math.floor(centerY) * 17 + Date.now()) % 100000)
    const created = Array.from({ length: count }).map(() => {
      const id = petalIdRef.current++
      return {
        id,
        x: centerX + (random() * 14 - 7),
        y: centerY + (random() * 12 - 6),
        dx: random() * (stronger ? 170 : 90) - (stronger ? 85 : 45),
        dy: -(36 + random() * (stronger ? 86 : 56)),
        rot: random() * 220 - 110,
        duration: 380 + random() * (stronger ? 520 : 300),
        scale: 0.7 + random() * 0.9,
        hue: 40 + Math.floor(random() * 34),
      } satisfies PetalParticle
    })
    setPetals((prev) => [...prev, ...created])
    const maxDuration = created.reduce((max, item) => Math.max(max, item.duration), 0)
    const idSet = new Set(created.map((item) => item.id))
    window.setTimeout(() => {
      setPetals((prev) => prev.filter((item) => !idSet.has(item.id)))
    }, Math.ceil(maxDuration + 120))
  }

  function emitGrassBits(centerX: number, centerY: number, count: number) {
    const random = seededRandom((Math.floor(centerX) * 23 + Math.floor(centerY) * 13 + Date.now()) % 100000)
    const created = Array.from({ length: count }).map(() => {
      const id = grassBitIdRef.current++
      return {
        id,
        x: centerX + (random() * 12 - 6),
        y: centerY + (random() * 10 - 5),
        dx: random() * 72 - 36,
        dy: -(16 + random() * 34),
        rot: random() * 160 - 80,
        duration: 280 + random() * 320,
        scale: 0.65 + random() * 0.8,
      } satisfies GrassParticle
    })
    setGrassBits((prev) => [...prev, ...created])
    const maxDuration = created.reduce((max, item) => Math.max(max, item.duration), 0)
    const idSet = new Set(created.map((item) => item.id))
    window.setTimeout(() => {
      setGrassBits((prev) => prev.filter((item) => !idSet.has(item.id)))
    }, Math.ceil(maxDuration + 120))
  }

  const emitSunnyConfetti = useCallback((centerX: number, centerY: number, count: number) => {
    let seed = (Math.floor(centerX) * 29 + Math.floor(centerY) * 11 + Date.now()) % 100000
    const random = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296
      return seed / 4294967296
    }
    const created = Array.from({ length: count }).map((_, i) => {
      const id = sunnyConfettiIdRef.current++
      return {
        id,
        x: centerX + (random() * 42 - 21),
        y: centerY + (random() * 12 - 6),
        dx: random() * 300 - 150,
        dy: -(90 + random() * 260),
        rot: random() * 420 - 210,
        duration: 760 + random() * 980,
        scale: 0.62 + random() * 1.15,
        hue: Math.floor((i / Math.max(1, count)) * 360),
        kind: i % 7 === 0 ? "sun" : i % 2 === 0 ? "ribbon" : "dot",
      } satisfies SunnyConfettiParticle
    })
    setSunnyConfetti((prev) => [...prev, ...created])
    const maxDuration = created.reduce((max, item) => Math.max(max, item.duration), 0)
    const idSet = new Set(created.map((item) => item.id))
    window.setTimeout(() => {
      setSunnyConfetti((prev) => prev.filter((item) => !idSet.has(item.id)))
    }, Math.ceil(maxDuration + 160))
  }, [])

  const floatingBubbles = useMemo(
    () => {
      const random = seededRandom(212)
      const leftPercents = buildSpacedPercents(72, random, 1, 99)
      return Array.from({ length: 72 }).map((_, i) => {
        const animationCycle = (i % 3) + 1
        return {
          w: 13 + Math.floor(random() * 16),
          l: `${leftPercents[i]}%`,
          b: `${Math.floor(random() * 32)}px`,
          a: `bubble-${animationCycle} ${10 + random() * 8}s`,
          d: `${(random() * 9).toFixed(2)}s`,
          depth: 1 + Math.floor(random() * 4),
        }
      })
    },
    [buildSpacedPercents]
  )

  const burstBubbles = useMemo(
    () => {
      const random = seededRandom(900 + burstTick)
      return Array.from({ length: 90 }).map((_, i) => ({
        w: 16 + Math.floor(random() * 24),
        l: `${2 + random() * 96}%`,
        b: `${Math.floor(random() * 38)}px`,
        d: `${(random() * 0.3).toFixed(2)}s`,
        a: `${1.1 + random() * 0.5}s`,
        x: `${(random() * 140 - 70).toFixed(1)}px`,
      }))
    },
    [burstTick]
  )

  const balloons = useMemo(() => {
    const random = seededRandom(1410 + burstTick)
    return Array.from({ length: 24 }).map((_, i) => ({
      left: `${2 + random() * 96}%`,
      size: 18 + Math.floor(random() * 20),
      delay: `${(random() * 1.1).toFixed(2)}s`,
      duration: `${3 + random() * 1.8}s`,
      drift: `${(random() * 50 - 25).toFixed(1)}px`,
      hue: Math.floor(random() * 360),
    }))
  }, [burstTick])

  const mowRows = useMemo(() => {
    const count = 32
    const impactStart = 0.58
    const sweepDuration = 6.3
    return Array.from({ length: count }).map((_, i) => ({
      left: `${(i / count) * 100}%`,
      delay: `${(impactStart + (i / (count - 1)) * sweepDuration).toFixed(2)}s`,
      idx: i,
      count,
    }))
  }, [])

  const waterRows = useMemo(() => {
    const count = 32
    const start = 1.4
    const sweepDuration = 6.0
    return Array.from({ length: count }).map((_, i) => ({
      left: `${(i / count) * 100}%`,
      delay: `${(start + (i / (count - 1)) * sweepDuration).toFixed(2)}s`,
      idx: i,
    }))
  }, [])

  const mowParticles = useMemo(() => {
    const random = seededRandom(1990 + burstTick)
    const count = 112
    return Array.from({ length: count }).map((_, i) => {
      const row = mowRows[i % mowRows.length]
      const baseX = (row.idx / (mowRows.length - 1)) * 100
      const rowDelay = Number.parseFloat(row.delay)
      const particleDelay = Math.max(0, rowDelay - 0.12 + random() * 0.12)
      return {
        x: `${Math.min(99, Math.max(1, baseX + (random() * 2.2 - 1.1)))}%`,
        d: `${particleDelay.toFixed(2)}s`,
        t: `${0.72 + random() * 0.46}s`,
        r: `${(random() * 130 - 65).toFixed(1)}deg`,
        y: `${44 + random() * 96}px`,
        s: `${0.85 + random() * 1.35}`,
        h: `${95 + Math.floor(random() * 80)}`,
        i,
      }
    })
  }, [burstTick, mowRows])

  const wateringDrops = useMemo(() => {
    const random = seededRandom(3001 + burstTick)
    const spread = buildSpacedPercents(220, random, 3, 97)
    return Array.from({ length: 220 }).map((_, i) => ({
      i,
      d: `${(random() * 8.2 + 0.22).toFixed(2)}s`,
      t: `${(1.3 + random() * 1.45).toFixed(2)}s`,
      sx: `${spread[i].toFixed(1)}%`,
      x: `${(random() * 120 - 60).toFixed(1)}px`,
      y: `${(520 + random() * 250).toFixed(1)}px`,
    }))
  }, [burstTick, buildSpacedPercents])

  const smallBubbles = useMemo(
    () => {
      const random = seededRandom(1337)
      const leftPercents = buildSpacedPercents(28, random, 2, 98)
      return Array.from({ length: 28 }).map((_, i) => ({
        w: 8 + Math.floor(random() * 7),
        l: `${leftPercents[i]}%`,
        b: `${-6 + Math.floor(random() * 9)}px`,
        d: `${(random() * 8).toFixed(2)}s`,
        a: `${26 + random() * 16}s`,
        depth: 1 + Math.floor(random() * 2),
      }))
    },
    [buildSpacedPercents]
  )

  function handlePointerMove(event: React.PointerEvent<HTMLDivElement>) {
    const bounds = event.currentTarget.getBoundingClientRect()
    const x = ((event.clientX - bounds.left) / bounds.width - 0.5) * 2
    const y = ((event.clientY - bounds.top) / bounds.height - 0.5) * 2
    setMouse({ x, y })
  }

  function popBubble(index: number) {
    setPopping((prev) => {
      if (prev.has(index) || hidden.has(index)) return prev
      const next = new Set(prev)
      next.add(index)
      return next
    })
    window.setTimeout(() => {
      setPopping((prev) => {
        if (!prev.has(index)) return prev
        const next = new Set(prev)
        next.delete(index)
        return next
      })
      setHidden((prev) => {
        const next = new Set(prev)
        next.add(index)
        return next
      })
    }, 220)
    window.setTimeout(() => {
      setHidden((prev) => {
        if (!prev.has(index)) return prev
        const next = new Set(prev)
        next.delete(index)
        return next
      })
    }, 3600)
  }

  function handleFlowerPointerDown(
    event: React.PointerEvent<HTMLButtonElement>,
    flowerId: number
  ) {
    if (!sunflowerGameEnabled || !isBreakMode) return
    if (event.pointerType === "mouse" && event.button !== 0) return
    const layerBounds = getLayerBounds(sunflowerLayerRef.current?.getBoundingClientRect() ?? null)
    const rect = event.currentTarget.getBoundingClientRect()
    const pointerOffsetX = event.clientX - rect.left
    const pointerOffsetY = event.clientY - rect.top
    const pointerId = event.pointerId
    const targetEl = event.currentTarget
    const dragState: FlowerDragState = {
      id: flowerId,
      pointerOffsetX,
      pointerOffsetY,
      startClientX: event.clientX,
      startClientY: event.clientY,
      startLeft: rect.left - layerBounds.left,
      startTop: rect.top - layerBounds.top,
    }
    flowerDragRuntimeRef.current = {
      ...dragState,
      moved: false,
      lastLeft: dragState.startLeft,
      lastTop: dragState.startTop,
    }
    setFlowerDrag({
      ...dragState,
    })
    try {
      targetEl.setPointerCapture(pointerId)
    } catch {}
    function onMove(event: PointerEvent) {
      const dragRuntime = flowerDragRuntimeRef.current
      if (!dragRuntime || dragRuntime.id !== dragState.id) return
      const dragDistance = Math.hypot(
        event.clientX - dragState.startClientX,
        event.clientY - dragState.startClientY
      )
      if (dragDistance < FLOWER_DRAG_THRESHOLD) return
      dragRuntime.moved = true
      const liveBounds = getLayerBounds(sunflowerLayerRef.current?.getBoundingClientRect() ?? null)
      const rawX = event.clientX - dragState.pointerOffsetX - liveBounds.left
      const rawY = event.clientY - dragState.pointerOffsetY - liveBounds.top
      const maxX = Math.max(0, liveBounds.width - FLOWER_WIDTH)
      const maxY = Math.max(0, liveBounds.height - FLOWER_HEIGHT)
      const nextX = Number.isFinite(rawX) ? clampNumber(rawX, 0, maxX) : dragState.startLeft
      const nextY = Number.isFinite(rawY) ? clampNumber(rawY, 0, maxY) : dragState.startTop
      dragRuntime.lastLeft = nextX
      dragRuntime.lastTop = nextY
      const now = Date.now()
      if (now - lastPetalAtRef.current > 120) {
        emitPetals(event.clientX, event.clientY, 2, false)
        lastPetalAtRef.current = now
      }
      if (now - lastGrassTrailAtRef.current > 80) {
        emitGrassBits(event.clientX, event.clientY + 18, 3)
        lastGrassTrailAtRef.current = now
      }
      setSunflowers((prev) =>
        prev.map((f) =>
          f.id === dragState.id
            ? {
                ...f,
                plucked: true,
                inPot: false,
                potSlot: null,
                dropX: nextX,
                dropY: nextY,
              }
            : f
        )
      )
    }

    function onUp(event: PointerEvent) {
      window.removeEventListener("pointermove", onMove, true)
      window.removeEventListener("pointerup", onUp, true)
      window.removeEventListener("pointercancel", onUp, true)
      try {
        targetEl.releasePointerCapture(pointerId)
      } catch {}

      const dragRuntime = flowerDragRuntimeRef.current
      flowerDragRuntimeRef.current = null
      if (!dragRuntime || !dragRuntime.moved) {
        setFlowerDrag(null)
        return
      }

      const finalX = dragRuntime.lastLeft
      const finalY = dragRuntime.lastTop
      const liveBounds = getLayerBounds(sunflowerLayerRef.current?.getBoundingClientRect() ?? null)
      const potRect = flowerPotRef.current?.getBoundingClientRect() ?? null
      const droppedInPot = potRect
        ? intersectsRects(
            {
              left: liveBounds.left + finalX,
              right: liveBounds.left + finalX + FLOWER_WIDTH,
              top: liveBounds.top + finalY,
              bottom: liveBounds.top + finalY + FLOWER_HEIGHT,
            },
            potRect
          )
        : false
      setSunflowers((prev) => {
        if (!droppedInPot || !potRect) {
          return prev.map((f) =>
            f.id === dragState.id
              ? {
                  ...f,
                  plucked: true,
                  inPot: false,
                  potSlot: null,
                  dropX: finalX,
                  dropY: finalY,
                }
              : f
          )
        }
        const taken = new Set(
          prev
            .filter((f) => f.id !== dragState.id && f.inPot && f.potSlot !== null)
            .map((f) => f.potSlot as number)
        )
        let slot = 0
        while (taken.has(slot) && slot < 24) slot += 1
        const cols = 4
        const col = slot % cols
        const row = Math.floor(slot / cols)
        const snapX = potRect.left - liveBounds.left + 22 + col * 26
        const snapY = potRect.top - liveBounds.top - 86 - row * 16
        return prev.map((f) =>
          f.id === dragState.id
            ? {
                ...f,
                plucked: true,
                inPot: true,
                potSlot: slot,
                dropX: snapX,
                dropY: snapY,
              }
            : f
        )
      })
      const effectX = Number.isFinite(event.clientX) ? event.clientX : finalX + FLOWER_WIDTH / 2
      const effectY = Number.isFinite(event.clientY) ? event.clientY : finalY + FLOWER_HEIGHT / 2
      emitPetals(effectX, effectY, droppedInPot ? 9 : 5, true)
      emitGrassBits(effectX, effectY + 14, droppedInPot ? 7 : 4)
      setFlowerDrag(null)
    }

    event.stopPropagation()
    event.preventDefault()
    window.addEventListener("pointermove", onMove, { capture: true })
    window.addEventListener("pointerup", onUp, { once: true, capture: true })
    window.addEventListener("pointercancel", onUp, { once: true, capture: true })
  }

  useEffect(() => {
    if (!isBreakMode) {
      flowerDragRuntimeRef.current = null
      sunflowerCompletionRef.current = false
      setFlowerDrag(null)
      setSunnyConfetti([])
      setSunflowerGameEnabled(false)
    }
  }, [isBreakMode])

  useEffect(() => {
    const active = isBreakMode && sunflowerGameEnabled
    if (!active) {
      flowerDragRuntimeRef.current = null
      sunflowerCompletionRef.current = false
      setFlowerDrag(null)
      setSunnyConfetti([])
      document.body.classList.remove("touch-grass-active")
      setFlowerParallax({ x: 0, y: 0 })
      return
    }

    document.body.classList.add("touch-grass-active")
    const scrollId = window.setTimeout(() => {
      const target = Math.max(0, document.body.scrollHeight - window.innerHeight * 0.78)
      window.scrollTo({ top: target, behavior: "auto" })
    }, 120)

    function onPointerMove(event: PointerEvent) {
      const nx = Math.max(-1, Math.min(1, (event.clientX / Math.max(1, window.innerWidth) - 0.5) * 2))
      const ny = Math.max(-1, Math.min(1, (event.clientY / Math.max(1, window.innerHeight) - 0.5) * 2))
      setFlowerParallax({ x: nx, y: ny })
    }

    window.addEventListener("pointermove", onPointerMove, { passive: true })
    return () => {
      window.clearTimeout(scrollId)
      window.removeEventListener("pointermove", onPointerMove)
      document.body.classList.remove("touch-grass-active")
    }
  }, [isBreakMode, sunflowerGameEnabled])

  useEffect(() => {
    if (!isBreakMode || !sunflowerGameEnabled) return
    setSunflowers((prev) => (prev.length ? prev : createSunflowers()))
  }, [isBreakMode, sunflowerGameEnabled, createSunflowers])

  useEffect(() => {
    if (!isBreakMode || !sunflowerGameEnabled) {
      sunflowerCompletionRef.current = false
      return
    }
    const total = sunflowers.length
    const inPotCount = sunflowers.reduce((count, flower) => count + (flower.inPot ? 1 : 0), 0)
    const complete = total > 0 && inPotCount === total
    if (complete && !sunflowerCompletionRef.current) {
      sunflowerCompletionRef.current = true
      const potRect = flowerPotRef.current?.getBoundingClientRect() ?? null
      const originX = potRect ? potRect.left + potRect.width * 0.5 : window.innerWidth * 0.86
      const originY = potRect ? potRect.top + 12 : window.innerHeight * 0.78
      emitSunnyConfetti(originX, originY, 48)
    } else if (!complete) {
      sunflowerCompletionRef.current = false
    }
  }, [isBreakMode, sunflowerGameEnabled, sunflowers, emitSunnyConfetti])

  function intersectsRects(
    a: { left: number; right: number; top: number; bottom: number },
    b: { left: number; right: number; top: number; bottom: number }
  ) {
    return !(a.right < b.left || a.left > b.right || a.bottom < b.top || a.top > b.bottom)
  }

  return (
    <>
      <PlayerShell>
      <div className="player-main-stack relative flex w-full min-w-0 flex-col gap-4" onPointerMove={handlePointerMove}>
        {state.status === "running" && (
          <>
            {smallBubbles.map((b, i) => (
              <div
                key={`small-${i}`}
                className="bubble-shell fixed z-0 pointer-events-none"
                style={{
                  left: b.l,
                  bottom: b.b,
                  transform: `translate(${mouse.x * b.depth}px, ${mouse.y * b.depth}px)`,
                }}
              >
                <div
                  className="water-drop opacity-45"
                  style={{
                    width: `${b.w}px`,
                    height: `${b.w}px`,
                    animation: `bubble-small ${b.a} ease-in-out infinite`,
                    animationDelay: b.d,
                  }}
                />
              </div>
            ))}
            {floatingBubbles.map((b, i) => {
              if (hidden.has(i)) return null
              return (
                <div
                  key={i}
                  className="bubble-shell absolute z-0 pointer-events-none"
                  style={{
                    left: b.l,
                    bottom: b.b,
                    transform: `translate(${mouse.x * b.depth}px, ${mouse.y * b.depth}px)`,
                  }}
                >
                  <button
                    type="button"
                    tabIndex={-1}
                    aria-hidden="true"
                    onClick={() => popBubble(i)}
                    className={`water-drop bubble-pop-target pointer-events-auto ${popping.has(i) ? "bubble-popping" : ""}`}
                    style={{
                      width: `${b.w}px`,
                      height: `${b.w}px`,
                      animation: `${b.a} ease-in infinite`,
                      animationDelay: b.d,
                    }}
                  />
                </div>
              )
            })}
          </>
        )}
        {burstActive && (
          <div key={`burst-${burstTick}`} className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
            {burstBubbles.map((b, i) => (
              <div
                key={`burst-bubble-${burstTick}-${i}`}
                className="water-drop bubble-burst"
                style={{
                  width: `${b.w}px`,
                  height: `${b.w}px`,
                  left: b.l,
                  bottom: b.b,
                  animationDelay: b.d,
                  animationDuration: b.a,
                  "--burst-x": b.x,
                } as React.CSSProperties}
              />
            ))}
          </div>
        )}
        {balloonActive && (
          <div key={`balloons-${burstTick}`} className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
            {balloons.map((b, i) => (
              <div
                key={`balloon-${burstTick}-${i}`}
                className="balloon-drop"
                style={
                  {
                    left: b.left,
                    width: `${b.size}px`,
                    height: `${Math.round(b.size * 1.25)}px`,
                    animationDelay: b.delay,
                    animationDuration: b.duration,
                    "--balloon-drift": b.drift,
                    "--balloon-hue": b.hue,
                  } as React.CSSProperties
                }
              >
                <span className="balloon-string" />
              </div>
            ))}
          </div>
        )}
        
        {/* Visualizer */}
        <Visualizer active={state.status === "running"} />

        {/* Timer */}
        <TimerDisplay
          remainingMs={state.remainingMs}
          mode={state.mode}
          status={state.status}
          completedSessions={state.completedFocusSessions}
        />

        {/* Seek bar */}
        <TrackProgress
          progress={progress}
          onSeek={(next) => seekToProgress(next)}
        />

        {/* Transport controls */}
        <TransportBar
          status={state.status}
          onStart={start}
          onPause={pause}
          onReset={reset}
          onSkip={skip}
        />
        {isBreakMode && (
          <div className="flex justify-center">
            <button
              type="button"
              onClick={() => {
                setSunflowerGameEnabled((prev) => {
                  const next = !prev
                  if (next) {
                    sunflowerCompletionRef.current = false
                    setSunnyConfetti([])
                    setSunflowers(createSunflowers())
                  }
                  return next
                })
              }}
              className="aqua-btn touch-grass-btn px-3 py-1.5 rounded-full text-[11px] font-semibold tracking-wide"
            >
              {sunflowerGameEnabled ? "UNTOUCH GRASS" : "TOUCH GRASS"}
            </button>
          </div>
        )}

        {/* Bottom panels */}
        <div className="player-bottom-grid mt-2 grid min-w-0 grid-cols-1 gap-4 md:grid-cols-2 md:items-stretch">
          <div className="min-w-0">
            <SessionLogPanel lockedInMain />
          </div>
          <div className="min-w-0">
            <WidgetDock lockedInMain sessionTick={sessionTick} />
          </div>
        </div>
      </div>
      </PlayerShell>
      {isBreakMode && sunflowerGameEnabled && <div className="touch-grass-scroll-spacer" aria-hidden="true" />}
      {isBreakMode && sunflowerGameEnabled && (
        <div
          ref={sunflowerLayerRef}
          className={`sunflower-game-layer fixed inset-0 h-screen pointer-events-none ${flowerDrag ? "z-[84]" : "z-[10]"}`}
        >
          <div
            ref={flowerPotRef}
            className="sunflower-pot"
            style={{
              transform: `translate3d(${(flowerParallax.x * 14).toFixed(2)}px, ${(flowerParallax.y * 9).toFixed(2)}px, 0)`,
            }}
            aria-hidden="true"
          >
            <span className="sunflower-pot-rim" />
            <span className="sunflower-pot-body" />
            <span className="sunflower-pot-soil" />
            <span className="sunflower-pot-inner-lip" />
          </div>
          {sunflowers.map((flower) => {
            const isDraggingFlower = flowerDrag?.id === flower.id
            const depth = 0.36 + (flower.id % 5) * 0.09
            const px = flowerParallax.x * (flower.plucked ? 6 * depth : 17 * depth)
            const py = flowerParallax.y * (flower.plucked ? 4 * depth : 11 * depth)
            const style: React.CSSProperties = flower.plucked
              ? {
                  left: `${flower.dropX}px`,
                  top: `${flower.dropY}px`,
                  transform: `translate3d(${px.toFixed(2)}px, ${py.toFixed(2)}px, 0) rotate(${flower.tilt}deg) scale(${flower.scale})`,
                }
              : {
                  left: `${flower.xPct}%`,
                  bottom: `${flower.bottomPx}px`,
                  transform: `translate3d(${px.toFixed(2)}px, ${py.toFixed(2)}px, 0) translateX(-50%) rotate(${flower.tilt}deg) scale(${flower.scale})`,
                }
            return (
              <button
                key={`sunflower-${flower.id}`}
                type="button"
                onPointerDown={(event) => handleFlowerPointerDown(event, flower.id)}
                onClick={(event) => {
                  event.preventDefault()
                  event.stopPropagation()
                }}
                className={`sunflower-pick pointer-events-auto ${flower.plucked ? "is-plucked" : ""} ${isDraggingFlower ? "is-dragging" : ""}`}
                style={style}
                aria-label="Pluck and move sunflower"
                title="Drag sunflower"
              >
                <span className="sunflower-stem" />
                <span className="sunflower-leaf sunflower-leaf-a" />
                <span className="sunflower-leaf sunflower-leaf-b" />
                <span className="sunflower-head">
                  <span className="sunflower-core" />
                </span>
              </button>
            )
          })}
          <div className="sunflower-petal-layer" aria-hidden="true">
            {petals.map((petal) => (
              <span
                key={`petal-${petal.id}`}
                className="sunflower-petal"
                style={
                  {
                    left: `${petal.x}px`,
                    top: `${petal.y}px`,
                    "--petal-dx": `${petal.dx}px`,
                    "--petal-dy": `${petal.dy}px`,
                    "--petal-rot": `${petal.rot}deg`,
                    "--petal-dur": `${petal.duration}ms`,
                    "--petal-scale": `${petal.scale}`,
                    "--petal-hue": `${petal.hue}`,
                  } as React.CSSProperties
                }
              />
            ))}
            {grassBits.map((bit) => (
              <span
                key={`grass-bit-${bit.id}`}
                className="sunflower-grass-bit"
                style={
                  {
                    left: `${bit.x}px`,
                    top: `${bit.y}px`,
                    "--gbit-dx": `${bit.dx}px`,
                    "--gbit-dy": `${bit.dy}px`,
                    "--gbit-rot": `${bit.rot}deg`,
                    "--gbit-dur": `${bit.duration}ms`,
                    "--gbit-scale": `${bit.scale}`,
                  } as React.CSSProperties
                }
              />
            ))}
            {sunnyConfetti.map((piece) => (
              <span
                key={`sunny-confetti-${piece.id}`}
                className="sunny-confetti"
                data-kind={piece.kind}
                style={
                  {
                    left: `${piece.x}px`,
                    top: `${piece.y}px`,
                    "--confetti-dx": `${piece.dx}px`,
                    "--confetti-dy": `${piece.dy}px`,
                    "--confetti-rot": `${piece.rot}deg`,
                    "--confetti-dur": `${piece.duration}ms`,
                    "--confetti-scale": `${piece.scale}`,
                    "--confetti-hue": `${piece.hue}`,
                  } as React.CSSProperties
                }
              />
            ))}
          </div>
        </div>
      )}
      {(mowActive || waterActive || stubbleActive) && (
        <div className="lawn-mow-layer fixed inset-x-0 bottom-0 z-50 pointer-events-none">
          {mowActive && (
            <>
              <div className="lawn-mower">
                <span className="mower-person" />
                <span className="mower-handle" />
                <span className="mower-body" />
                <span className="mower-wheel mower-wheel-a" />
                <span className="mower-wheel mower-wheel-b" />
              </div>
              <div className="lawn-clippings">
                {mowParticles.map((p) => (
                  <span
                    key={`clip-${burstTick}-${p.i}`}
                    className="grass-clipping"
                    style={
                      {
                        left: p.x,
                        animationDelay: p.d,
                        animationDuration: p.t,
                        "--clip-rot": p.r,
                        "--clip-rise": p.y,
                        "--clip-scale": p.s,
                        "--clip-hue": p.h,
                      } as React.CSSProperties
                    }
                  />
                ))}
              </div>
              <div
                className="lawn-cut-rows"
                style={{ "--row-count": mowRows[0]?.count ?? 1 } as React.CSSProperties}
              >
                {mowRows.map((row) => (
                  <span
                    key={`row-${burstTick}-${row.idx}`}
                    className="grass-cut-row"
                    style={{
                      left: row.left,
                      animationDelay: row.delay,
                    }}
                  />
                ))}
              </div>
            </>
          )}
          {stubbleActive && (
            <div
              className="lawn-stubble-rows"
              style={{ "--row-count": mowRows[0]?.count ?? 1 } as React.CSSProperties}
            >
              {mowRows.map((row) => (
                <span
                  key={`stubble-${burstTick}-${row.idx}`}
                  className="grass-stubble-row"
                  style={
                    {
                      left: row.left,
                      animationDelay: `${(Number.parseFloat(row.delay) + 0.18).toFixed(2)}s`,
                      "--stubble-h": `${16 + ((row.idx * 11) % 17)}px`,
                    } as React.CSSProperties
                  }
                />
              ))}
            </div>
          )}
          {waterActive && (
            <>
              <div className="lawn-rain-cloud">
                <span className="rain-cloud-core" />
                <span className="rain-cloud-puff rain-cloud-puff-a" />
                <span className="rain-cloud-puff rain-cloud-puff-b" />
                <span className="rain-cloud-puff rain-cloud-puff-c" />
                <div className="watering-stream">
                  {wateringDrops.map((drop) => (
                    <span
                      key={`water-drop-${burstTick}-${drop.i}`}
                      className="watering-drop"
                      style={
                        {
                          animationDelay: drop.d,
                          animationDuration: drop.t,
                          left: drop.sx,
                          "--water-drift-x": drop.x,
                          "--water-y": drop.y,
                        } as React.CSSProperties
                      }
                    />
                  ))}
                </div>
              </div>
              <div className="lawn-regrow-rows">
                {waterRows.map((row) => (
                  <span
                    key={`regrow-${burstTick}-${row.idx}`}
                    className="grass-regrow-row"
                    style={
                      {
                        left: row.left,
                        animationDelay: `${(Number.parseFloat(row.delay) + 0.16).toFixed(2)}s`,
                        "--regrow-h": `${172 + ((row.idx * 17) % 70)}px`,
                      } as React.CSSProperties
                    }
                  />
                ))}
              </div>
            </>
          )}
        </div>
      )}
    </>
  )
}
