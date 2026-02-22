"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { usePathname } from "next/navigation"
import { appleMusicUrlToEmbed, spotifyUrlToEmbed, youtubeUrlToEmbed } from "@/lib/embeds"
import { DEFAULT_SETTINGS, getSettings } from "@/lib/settings"
import { Music, Waves, Youtube } from "lucide-react"

type YoutubeLayout = {
  x: number
  y: number
  w: number
  h: number
}

const YOUTUBE_STORAGE_KEY = "floating_youtube_panel_v2"

const DEFAULT_SPOTIFY_EMBED =
  spotifyUrlToEmbed(DEFAULT_SETTINGS.spotifyUrl) ??
  "https://open.spotify.com/embed/track/4uLU6hMCjMI75M1A2tKUQC?utm_source=generator&theme=0"
const DEFAULT_APPLE_EMBED =
  appleMusicUrlToEmbed(DEFAULT_SETTINGS.appleMusicUrl) ??
  "https://embed.music.apple.com/us/album/blinding-lights/1488404201?i=1488404208"
const DEFAULT_YOUTUBE_EMBED =
  youtubeUrlToEmbed(DEFAULT_SETTINGS.youtubeUrl) ??
  "https://www.youtube.com/embed/jfKfPfyJRdk"
const DEFAULT_FISH_EMBED =
  youtubeUrlToEmbed(DEFAULT_SETTINGS.fishTankUrl) ??
  "https://www.youtube.com/embed/H6BOtgqmIKM"

function clamp(v: number, min: number, max: number) {
  return Math.min(max, Math.max(min, v))
}

function clampYoutube(layout: YoutubeLayout, viewportW: number, viewportH: number) {
  const minVisibleX = Math.min(130, Math.max(84, Math.round(layout.w * 0.28)))
  const minVisibleY = Math.min(110, Math.max(80, Math.round(layout.h * 0.28)))
  const minX = -layout.w + minVisibleX
  const maxX = viewportW - minVisibleX
  const minY = -layout.h + minVisibleY
  const maxY = viewportH - minVisibleY
  return {
    ...layout,
    x: clamp(layout.x, Math.min(minX, maxX), Math.max(minX, maxX)),
    y: clamp(layout.y, Math.min(minY, maxY), Math.max(minY, maxY)),
  }
}

function getRightRail(viewportW: number, viewportH: number) {
  const right = 18
  const top = 92
  const bottom = 14
  const gap = 14
  const width = clamp(Math.round(viewportW * 0.24), 298, 392)
  const available = Math.max(356, viewportH - top - bottom)
  let musicH = 292
  let fishH = 276
  if (musicH + gap + fishH > available) {
    const scaled = (available - gap) / (musicH + fishH)
    musicH = Math.max(186, Math.floor(musicH * scaled))
    fishH = Math.max(172, Math.floor(fishH * scaled))
  }
  return {
    right,
    top,
    width,
    gap,
    musicH,
    fishH,
  }
}

