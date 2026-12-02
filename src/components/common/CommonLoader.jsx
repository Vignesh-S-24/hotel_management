
import { useState, useEffect } from 'react'
import thaiLogo from '../../assets/logo/ThaiLogo.svg'

const LOADING_STEPS = [
  'Verifying Security Tokens & Session...',
  'Syncing Rooms & Housekeeping Live Status...',
  'Calibrating Daily Staff Schedules...',
  'Preparing Real-time Operations Console...'
]

export default function CommonLoader({
  label = 'Initializing Thai Residency Operations…',
  fullPage = false,
  className = ''
}) {
  const [progress, setProgress] = useState(18)
  const [stepIndex, setStepIndex] = useState(0)

  useEffect(() => {
    const progressTimer = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 98) {
          clearInterval(progressTimer)
          return 98
        }

        const jump = Math.floor(Math.random() * 12) + 8
        return Math.min(prev + jump, 98)
      })
    }, 110)

    const stepTimer = setInterval(() => {
      setStepIndex((prev) => (prev + 1) % LOADING_STEPS.length)
    }, 420)

    return () => {
      clearInterval(progressTimer)
      clearInterval(stepTimer)
    }
  }, [])

  if (fullPage) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="fixed inset-0 z-[9999] flex flex-col items-center justify-between bg-[#070D1E] text-white selection:bg-[#E0AE55]/30 overflow-hidden font-sans select-none"
      >
        {/* Luxury Background Tech Mesh Pattern */}
        <div
          className="absolute inset-0 opacity-[0.035] pointer-events-none"
          style={{
            backgroundImage: `radial-gradient(#E0AE55 1px, transparent 1px), radial-gradient(#1E3A8A 1px, transparent 1px)`,
            backgroundSize: '28px 28px',
            backgroundPosition: '0 0, 14px 14px'
          }}
        />

        {/* Ambient Radial Lighting Glows */}
        <div className="absolute top-1/4 -left-32 w-80 h-80 rounded-full bg-[#1D3557]/40 blur-[100px] pointer-events-none animate-pulse" />
        <div className="absolute bottom-1/4 -right-32 w-96 h-96 rounded-full bg-[#E0AE55]/15 blur-[120px] pointer-events-none" />

        {/* Centerpiece: Compact Orbital Rings & Logo */}
        <main className="relative z-10 flex flex-col items-center max-w-md w-full px-6 text-center my-auto">

          {/* Reduced Circle Animation & Logo */}
          <div className="relative mb-5 flex items-center justify-center">

            {/* Outer Slow Golden Dashed Orbit */}
            <div
              className="absolute w-28 h-28 sm:w-32 sm:h-32 rounded-full border border-dashed border-[#E0AE55]/40 animate-spin"
              style={{ animationDuration: '24s' }}
            />

            {/* Middle Reverse Sapphire Glowing Ring */}
            <div
              className="absolute w-24 h-24 sm:w-28 sm:h-28 rounded-full border-2 border-transparent border-t-[#38BDF8]/60 border-r-[#E0AE55]/50 animate-spin"
              style={{
                animationDuration: '8s',
                animationDirection: 'reverse'
              }}
            />

            {/* Inner Core Pulse Glow */}
            <div className="absolute w-16 h-16 rounded-full bg-gradient-to-tr from-[#E0AE55]/20 via-[#1D3060]/40 to-transparent blur-md animate-pulse" />

            {/* Compact Main Brand Seal Card */}
            <div className="relative w-14 h-14 sm:w-16 sm:h-16 rounded-xl bg-[#0D1836] border border-[#E0AE55]/35 shadow-[0_0_20px_rgba(224,174,85,0.22)] flex items-center justify-center p-2 backdrop-blur-xl">
              <img
                src={thaiLogo}
                alt="Thai Residency"
                className="w-full h-full object-contain drop-shadow-[0_4px_12px_rgba(0,0,0,0.8)] filter brightness-105"
              />
            </div>
          </div>

          {/* Typography */}
          <div className="space-y-1 mb-8">
            <h1 className="text-2xl sm:text-3xl font-black tracking-[0.25em] text-white uppercase drop-shadow-md">
              THAI RESIDENCY
            </h1>

            <p className="text-[11px] sm:text-xs font-semibold tracking-[0.2em] text-[#E0AE55]/90 uppercase">
              Luxury Stays & Operations Management
            </p>
          </div>

          {/* Modern Progress Hub Card */}
          <div className="w-full bg-[#0D1836]/80 backdrop-blur-md rounded-2xl p-4 sm:p-5 border border-white/5 shadow-2xl">

            {/* Glowing Segmented Progress Bar */}
            <div className="w-full bg-[#060B18] rounded-full h-2 p-0.5 overflow-hidden border border-white/10 relative mb-3">
              <div
                className="h-full bg-gradient-to-r from-[#C2903C] via-[#E0AE55] to-[#FCE7B8] rounded-full transition-all duration-200 ease-out shadow-[0_0_14px_rgba(224,174,85,0.85)] relative"
                style={{ width: `${progress}%` }}
              >
                {/* Shimmer Light Sweep */}
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/40 to-transparent animate-[shimmer_1.5s_infinite]" />
              </div>
            </div>

            {/* Bottom Status & Percentage Row */}
            <div className="flex items-center justify-between text-xs font-medium text-slate-400">
              <div className="h-5 flex items-center overflow-hidden text-left pr-2">
                <p
                  key={stepIndex}
                  className="text-[11px] sm:text-[12px] text-slate-300 font-normal tracking-wide transition-all duration-300 animate-fade-in truncate"
                >
                  {LOADING_STEPS[stepIndex]}
                </p>
              </div>

              <span className="font-mono font-bold text-[#E0AE55] text-sm tabular-nums shrink-0">
                {progress}%
              </span>
            </div>
          </div>
        </main>

        {/* Footer Meta */}
        <footer className="relative z-10 pb-8 sm:pb-10 flex flex-col items-center gap-1.5 text-center">
          <div className="flex items-center gap-3 text-[10px] tracking-widest text-slate-500 uppercase font-semibold">
            <span>Room Verification</span>
            <span className="text-[#E0AE55]/40">•</span>
            <span>Task Matrix</span>
            <span className="text-[#E0AE55]/40">•</span>
            <span>Housekeeping</span>
          </div>

          <p className="text-[9px] text-slate-600 tracking-wider">
            Secured Enterprise System
          </p>
        </footer>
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
      className={`animate-pulse rounded-md bg-surface-muted ${className}`}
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
