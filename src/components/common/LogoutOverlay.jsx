import thaiLogo from '../../assets/logo/ThaiLogo.svg'

export default function LogoutOverlay({ label = 'Signing you out…' }) {
  return (
    <div
      role="status"
      aria-live="assertive"
      aria-label={label}
      className="animate-fade-in fixed inset-0 z-[9999] flex items-center justify-center bg-background/60 backdrop-blur-md"
    >
      <div className="flex flex-col items-center gap-4 rounded-2xl border border-border bg-surface px-8 py-7 shadow-overlay">
        <div className="relative flex h-16 w-16 items-center justify-center">
          <span className="absolute inset-0 animate-spin rounded-full border-[3px] border-surface-muted border-t-gold" aria-hidden />
          <img src={thaiLogo} alt="" className="h-10 w-10 rounded-md object-contain" />
        </div>
        <p className="text-sm font-semibold text-text-primary">{label}</p>
      </div>
    </div>
  )
}
