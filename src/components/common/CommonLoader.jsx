
import { useState, useEffect } from 'react'
import thaiLogo from '../../assets/logo/ThaiLogo.svg'

// Fixed positions so the gold dust never jumps between renders.
const PARTICLES = [
  { x: 8, y: 6, s: 6, d: 0 }, { x: 82, y: 4, s: 5, d: 1.2 }, { x: 42, y: 13, s: 4, d: 2.1 },
  { x: 95, y: 14, s: 4, d: 0.6 }, { x: 5, y: 27, s: 4, d: 1.8 }, { x: 66, y: 20, s: 3, d: 2.6 },
  { x: 92, y: 33, s: 5, d: 0.3 }, { x: 15, y: 43, s: 3, d: 1.4 }, { x: 88, y: 54, s: 6, d: 2.3 },
  { x: 4, y: 58, s: 4, d: 0.9 }, { x: 30, y: 63, s: 3, d: 1.7 }, { x: 78, y: 66, s: 5, d: 0.2 },
  { x: 12, y: 77, s: 6, d: 2.8 }, { x: 69, y: 78, s: 6, d: 1.1 }, { x: 50, y: 70, s: 3, d: 2.4 },
  { x: 96, y: 84, s: 4, d: 0.7 }, { x: 22, y: 90, s: 3, d: 1.9 }, { x: 74, y: 92, s: 5, d: 0.4 },
  { x: 58, y: 9, s: 3, d: 3.0 }, { x: 36, y: 34, s: 3, d: 1.5 }, { x: 60, y: 46, s: 2, d: 2.0 },
  { x: 84, y: 97, s: 4, d: 1.3 },
]

