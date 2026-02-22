"use client"

import { useEffect } from "react"
import { usePathname } from "next/navigation"

type DragState = {
  mode: "drag" | "resize"
  card: HTMLElement
  id: string
  startX: number
  startY: number
  startTx: number
  startTy: number
  startW: number
  startH: number
}

function parseTranslate(style: string) {
  const match = /translate\((-?\d+\.?\d*)px,\s*(-?\d+\.?\d*)px\)/.exec(style)
  if (!match) return { x: 0, y: 0 }
  return { x: Number(match[1]) || 0, y: Number(match[2]) || 0 }
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value))
}

function intersects(a: DOMRect, b: DOMRect) {
  return !(
    a.right < b.left ||
    a.left > b.right ||
    a.bottom < b.top ||
    a.top > b.bottom
  )
}

function isInsideExpandedRect(x: number, y: number, rect: DOMRect, padding: number) {
  return (
    x >= rect.left - padding &&
    x <= rect.right + padding &&
    y >= rect.top - padding &&
    y <= rect.bottom + padding
  )
}

function visibleAreaRatio(rect: DOMRect) {
  const vw = window.innerWidth
  const vh = window.innerHeight
  const visibleW = Math.max(0, Math.min(rect.right, vw) - Math.max(rect.left, 0))
  const visibleH = Math.max(0, Math.min(rect.bottom, vh) - Math.max(rect.top, 0))
  const visibleArea = visibleW * visibleH
  const totalArea = Math.max(1, rect.width * rect.height)
  return visibleArea / totalArea
}

function hasUsableRect(rect: DOMRect) {
  return rect.width >= 120 && rect.height >= 72
}

function isMainShell(id: string) {
  return id === "main_window_shell"
}

