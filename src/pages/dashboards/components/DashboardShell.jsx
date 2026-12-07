import { AlertCircle, Calendar, RefreshCw } from 'lucide-react'

export default function DashboardShell({ user, subtitle, roleLabel, dashboard, children }) {
  const { isError, isFetching, refetch, updatedAt } = dashboard

  const formattedDate = new Date().toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
  const updatedLabel = updatedAt
    ? new Date(updatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    : null

  return (
    <div className="space-y-3 pb-6">
      <div className="relative flex min-h-[88px] items-center overflow-hidden rounded-2xl bg-primary text-white shadow-md">
        <div className="absolute bottom-0 left-0 top-0 w-2 rounded-r-full bg-gradient-to-b from-amber-400 via-amber-500 to-orange-500" />
        <div className="relative z-10 flex w-full flex-wrap items-center justify-between gap-3 px-5 py-3 sm:px-6">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg font-bold tracking-tight sm:text-xl">
                Welcome back{user?.name ? `, ${user.name}` : ''}!
              </h1>
              {roleLabel && (
                <span className="rounded-full bg-white/15 px-2 py-0.5 text-[11px] font-medium text-blue-50">{roleLabel}</span>
              )}
            </div>
            <p className="mt-0.5 text-xs text-blue-100/90">{subtitle}</p>
            <div className="mt-1.5 flex items-center gap-1.5 text-[11px] font-medium text-blue-100/80">
              <Calendar className="h-3 w-3 text-blue-200" />
              <span>{formattedDate}</span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => refetch()}
            disabled={isFetching || !user}
            className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-white/20 disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isFetching ? 'animate-spin' : ''}`} aria-hidden />
            {isFetching ? 'Refreshing…' : updatedLabel ? `Updated ${updatedLabel}` : 'Refresh'}
          </button>
        </div>
      </div>

      {isError && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-error/30 bg-error-soft px-4 py-3 text-sm text-error">
          <span className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4" aria-hidden /> Couldn&apos;t load the dashboard.
          </span>
          <button type="button" onClick={() => refetch()} className="font-semibold underline">
            Try again
          </button>
        </div>
      )}

      {children}
    </div>
  )
}
