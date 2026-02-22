"use client"

import { useEffect, useState } from "react"
import { PlayerShell } from "@/components/player/player-shell"
import { getSettings, saveSettings, type AppSettings, DEFAULT_SETTINGS } from "@/lib/settings"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import { Maximize2, Minimize2, RotateCcw } from "lucide-react"

export default function SettingsPage() {
  const [mounted, setMounted] = useState(false)
  const [form, setForm] = useState<AppSettings>(DEFAULT_SETTINGS)
  const [saved, setSaved] = useState(false)
  const [isFullscreen, setIsFullscreen] = useState(false)

  useEffect(() => {
    setMounted(true)
    setForm(getSettings())
  }, [])

  useEffect(() => {
    function onFullscreenChange() {
      setIsFullscreen(Boolean(document.fullscreenElement))
    }
    onFullscreenChange()
    document.addEventListener("fullscreenchange", onFullscreenChange)
    return () => {
      document.removeEventListener("fullscreenchange", onFullscreenChange)
    }
  }, [])

  if (!mounted) return null

  function handleSave() {
    saveSettings(form)
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  async function toggleFullscreen() {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen()
      } else {
        await document.exitFullscreen()
      }
    } catch {}
  }

  function resetLayoutState() {
    const ok = window.confirm("Reset all panel positions/sizes/pins to defaults?")
    if (!ok) return
    try {
      const explicitKeys = [
        "floating_music_panel",
        "floating_youtube_panel",
        "floating_youtube_panel_v2",
        "floating_fish_panel",
        "floating_sun_clock_layout",
        "modular_card_main_window_shell",
        "modular_card_main_session_log",
        "modular_card_main_widget_dock",
        "modular_pin_main_session_log",
        "modular_pin_main_widget_dock",
      ]
      for (const key of explicitKeys) {
        localStorage.removeItem(key)
      }
      for (let i = localStorage.length - 1; i >= 0; i--) {
        const key = localStorage.key(i)
        if (!key) continue
        if (key.startsWith("modular_card_auto_")) {
          localStorage.removeItem(key)
        }
      }
      for (let i = sessionStorage.length - 1; i >= 0; i--) {
        const key = sessionStorage.key(i)
        if (!key) continue
        if (key.startsWith("floating_media_reset_once_")) {
          sessionStorage.removeItem(key)
        }
      }
    } catch {}
    window.location.reload()
  }

  return (
    <PlayerShell>
      <div className="flex flex-col gap-4 sm:gap-5">
        <section className="aero-glass wet-hover-target relative rounded-xl p-5 overflow-hidden">
          <h2 className="relative z-10 text-[10px] font-bold text-foreground/80 uppercase tracking-wider mb-5">
            Timer Durations
          </h2>
          <div className="relative z-10 flex flex-col gap-5">
            <GlassSlider label="Focus" value={form.focusMin} onChange={(v) => setForm({ ...form, focusMin: v })} min={1} max={60} />
            <GlassSlider label="Break" value={form.breakMin} onChange={(v) => setForm({ ...form, breakMin: v })} min={1} max={30} />
            <GlassSlider label="Long Break" value={form.longBreakMin} onChange={(v) => setForm({ ...form, longBreakMin: v })} min={5} max={60} />
            <GlassSlider label="Long Break Every" value={form.longBreakInterval} onChange={(v) => setForm({ ...form, longBreakInterval: v })} min={2} max={8} suffix="cycles" />
            <GlassSlider label="Large Bubbles" value={form.largeBubbleCount} onChange={(v) => setForm({ ...form, largeBubbleCount: v })} min={0} max={15} suffix="bubbles" />
            <div className="flex items-center justify-between rounded-xl border border-border/60 bg-input/45 px-3 py-2.5">
              <div className="flex flex-col gap-0.5">
                <Label htmlFor="auto-start-next" className="text-xs font-semibold text-foreground">Auto-start next session</Label>
                <span className="text-[11px] text-foreground/75">Switches Focus/Break automatically without pressing Play.</span>
              </div>
              <Switch
                id="auto-start-next"
                checked={form.autoStartNextSession}
                onCheckedChange={(checked) => setForm({ ...form, autoStartNextSession: checked })}
                className="data-[state=unchecked]:bg-[oklch(0.86_0.06_215)] data-[state=unchecked]:border-[oklch(0.62_0.12_220)] data-[state=unchecked]:shadow-[0_0_0_1px_oklch(0.62_0.12_220/0.45),0_0_14px_oklch(0.68_0.16_220/0.35)] data-[state=checked]:shadow-[0_0_16px_oklch(0.62_0.18_180/0.42)]"
              />
            </div>
            <div className="flex items-center justify-between rounded-xl border border-border/60 bg-input/45 px-3 py-2.5">
              <div className="flex flex-col gap-0.5">
                <Label htmlFor="show-sun-clock" className="text-xs font-semibold text-foreground">Sun analog clock</Label>
                <span className="text-[11px] text-foreground/75">Show a draggable real-time sun clock widget.</span>
              </div>
              <Switch
                id="show-sun-clock"
                checked={form.showSunClock}
                onCheckedChange={(checked) => setForm({ ...form, showSunClock: checked })}
                className="data-[state=unchecked]:bg-[oklch(0.86_0.06_215)] data-[state=unchecked]:border-[oklch(0.62_0.12_220)] data-[state=unchecked]:shadow-[0_0_0_1px_oklch(0.62_0.12_220/0.45),0_0_14px_oklch(0.68_0.16_220/0.35)] data-[state=checked]:shadow-[0_0_16px_oklch(0.62_0.18_180/0.42)]"
              />
            </div>
          </div>
        </section>

        <section className="aero-glass wet-hover-target relative rounded-xl p-5 overflow-hidden group hover:shadow-[0_0_24px_oklch(0.58_0.16_200/0.3)] transition-all">
          <h2 className="relative z-10 text-[10px] font-bold text-foreground/80 uppercase tracking-wider mb-4">
            Media Widgets
          </h2>
          <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5 sm:col-span-2">
              <Label className="text-xs font-semibold text-foreground">Music Provider</Label>
              <select
                value={form.mediaProvider}
                onChange={(e) => setForm({ ...form, mediaProvider: e.target.value as "spotify" | "appleMusic" })}
                className="w-full text-xs bg-input/60 border border-border rounded-lg px-3 py-2 text-foreground"
              >
                <option value="spotify">Spotify</option>
                <option value="appleMusic">Apple Music</option>
              </select>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="spotify" className="text-xs font-semibold text-foreground">Spotify URL</Label>
              <Input id="spotify" placeholder="https://open.spotify.com/track/..." value={form.spotifyUrl} onChange={(e) => setForm({ ...form, spotifyUrl: e.target.value })} className="text-xs bg-input/50 border-border backdrop-blur-sm rounded-lg" />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="apple-music" className="text-xs font-semibold text-foreground">Apple Music URL</Label>
              <Input id="apple-music" placeholder="https://music.apple.com/..." value={form.appleMusicUrl} onChange={(e) => setForm({ ...form, appleMusicUrl: e.target.value })} className="text-xs bg-input/50 border-border backdrop-blur-sm rounded-lg" />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="youtube" className="text-xs font-semibold text-foreground">YouTube URL</Label>
              <Input id="youtube" placeholder="https://youtube.com/watch?v=..." value={form.youtubeUrl} onChange={(e) => setForm({ ...form, youtubeUrl: e.target.value })} className="text-xs bg-input/50 border-border backdrop-blur-sm rounded-lg" />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="fish-tank" className="text-xs font-semibold text-foreground">Fish Tank URL</Label>
              <Input id="fish-tank" placeholder="https://youtube.com/watch?v=..." value={form.fishTankUrl} onChange={(e) => setForm({ ...form, fishTankUrl: e.target.value })} className="text-xs bg-input/50 border-border backdrop-blur-sm rounded-lg" />
            </div>
          </div>
          <div className="glass-sparkle" />
        </section>

        <section className="aero-glass wet-hover-target relative rounded-xl p-5 overflow-hidden">
          <h2 className="relative z-10 text-[10px] font-bold text-foreground/80 uppercase tracking-wider mb-4">
            Workspace Controls
          </h2>
          <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={toggleFullscreen}
              className="aqua-btn wet-hover-target relative flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider"
            >
              {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
              <span>{isFullscreen ? "Exit Full Screen" : "Enter Full Screen"}</span>
            </button>
            <button
              type="button"
              onClick={resetLayoutState}
              className="wet-hover-target relative flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider border border-border/60 bg-input/55 text-foreground/85 hover:text-foreground hover:bg-glass-highlight/55"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Panel Layout</span>
            </button>
          </div>
        </section>

        <button onClick={handleSave} className="aqua-btn wet-hover-target relative w-full py-3 rounded-xl text-sm font-bold uppercase tracking-wider cursor-pointer transition-all active:scale-[0.98] hover:scale-[1.02]">
          <span className="relative z-10">{saved ? "Saved!" : "Save Settings"}</span>
        </button>
      </div>
    </PlayerShell>
  )
}