export function ModularCards() {
  const pathname = usePathname()

  useEffect(() => {
    if (pathname !== "/") return

    let drag: DragState | null = null
    const autoPath = pathname.replace(/[^\w-]/g, "_")

    function isViewportFixedCard(card: HTMLElement) {
      return card.dataset.modularViewportFixed === "true"
    }

    function getPlaceholder(card: HTMLElement) {
      const id = card.dataset.modularId
      if (!id) return null
      const prev = card.previousElementSibling as HTMLElement | null
      if (prev?.dataset.modularPlaceholderFor === id) return prev
      return null
    }

    function ensurePlaceholder(card: HTMLElement, rect?: DOMRect) {
      const id = card.dataset.modularId
      if (!id || !card.parentElement) return null
      let placeholder = getPlaceholder(card)
      if (!placeholder) {
        placeholder = document.createElement("div")
        placeholder.dataset.modularPlaceholderFor = id
        placeholder.className = "modular-flow-placeholder"
        card.parentElement.insertBefore(placeholder, card)
      }
      if (rect) {
        placeholder.style.height = `${Math.round(rect.height)}px`
      }
      return placeholder
    }

    function syncPlaceholder(card: HTMLElement) {
      if (!isViewportFixedCard(card)) return
      const rect = card.getBoundingClientRect()
      const placeholder = ensurePlaceholder(card, rect)
      if (!placeholder) return
      placeholder.style.height = `${Math.round(rect.height)}px`
    }

    function applyViewportFixed(card: HTMLElement) {
      if (!isViewportFixedCard(card)) return
      const rect = card.getBoundingClientRect()
      if (card.dataset.modularFixedHydrated === "true") {
        if (!hasUsableRect(rect)) {
          delete card.dataset.modularFixedHydrated
          card.style.removeProperty("position")
          card.style.removeProperty("left")
          card.style.removeProperty("top")
          card.style.removeProperty("width")
          card.style.removeProperty("height")
          card.style.removeProperty("margin")
          if (card.isConnected) {
            window.requestAnimationFrame(() => {
              if (card.isConnected) applyViewportFixed(card)
            })
          }
          return
        }
        syncPlaceholder(card)
        return
      }
      if (!hasUsableRect(rect)) {
        if (card.isConnected) {
          window.requestAnimationFrame(() => {
            if (card.isConnected) applyViewportFixed(card)
          })
        }
        return
      }
      ensurePlaceholder(card, rect)
      card.style.position = "fixed"
      card.style.left = `${Math.round(rect.left)}px`
      card.style.top = `${Math.round(rect.top)}px`
      card.style.width = `${Math.round(rect.width)}px`
      if (!card.style.height) {
        card.style.height = `${Math.round(rect.height)}px`
      }
      card.style.margin = "0"
      card.dataset.modularFixedHydrated = "true"
    }

    function clampCardTranslate(card: HTMLElement, x: number, y: number) {
      const current = parseTranslate(card.style.transform || "")
      const rect = card.getBoundingClientRect()
      const baseLeft = rect.left - current.x
      const baseTop = rect.top - current.y
      const snapHome = card.dataset.modularSnapHome === "true"

      if (snapHome) {
        const minVisibleX = Math.min(120, Math.max(76, Math.round(rect.width * 0.22)))
        const minX = -baseLeft - rect.width + minVisibleX
        const maxX = window.innerWidth - minVisibleX - baseLeft
        const minY = 8 - baseTop
        const maxY = window.innerHeight - 56 - baseTop
        return {
          x: clamp(x, Math.min(minX, maxX), Math.max(minX, maxX)),
          y: clamp(y, Math.min(minY, maxY), Math.max(minY, maxY)),
        }
      }

      let minVisibleX = Math.min(120, Math.max(64, Math.round(rect.width * 0.25)))
      let minVisibleY = Math.min(90, Math.max(48, Math.round(rect.height * 0.2)))
      if (isMainShell(card.dataset.modularId || "")) {
        minVisibleX = Math.min(Math.max(96, rect.width - 56), Math.max(220, Math.round(rect.width * 0.55)))
        minVisibleY = Math.min(Math.max(96, rect.height - 64), Math.max(240, Math.round(rect.height * 0.66)))
      }
      const minX = -baseLeft - rect.width + minVisibleX
      const maxX = window.innerWidth - minVisibleX - baseLeft
      const minY = -baseTop - rect.height + minVisibleY
      const maxY = window.innerHeight - minVisibleY - baseTop
      return {
        x: clamp(x, Math.min(minX, maxX), Math.max(minX, maxX)),
        y: clamp(y, Math.min(minY, maxY), Math.max(minY, maxY)),
      }
    }

    function resetCardToVisibleHome(card: HTMLElement, id: string) {
      const isViewportFixed = isViewportFixedCard(card)
      if (isViewportFixed) {
        const placeholder = getPlaceholder(card)
        const rect = card.getBoundingClientRect()
        if (placeholder) {
          const p = placeholder.getBoundingClientRect()
          const safeLeft = clamp(Math.round(p.left), 8, Math.max(8, window.innerWidth - Math.round(rect.width) - 8))
          const safeTop = clamp(Math.round(p.top), 8, Math.max(8, window.innerHeight - Math.round(rect.height) - 8))
          card.style.left = `${safeLeft}px`
          card.style.top = `${safeTop}px`
        }
      }
      card.style.transform = "translate(0px, 0px)"
      if (card.dataset.modularResetSizeOnSnap === "true" && !isViewportFixed) {
        card.style.removeProperty("width")
        card.style.removeProperty("height")
      }
      try {
        localStorage.setItem(`modular_card_${id}`, JSON.stringify({ x: 0, y: 0 }))
      } catch {}
    }

    function onPointerDown(event: PointerEvent) {
      const target = event.target as HTMLElement | null
      const resizeHandle = target?.closest("[data-modular-resize-handle]") as HTMLElement | null
      const dragHandle = target?.closest("[data-modular-drag-handle]") as HTMLElement | null
      if (!resizeHandle && !dragHandle) return
      if (event.pointerType === "mouse" && event.button !== 0) return
      const handle = (resizeHandle ?? dragHandle) as HTMLElement
      const card = handle.closest(".modular-card") as HTMLElement | null
      if (!card) return
      if (card.dataset.modularPinned === "true") return
      const id = card.dataset.modularId
      if (!id) return
      applyViewportFixed(card)

      const { x, y } = parseTranslate(card.style.transform || "")
      const rect = card.getBoundingClientRect()
      drag = {
        mode: resizeHandle ? "resize" : "drag",
        card,
        id,
        startX: event.clientX,
        startY: event.clientY,
        startTx: x,
        startTy: y,
        startW: rect.width,
        startH: rect.height,
      }
      card.dataset.modularDragging = "true"
      card.style.willChange = resizeHandle ? "width, height" : "transform"
      card.style.zIndex = "80"
      event.preventDefault()
    }

    function finishDrag(event: PointerEvent) {
      if (!drag) return
      let { x, y } = parseTranslate(drag.card.style.transform || "")
      const shouldSnapHome =
        drag.mode === "drag" && drag.card.dataset.modularSnapHome === "true"
      let keepSize = true

      if (shouldSnapHome) {
        const dropzone =
          (document.querySelector("[data-main-dropzone]") as HTMLElement | null) ??
          (document.querySelector("[data-modular-dropzone]") as HTMLElement | null)
        const cardRect = drag.card.getBoundingClientRect()
        const closeToOrigin = Math.hypot(x, y) < 260
        const insideDropzone = dropzone
          ? (() => {
              const zoneRect = dropzone.getBoundingClientRect()
              const centerX = cardRect.left + cardRect.width / 2
              const centerY = cardRect.top + cardRect.height / 2
              return (
                intersects(cardRect, zoneRect) ||
                isInsideExpandedRect(event.clientX, event.clientY, zoneRect, 96) ||
                isInsideExpandedRect(centerX, centerY, zoneRect, 120)
              )
            })()
          : false

        if (closeToOrigin || insideDropzone) {
          x = 0
          y = 0
          drag.card.style.transform = "translate(0px, 0px)"
          if (
            drag.card.dataset.modularResetSizeOnSnap === "true" &&
            drag.card.dataset.modularViewportFixed !== "true"
          ) {
            drag.card.style.removeProperty("width")
            drag.card.style.removeProperty("height")
            keepSize = false
          }
        }
      }

      const rect = drag.card.getBoundingClientRect()
      syncPlaceholder(drag.card)
      drag.card.style.willChange = "auto"
      drag.card.style.zIndex = "12"
      delete drag.card.dataset.modularDragging
      try {
        const payload: { x: number; y: number; w?: number; h?: number } = { x, y }
        if (keepSize) {
          payload.w = Math.round(rect.width)
          payload.h = Math.round(rect.height)
        }
        localStorage.setItem(`modular_card_${drag.id}`, JSON.stringify(payload))
      } catch {}
      drag = null
    }

    function onPointerMove(event: PointerEvent) {
      if (!drag) return
      if (event.pointerType === "mouse" && (event.buttons & 1) !== 1) {
        finishDrag(event)
        return
      }
      const dx = event.clientX - drag.startX
      const dy = event.clientY - drag.startY
      if (drag.mode === "resize") {
        const minW = Number(drag.card.dataset.modularMinW || 260)
        const minH = Number(drag.card.dataset.modularMinH || 110)
        const maxW = window.innerWidth - 10
        const maxH = window.innerHeight - 10
        const nw = clamp(drag.startW + dx, minW, Math.max(minW, maxW))
        const nh = clamp(drag.startH + dy, minH, Math.max(minH, maxH))
        drag.card.style.width = `${nw}px`
        drag.card.style.height = `${nh}px`
        if (isViewportFixedCard(drag.card)) {
          const placeholder = getPlaceholder(drag.card)
          if (placeholder) {
            placeholder.style.height = `${Math.round(nh)}px`
          }
        }
      } else {
        const nx = drag.startTx + dx
        const ny = drag.startTy + dy
        drag.card.style.transform = `translate(${nx}px, ${ny}px)`
      }
    }

    function onPointerUp(event: PointerEvent) {
      finishDrag(event)
    }

    function hydrateCard(card: HTMLElement, i: number) {
      if (!card.dataset.modularId) {
        card.dataset.modularId = `auto_${autoPath}_${i}`
      }
      const id = card.dataset.modularId
      if (!id) return
      if (!card.querySelector("[data-modular-resize-handle]")) {
        const handle = document.createElement("div")
        handle.dataset.modularResizeHandle = "true"
        handle.className = "modular-resize-handle"
        card.append(handle)
      }
      if (!card.querySelector("[data-modular-drag-handle]")) {
        const dragZone = document.createElement("div")
        dragZone.dataset.modularDragHandle = "true"
        dragZone.className = "modular-auto-drag"
        card.prepend(dragZone)
      }
      applyViewportFixed(card)
      if (card.dataset.modularHydrated === "true") {
        syncPlaceholder(card)
        return
      }
      try {
        const raw = localStorage.getItem(`modular_card_${id}`)
        if (raw) {
          const v = JSON.parse(raw) as { x?: number; y?: number; w?: number; h?: number }
          const x = typeof v.x === "number" && Number.isFinite(v.x) ? v.x : 0
          const y = typeof v.y === "number" && Number.isFinite(v.y) ? v.y : 0
          const next = clampCardTranslate(card, x, y)
          card.style.transform = `translate(${next.x}px, ${next.y}px)`
          const minW = Number(card.dataset.modularMinW || 260)
          const minH = Number(card.dataset.modularMinH || 110)
          const maxW = Math.max(minW, window.innerWidth - 10)
          const maxH = Math.max(minH, window.innerHeight - 10)
          if (typeof v.w === "number" && Number.isFinite(v.w)) {
            card.style.width = `${clamp(v.w, minW, maxW)}px`
          }
          if (typeof v.h === "number" && Number.isFinite(v.h)) {
            card.style.height = `${clamp(v.h, minH, maxH)}px`
          }
        }
      } catch {}
      if (id === "main_window_shell") {
        const rect = card.getBoundingClientRect()
        const visibility = visibleAreaRatio(rect)
        const handleHidden = rect.top < 8 || rect.top > window.innerHeight - 84
        const outOfViewport =
          rect.right < -80 ||
          rect.left > window.innerWidth + 80 ||
          rect.bottom < -80 ||
          rect.top > window.innerHeight + 80
        if (outOfViewport || visibility < 0.46 || handleHidden) {
          resetCardToVisibleHome(card, id)
        }
      }
      if (card.dataset.modularSnapHome === "true") {
        const rect = card.getBoundingClientRect()
        const visibility = visibleAreaRatio(rect)
        const handleHidden = rect.top < 8 || rect.top > window.innerHeight - 84
        const strictVisibility =
          id === "main_session_log" || id === "main_widget_dock"
            ? 0.32
            : id === "main_window_shell"
              ? 0.46
              : 0.12
        const outOfViewport =
          rect.right < -80 ||
          rect.left > window.innerWidth + 80 ||
          rect.bottom < -80 ||
          rect.top > window.innerHeight + 80
        if (outOfViewport || visibility < strictVisibility || handleHidden) {
          resetCardToVisibleHome(card, id)
        }
      }
      syncPlaceholder(card)
      card.dataset.modularHydrated = "true"
    }

    function ensureModularCards() {
      document.querySelectorAll<HTMLElement>(".modular-card").forEach((card, i) => {
        hydrateCard(card, i)
      })
    }

    ensureModularCards()
    const t1 = window.setTimeout(ensureModularCards, 60)
    const t2 = window.setTimeout(ensureModularCards, 260)
    document.addEventListener("pointerdown", onPointerDown, true)
    document.addEventListener("pointermove", onPointerMove, true)
    document.addEventListener("pointerup", onPointerUp, true)
    document.addEventListener("pointercancel", onPointerUp, true)
    window.addEventListener("app-settings-changed", ensureModularCards)
    window.addEventListener("resize", ensureModularCards)

    return () => {
      document.removeEventListener("pointerdown", onPointerDown, true)
      document.removeEventListener("pointermove", onPointerMove, true)
      document.removeEventListener("pointerup", onPointerUp, true)
      document.removeEventListener("pointercancel", onPointerUp, true)
      window.removeEventListener("app-settings-changed", ensureModularCards)
      window.removeEventListener("resize", ensureModularCards)
      window.clearTimeout(t1)
      window.clearTimeout(t2)
    }
  }, [pathname])

  return null
}
