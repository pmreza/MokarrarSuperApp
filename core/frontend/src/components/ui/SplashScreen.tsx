import React, { useEffect, useState } from "react"
import { MokarrarLogo } from "./MokarrarLogo"

export const SplashScreen: React.FC = () => {
  const [visible, setVisible] = useState(() => {
    if (typeof window === "undefined") return false
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return false
    return !sessionStorage.getItem("mokarrar_splash_shown")
  })
  const [fading, setFading] = useState(false)

  useEffect(() => {
    if (!visible) return
    sessionStorage.setItem("mokarrar_splash_shown", "1")
    const fadeTimer = setTimeout(() => setFading(true), 1250)
    const hideTimer = setTimeout(() => setVisible(false), 1650)
    return () => {
      clearTimeout(fadeTimer)
      clearTimeout(hideTimer)
    }
  }, [visible])

  if (!visible) return null

  return (
    <div
      aria-hidden="true"
      dir="rtl"
      className={`fixed inset-0 z-[100] flex items-center justify-center bg-[#0F172A] overflow-hidden transition-opacity duration-400 pointer-events-none ${
        fading ? "opacity-0" : "opacity-100"
      }`}
    >
      {/* Subtle dark industrial ambient glow */}
      <div className="absolute w-72 h-72 sm:w-96 sm:h-96 rounded-full bg-orange-500/15 blur-3xl animate-pulse" />

      {/* Orientation-responsive brand container:
          - Portrait (Mobile): stacked vertically
          - Landscape (Desktop/Tablet): horizontal side-by-side */}
      <div className="relative px-8 py-6 rounded-3xl border border-white/10 bg-slate-900/60 backdrop-blur-md shadow-2xl overflow-hidden flex flex-col items-center gap-4">
        <div className="mokarrar-shimmer-bar pointer-events-none absolute inset-y-0 w-24 bg-gradient-to-r from-transparent via-orange-400/15 to-transparent skew-x-[-20deg]" />
        <MokarrarLogo
          variant="light"
          size="lg"
          animated
          responsiveOrientation
        />
        <div className="w-36 h-1 rounded-full bg-white/10 overflow-hidden">
          <div className="h-full bg-gradient-to-r from-orange-500 to-amber-400 rounded-full animate-pulse w-full" />
        </div>
      </div>
    </div>
  )
}