export default function CommonLoader({
  label = 'Loading Thai Residency…',
  fullPage = false,
  className = ''
}) {
  const [progress, setProgress] = useState(12)

  useEffect(() => {
    if (!fullPage) return undefined
    const timer = setInterval(() => {
      setProgress((prev) => (prev >= 96 ? 96 : Math.min(prev + Math.random() * 10 + 6, 96)))
    }, 120)
    return () => clearInterval(timer)
  }, [fullPage])

  if (fullPage) {
    return (
      <div
        role="status"
        aria-live="polite"
        aria-label={label}
        className="fixed inset-0 z-[9999] overflow-hidden select-none text-white"
        style={{
          background:
            'radial-gradient(ellipse 90% 70% at 50% 38%, #2A4687 0%, #1D3470 32%, #142857 62%, #0C1838 100%)'
        }}
      >
        {/* Concentric halo rings centred on the logo */}
        <div className="pointer-events-none absolute left-1/2 top-[38%] -translate-x-1/2 -translate-y-1/2">
          {[340, 520, 720, 940, 1180].map((size) => (
            <div
              key={size}
              className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/[0.06]"
              style={{ width: size, height: size }}
            />
          ))}
        </div>

        {/* Tall arches rising from the bottom */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 flex justify-center">
          {[
            { w: 'min(78vw, 560px)', h: '62vh' },
            { w: 'min(92vw, 720px)', h: '72vh' },
            { w: 'min(106vw, 880px)', h: '82vh' },
          ].map((a, i) => (
            <div
              key={i}
              className="absolute bottom-0 left-1/2 -translate-x-1/2 rounded-t-full border border-b-0 border-white/[0.05]"
              style={{ width: a.w, height: a.h }}
            />
          ))}
        </div>

        {/* Twinkling gold dust */}
        <div className="pointer-events-none absolute inset-0">
          {PARTICLES.map((p, i) => (
            <span
              key={i}
              className="hm-twinkle absolute rounded-full bg-[#F3D27A]"
              style={{
                left: `${p.x}%`,
                top: `${p.y}%`,
                width: p.s,
                height: p.s,
                animationDelay: `${p.d}s`,
                boxShadow: `0 0 ${p.s * 3}px ${p.s / 2}px rgba(243, 210, 122, 0.45)`,
              }}
            />
          ))}
        </div>

        {/* Centre content */}
        <div className="relative z-10 flex h-full flex-col items-center">
          <div className="flex flex-1 flex-col items-center justify-center px-6 pb-16">
            {/* Logo tile with gold orbit */}
            <div className="relative flex h-44 w-44 items-center justify-center sm:h-48 sm:w-48">
              <svg
                className="hm-orbit absolute inset-0 h-full w-full"
                viewBox="0 0 200 200"
                aria-hidden
              >
                <defs>
                  <linearGradient id="hm-gold-ring" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#F6DD9A" />
                    <stop offset="50%" stopColor="#D4A953" />
                    <stop offset="100%" stopColor="#9C7430" stopOpacity="0.6" />
                  </linearGradient>
                </defs>
                <circle
                  cx="100" cy="100" r="92" fill="none"
                  stroke="url(#hm-gold-ring)" strokeWidth="1.6" strokeLinecap="round"
                  strokeDasharray="470 108"
                />
              </svg>
              <svg
                className="hm-orbit-reverse absolute inset-0 h-full w-full"
                viewBox="0 0 200 200"
                aria-hidden
              >
                <circle
                  cx="100" cy="100" r="86" fill="none"
                  stroke="#D4A953" strokeOpacity="0.45" strokeWidth="1" strokeLinecap="round"
                  strokeDasharray="300 240"
                />
              </svg>

              <div className="hm-splash-pop relative flex h-20 w-20 items-center justify-center rounded-[1.25rem] bg-white p-2 shadow-[0_12px_32px_-8px_rgba(0,0,0,0.55)] sm:h-24 sm:w-24">
                <img src={thaiLogo} alt="Thai Residency" className="h-full w-full object-contain" />
              </div>
            </div>

            {/* Title */}
            <h1
              className="hm-splash-rise mt-8 text-center text-[1.75rem] font-bold uppercase tracking-[0.14em] sm:text-4xl"
              style={{ animationDelay: '150ms' }}
            >
              Thai Residency
            </h1>

            {/* Gold divider */}
            <div
              className="hm-splash-rise mt-5 h-px w-60 bg-gradient-to-r from-transparent via-[#D4A953] to-transparent sm:w-72"
              style={{ animationDelay: '250ms' }}
            />

            {/* Tagline */}
            <p
              className="hm-splash-rise mt-5 text-center text-[11px] font-medium uppercase tracking-[0.3em] text-[#D9B468] sm:text-xs"
              style={{ animationDelay: '350ms' }}
            >
              Hotel Operations
            </p>
          </div>

          {/* Bottom gold progress bar */}
          <div className="mb-32 h-[3px] w-56 overflow-hidden rounded-full bg-white/10 sm:w-64">
            <div
              className="relative h-full rounded-full bg-gradient-to-r from-[#B8893A] via-[#E3BE6A] to-[#F6DD9A] shadow-[0_0_10px_rgba(227,190,106,0.8)] transition-[width] duration-300 ease-out"
              style={{ width: `${progress}%` }}
            >
              <div className="hm-bar-shimmer absolute inset-0 bg-gradient-to-r from-transparent via-white/60 to-transparent" />
            </div>
          </div>
          <span className="sr-only">{label}</span>
        </div>
      </div>
    )
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className={`flex flex-col items-center justify-center gap-3 py-12 text-sm text-text-secondary ${className}`}
    >
      <div className="relative flex items-center justify-center">
        <div className="w-8 h-8 rounded-full border-2 border-primary/20 border-t-primary animate-spin" />
        <div className="absolute w-2 h-2 rounded-full bg-primary" />
      </div>

      <span className="text-xs font-medium tracking-wide text-text-secondary">
        {label}
      </span>
    </div>
  )
}

export function Skeleton({ className = '' }) {
  return (
    <div
      className={`animate-pulse rounded-md bg-slate-200/80 dark:bg-slate-700/60 ${className}`}
      aria-hidden
    />
  )
}

export function PageSkeleton({ cards = 4, rows = 5 }) {
  return (
    <div className="space-y-6" role="status" aria-label="Loading content">
      <Skeleton className="h-8 w-56" />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {Array.from({ length: cards }, (_, i) => (
          <Skeleton key={i} className="h-24" />
        ))}
      </div>

      <div className="card space-y-3 p-5">
        {Array.from({ length: rows }, (_, i) => (
          <Skeleton key={i} className="h-10" />
        ))}
      </div>
    </div>
  )
}
