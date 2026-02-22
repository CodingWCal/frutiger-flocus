import type { Metadata, Viewport } from "next"
import { Geist, Geist_Mono } from "next/font/google"
import { Analytics } from "@vercel/analytics/next"
import { AmbientOverlays } from "@/components/ambient/ambient-overlays"
import "./globals.css"

const _geist = Geist({ subsets: ["latin"] })
const _geistMono = Geist_Mono({ subsets: ["latin"] })

export const metadata: Metadata = {
  title: "🫧 FRUTIGER FLOCUS",
  description:
    "A glossy, Frutiger Flocus-styled Pomodoro timer and session tracker.",
}

export const viewport: Viewport = {
  themeColor: "#5ba3d9",
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en">
      <body className="font-sans antialiased min-h-screen relative overflow-x-hidden">
        {/* Sky gradient background */}
        <div
          className="fixed inset-0 -z-20"
          style={{
            background:
              "linear-gradient(180deg, oklch(0.72 0.10 230) 0%, oklch(0.85 0.06 210) 40%, oklch(0.92 0.04 200) 70%, oklch(0.95 0.02 180) 100%)",
          }}
        />
        {/* Nature bokeh background image */}
        <div
          className="fixed inset-0 -z-10 opacity-30"
          style={{
            backgroundImage: "url('/images/aero-bg.jpg')",
            backgroundSize: "cover",
            backgroundPosition: "center",
          }}
        />
        <div className="grass-field grass-field-a fixed inset-x-0 bottom-0" />
        <div className="grass-field grass-field-b fixed inset-x-0 bottom-0" />
        <div className="grass-field grass-field-c fixed inset-x-0 bottom-0" />
        {children}
        <Analytics />

        <AmbientOverlays />
      </body>
    </html>
  )
}