function GlassSlider({ label, value, onChange, min, max, suffix }: { label: string; value: number; onChange: (v: number) => void; min: number; max: number; suffix?: string }) {
  const pct = ((value - min) / (max - min)) * 100

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <Label className="text-xs font-semibold text-foreground">{label}</Label>
        <span className="lcd-display px-3 py-1 rounded-lg text-xs font-mono">
          {value}{suffix ? ` ${suffix}` : "m"}
        </span>
      </div>
      <div className="relative h-10 rounded-xl overflow-hidden group" style={{ background: "oklch(0.85 0.03 210 / 0.3)", backdropFilter: "blur(8px)", border: "1px solid oklch(0.75 0.04 210 / 0.4)" }}>
        <div className="absolute inset-0 transition-all duration-200" style={{ width: `${pct}%`, borderRadius: "999px", background: "linear-gradient(90deg, oklch(0.75 0.14 160) 0%, oklch(0.65 0.18 180) 25%, oklch(0.55 0.16 220) 50%, oklch(0.72 0.12 240) 75%, oklch(0.68 0.14 260) 100%)", boxShadow: "inset 0 1px 0 oklch(1 0 0 / 0.4), 0 0 12px oklch(0.58 0.16 200 / 0.4)" }}>
          <div className="absolute inset-0 opacity-40" style={{ background: "linear-gradient(90deg, transparent 0%, oklch(1 0 0 / 0.6) 50%, transparent 100%)", animation: "chrome-sweep 2s ease-in-out infinite" }} />
        </div>
        <input type="range" min={min} max={max} value={value} onChange={(e) => onChange(Number(e.target.value))} className="absolute inset-0 w-full h-full opacity-0 cursor-grab active:cursor-grabbing z-10" />
        <div className="slider-handle-glow absolute top-1/2 -translate-y-1/2 w-8 h-8 rounded-full pointer-events-none transition-all group-hover:scale-110" style={{ left: `calc(${pct}% - 16px)`, background: "radial-gradient(circle at 35% 35%, oklch(0.98 0.005 220) 0%, oklch(0.82 0.02 225) 40%, oklch(0.70 0.04 230) 70%, oklch(0.80 0.02 225) 100%)", border: "2px solid oklch(0.65 0.04 230 / 0.6)", boxShadow: "inset 2px 2px 4px oklch(1 0 0 / 0.7), inset -1px -1px 3px oklch(0.50 0.05 235 / 0.4), 0 3px 8px oklch(0.30 0.05 230 / 0.35)" }}>
          <span className="slider-knob-shine absolute inset-0 rounded-full opacity-30" style={{ background: "conic-gradient(from 0deg, transparent 0%, oklch(1 0 0 / 0.8) 5%, transparent 15%, oklch(1 0 0 / 0.6) 35%, transparent 45%)", animation: "spin-reflect 4s linear infinite" }} />
        </div>
      </div>
    </div>
  )
}
