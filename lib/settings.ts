export interface AppSettings {
  focusMin: number
  breakMin: number
  longBreakMin: number
  longBreakInterval: number
  autoStartNextSession: boolean
  showSunClock: boolean
  largeBubbleCount: number
  mediaProvider: "spotify" | "appleMusic"
  spotifyUrl: string
  appleMusicUrl: string
  youtubeUrl: string
  fishTankUrl: string
}

const SETTINGS_KEY = "pomodoro_settings"

export const DEFAULT_SETTINGS: AppSettings = {
  focusMin: 25,
  breakMin: 5,
  longBreakMin: 15,
  longBreakInterval: 4,
  autoStartNextSession: false,
  showSunClock: true,
  largeBubbleCount: 15,
  mediaProvider: "spotify",
  spotifyUrl: "https://open.spotify.com/track/4uLU6hMCjMI75M1A2tKUQC",
  appleMusicUrl: "https://music.apple.com/us/album/blinding-lights/1488404201?i=1488404208",
  youtubeUrl: "https://www.youtube.com/watch?v=jfKfPfyJRdk",
  fishTankUrl: "https://www.youtube.com/watch?v=H6BOtgqmIKM",
}

export function getSettings(): AppSettings {
  if (typeof window === "undefined") return DEFAULT_SETTINGS
  try {
    const raw = localStorage.getItem(SETTINGS_KEY)
    return raw ? { ...DEFAULT_SETTINGS, ...JSON.parse(raw) } : DEFAULT_SETTINGS
  } catch {
    return DEFAULT_SETTINGS
  }
}

export function saveSettings(s: AppSettings): void {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(s))
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("app-settings-changed"))
  }
}