export function FloatingMediaPanels() {
  const pathname = usePathname()
  const [viewport, setViewport] = useState({ w: 1440, h: 900 })
  const [musicEmbed, setMusicEmbed] = useState<string | null>(null)
  const [musicLabel, setMusicLabel] = useState("Music")
  const [youtubeEmbed, setYoutubeEmbed] = useState<string | null>(null)
  const [fishEmbed, setFishEmbed] = useState<string | null>(null)
  const [youtubeParallax, setYoutubeParallax] = useState({ x: 0, y: 0 })
  const [musicParallax, setMusicParallax] = useState({ x: 0, y: 0 })
  const [fishParallax, setFishParallax] = useState({ x: 0, y: 0 })
  const [youtubeInteracting, setYoutubeInteracting] = useState(false)
  const [youtube, setYoutube] = useState<YoutubeLayout>({
    x: 14,
    y: 430,
    w: 460,
    h: 350,
  })
  const youtubeRef = useRef<YoutubeLayout>(youtube)

  useEffect(() => {
    youtubeRef.current = youtube
  }, [youtube])

  useEffect(() => {
    function syncViewport() {
      setViewport({ w: window.innerWidth, h: window.innerHeight })
    }
    syncViewport()
    window.addEventListener("resize", syncViewport)
    return () => {
      window.removeEventListener("resize", syncViewport)
    }
  }, [])

  useEffect(() => {
    function readSettings() {
      const settings = getSettings()
      const spotifyEmbed = spotifyUrlToEmbed(settings.spotifyUrl) ?? DEFAULT_SPOTIFY_EMBED
      const appleEmbed = appleMusicUrlToEmbed(settings.appleMusicUrl) ?? DEFAULT_APPLE_EMBED
      const youtubePlayer = youtubeUrlToEmbed(settings.youtubeUrl) ?? DEFAULT_YOUTUBE_EMBED
      const fishPlayer = youtubeUrlToEmbed(settings.fishTankUrl) ?? DEFAULT_FISH_EMBED

      if (settings.mediaProvider === "appleMusic") {
        setMusicEmbed(appleEmbed || spotifyEmbed || DEFAULT_APPLE_EMBED)
        setMusicLabel("Apple Music")
      } else {
        setMusicEmbed(spotifyEmbed || appleEmbed || DEFAULT_SPOTIFY_EMBED)
        setMusicLabel("Spotify")
      }
      setYoutubeEmbed(youtubePlayer || DEFAULT_YOUTUBE_EMBED)
      setFishEmbed(fishPlayer || DEFAULT_FISH_EMBED)
    }

    readSettings()
    window.addEventListener("app-settings-changed", readSettings)
    window.addEventListener("storage", readSettings)
    return () => {
      window.removeEventListener("app-settings-changed", readSettings)
      window.removeEventListener("storage", readSettings)
    }
  }, [pathname])

  useEffect(() => {
    try {
      const raw = localStorage.getItem(YOUTUBE_STORAGE_KEY)
      if (!raw) return
      const parsed = JSON.parse(raw) as Partial<YoutubeLayout>
      const hydrated: YoutubeLayout = {
        x: typeof parsed.x === "number" ? parsed.x : 14,
        y: typeof parsed.y === "number" ? parsed.y : 430,
        w: clamp(typeof parsed.w === "number" ? parsed.w : 460, 260, Math.max(260, window.innerWidth - 8)),
        h: clamp(typeof parsed.h === "number" ? parsed.h : 350, 180, Math.max(180, window.innerHeight - 8)),
      }
      setYoutube(clampYoutube(hydrated, window.innerWidth, window.innerHeight))
    } catch {}
  }, [])

  useEffect(() => {
    const id = window.setTimeout(() => {
      try {
        localStorage.setItem(YOUTUBE_STORAGE_KEY, JSON.stringify(youtube))
      } catch {}
    }, 180)
    return () => window.clearTimeout(id)
  }, [youtube])

  useEffect(() => {
    setYoutube((prev) => clampYoutube(prev, viewport.w, viewport.h))
  }, [viewport.w, viewport.h])

  function beginYoutubeDrag(event: React.PointerEvent<HTMLDivElement>) {
    if (event.pointerType === "mouse" && event.button !== 0) return
    const panel = event.currentTarget.closest("[data-floating-panel='youtube']") as HTMLElement | null
    if (!panel) return
    const panelEl = panel
    const start = youtubeRef.current
    const startX = event.clientX
    const startY = event.clientY
    panelEl.dataset.dragging = "true"
    setYoutubeInteracting(true)
    setYoutubeParallax({ x: 0, y: 0 })

    function onMove(e: PointerEvent) {
      if (e.cancelable) e.preventDefault()
      const dx = e.clientX - startX
      const dy = e.clientY - startY
      setYoutube((prev) => {
        const next = clampYoutube(
          {
            ...prev,
            x: start.x + dx,
            y: start.y + dy,
          },
          window.innerWidth,
          window.innerHeight
        )
        return next
      })
    }

    function onUp() {
      delete panelEl.dataset.dragging
      setYoutubeInteracting(false)
      window.removeEventListener("pointermove", onMove, true)
      window.removeEventListener("pointerup", onUp, true)
      window.removeEventListener("pointercancel", onUp, true)
    }

    event.preventDefault()
    window.addEventListener("pointermove", onMove, { capture: true })
    window.addEventListener("pointerup", onUp, { once: true, capture: true })
    window.addEventListener("pointercancel", onUp, { once: true, capture: true })
  }

  function beginYoutubeResize(event: React.PointerEvent<HTMLDivElement>) {
    if (event.pointerType === "mouse" && event.button !== 0) return
    const panel = event.currentTarget.closest("[data-floating-panel='youtube']") as HTMLElement | null
    if (!panel) return
    const panelEl = panel
    const start = youtubeRef.current
    const startX = event.clientX
    const startY = event.clientY
    panelEl.dataset.resizing = "true"
    setYoutubeInteracting(true)
    setYoutubeParallax({ x: 0, y: 0 })

    function onMove(e: PointerEvent) {
      if (e.cancelable) e.preventDefault()
      const dx = e.clientX - startX
      const dy = e.clientY - startY
      setYoutube((prev) => {
        const next: YoutubeLayout = {
          ...prev,
          w: clamp(start.w + dx, 260, window.innerWidth - 8),
          h: clamp(start.h + dy, 180, window.innerHeight - 8),
        }
        return clampYoutube(next, window.innerWidth, window.innerHeight)
      })
    }

    function onUp() {
      delete panelEl.dataset.resizing
      setYoutubeInteracting(false)
      window.removeEventListener("pointermove", onMove, true)
      window.removeEventListener("pointerup", onUp, true)
      window.removeEventListener("pointercancel", onUp, true)
    }

    event.preventDefault()
    window.addEventListener("pointermove", onMove, { capture: true })
    window.addEventListener("pointerup", onUp, { once: true, capture: true })
    window.addEventListener("pointercancel", onUp, { once: true, capture: true })
  }

  const rightRail = useMemo(() => getRightRail(viewport.w, viewport.h), [viewport.w, viewport.h])
  const ytTiltX = youtubeInteracting ? 0 : -youtubeParallax.y * 6.6
  const ytTiltY = youtubeInteracting ? 0 : youtubeParallax.x * 8.2
  const ytShiftX = youtubeInteracting ? 0 : youtubeParallax.x * 5
  const ytShiftY = youtubeInteracting ? 0 : youtubeParallax.y * 3

  function onPanelParallaxMove(
    event: React.PointerEvent<HTMLDivElement>,
    setter: (v: { x: number; y: number }) => void,
    disabled = false
  ) {
    if (disabled || event.pointerType === "touch") return
    const rect = event.currentTarget.getBoundingClientRect()
    const nx = ((event.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 2
    const ny = ((event.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 2
    setter({
      x: Math.max(-1, Math.min(1, nx)),
      y: Math.max(-1, Math.min(1, ny)),
    })
  }

  function onPanelParallaxLeave(setter: (v: { x: number; y: number }) => void) {
    setter({ x: 0, y: 0 })
  }

  return (
    <>
      {(musicEmbed || fishEmbed) && (
        <div
          className="floating-media-right-rail"
          style={{
            right: `${rightRail.right}px`,
            top: `${rightRail.top}px`,
            width: `${rightRail.width}px`,
            gap: `${rightRail.gap}px`,
          }}
        >
          {musicEmbed && (
            <div
              data-floating-panel="music"
              data-right-rail-fixed="true"
              className="floating-media-panel floating-media-panel-static floating-media-panel-music media-theme-mp3 aero-glass rounded-2xl"
              style={{
                height: `${rightRail.musicH}px`,
              }}
              onPointerMove={(event) => onPanelParallaxMove(event, setMusicParallax)}
              onPointerLeave={() => onPanelParallaxLeave(setMusicParallax)}
              onPointerDown={(event) => {
                event.stopPropagation()
              }}
            >
              <div
                className="floating-media-depth"
                style={{
                  transform: `perspective(980px) translate3d(${(musicParallax.x * 4.4).toFixed(2)}px, ${(musicParallax.y * 2.8).toFixed(2)}px, 10px) rotateX(${(-musicParallax.y * 5.8).toFixed(2)}deg) rotateY(${(musicParallax.x * 7.6).toFixed(2)}deg)`,
                  transition: "transform 180ms ease-out",
                }}
              >
                <div className="floating-media-handle floating-media-handle-fixed">
                  <Music className="w-3.5 h-3.5 text-primary" />
                  <span className="floating-media-title">{musicLabel}</span>
                </div>
                <div className="floating-media-body overflow-hidden rounded-xl">
                  <iframe
                    src={musicEmbed}
                    width="100%"
                    height="100%"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                    allowFullScreen
                    loading="lazy"
                    className="block h-full w-full border-0"
                    title={`${musicLabel} player`}
                  />
                </div>
              </div>
            </div>
          )}

          {fishEmbed && (
            <div
              data-floating-panel="fish"
              data-right-rail-fixed="true"
              className="floating-media-panel floating-media-panel-static floating-media-panel-fish media-theme-fish aero-glass rounded-2xl"
              style={{
                height: `${rightRail.fishH}px`,
              }}
              onPointerMove={(event) => onPanelParallaxMove(event, setFishParallax)}
              onPointerLeave={() => onPanelParallaxLeave(setFishParallax)}
              onPointerDown={(event) => {
                event.stopPropagation()
              }}
            >
              <div
                className="floating-media-depth"
                style={{
                  transform: `perspective(980px) translate3d(${(fishParallax.x * 4.2).toFixed(2)}px, ${(fishParallax.y * 2.7).toFixed(2)}px, 10px) rotateX(${(-fishParallax.y * 5.6).toFixed(2)}deg) rotateY(${(fishParallax.x * 7.2).toFixed(2)}deg)`,
                  transition: "transform 180ms ease-out",
                }}
              >
                <div className="floating-media-handle floating-media-handle-fixed">
                  <Waves className="w-3.5 h-3.5 text-accent" />
                  <span className="floating-media-title">Fish Tank</span>
                </div>
                <div className="floating-media-body overflow-hidden rounded-xl">
                  <iframe
                    src={fishEmbed}
                    width="100%"
                    height="100%"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                    allowFullScreen
                    loading="lazy"
                    className="block h-full w-full border-0"
                    title="Fish tank player"
                  />
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {youtubeEmbed && (
        <div
          data-floating-panel="youtube"
          className="floating-media-panel floating-media-panel-youtube media-theme-retro aero-glass rounded-2xl"
          onPointerMove={(event) => onPanelParallaxMove(event, setYoutubeParallax, youtubeInteracting)}
          onPointerLeave={() => onPanelParallaxLeave(setYoutubeParallax)}
          style={{
            left: `${youtube.x}px`,
            top: `${youtube.y}px`,
            width: `${youtube.w}px`,
            height: `${youtube.h}px`,
            transform: `perspective(980px) translate3d(${ytShiftX.toFixed(2)}px, ${ytShiftY.toFixed(2)}px, 10px) rotateX(${ytTiltX.toFixed(2)}deg) rotateY(${ytTiltY.toFixed(2)}deg)`,
            transition: youtubeInteracting ? "none" : "transform 180ms ease-out",
          }}
        >
          <div className="floating-media-handle" onPointerDown={beginYoutubeDrag}>
            <Youtube className="w-3.5 h-3.5 text-destructive" />
            <span className="floating-media-title">YouTube</span>
          </div>
          <div className="floating-media-body overflow-hidden rounded-xl">
            <iframe
              src={youtubeEmbed}
              width="100%"
              height="100%"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
              allowFullScreen
              loading="lazy"
              className="block h-full w-full border-0"
              title="YouTube player"
            />
          </div>
          <div className="floating-resize-handle" onPointerDown={beginYoutubeResize} />
        </div>
      )}

    </>
  )
}
