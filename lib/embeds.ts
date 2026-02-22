export function spotifyUrlToEmbed(url: string): string | null {
  try {
    const u = new URL(url)
    if (!u.hostname.includes("spotify.com")) return null
    // e.g. https://open.spotify.com/track/xxx -> https://open.spotify.com/embed/track/xxx
    const path = u.pathname
    return `https://open.spotify.com/embed${path}?utm_source=generator&theme=0`
  } catch {
    return null
  }
}

export function appleMusicUrlToEmbed(url: string): string | null {
  try {
    const u = new URL(url)
    if (!u.hostname.includes("music.apple.com")) return null
    // e.g. https://music.apple.com/us/album/... -> https://embed.music.apple.com/us/album/...
    if (u.hostname.includes("embed.music.apple.com")) {
      return `${u.origin}${u.pathname}${u.search}`
    }
    return `https://embed.music.apple.com${u.pathname}${u.search}`
  } catch {
    return null
  }
}

export function youtubeUrlToEmbed(url: string): string | null {
  try {
    const u = new URL(url)
    let videoId: string | null = null
    if (u.hostname.includes("youtube.com")) {
      videoId = u.searchParams.get("v")
    } else if (u.hostname.includes("youtu.be")) {
      videoId = u.pathname.slice(1)
    }
    return videoId ? `https://www.youtube.com/embed/${videoId}` : null
  } catch {
    return null
  }
}
