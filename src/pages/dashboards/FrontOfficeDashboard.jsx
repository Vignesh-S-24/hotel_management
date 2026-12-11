import { BedDouble, Coffee, Footprints, ShieldCheck, UtensilsCrossed } from 'lucide-react'
import { useFoDashboard } from '../../hooks/dashboard/useDashboardHooks'
import DashboardShell from './components/DashboardShell'
import { OpsSkeleton } from './components/DashboardSkeletons'
import OpsOverview from './components/OpsOverview'
import { useRoleDashboard } from './useRoleDashboard'

const humanize = (v = '') =>
  String(v)
    .replace(/[_-]+/g, ' ')
    .trim()
    .replace(/^\w/, (c) => c.toUpperCase())

const QUICK_ACTIONS = [
  { to: '/room-verification', icon: ShieldCheck, label: 'Verify Rooms', tone: 'purple' },
  { to: '/rooms', icon: BedDouble, label: 'Room Status', tone: 'blue' },
  { to: '/floor-walk', icon: Footprints, label: 'Floor Walk', tone: 'sky' },
  { to: '/breakfast-tea', icon: Coffee, label: 'Breakfast & Tea', tone: 'amber' },
]

export default function FrontOfficeDashboard() {
  const dashboard = useRoleDashboard(useFoDashboard, 'fo')
  const raw = dashboard.data || {}

  const normalizedData = {
    ...raw,
    rooms: raw.rooms || (raw.roomReadiness
      ? {
          ...raw.roomReadiness,
          inspectionPending: raw.roomReadiness.pendingVerification,
        }
      : {}),
    tasks: raw.tasks || (raw.myTasks ? { byStatus: raw.myTasks, pending: raw.myTasks.pending ?? 0 } : {}),
  }

  const dining = raw.diningStatistics

  return (
    <DashboardShell
      user={dashboard.user}
      roleLabel="Front Office"
      subtitle="Rooms ready for guests and rooms waiting for your check."
      dashboard={dashboard}
    >
      {dashboard.isLoading ? (
        <OpsSkeleton />
      ) : (
        <div className="space-y-6">
          <OpsOverview d={normalizedData} quickActions={QUICK_ACTIONS} />

          {dining && (
            <section className="rounded-2xl border border-border bg-surface p-5 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-warning-soft text-warning">
                    <UtensilsCrossed className="h-4 w-4" />
                  </div>
                  <div>
                    <h2 className="text-sm font-bold text-text-primary">Dining Statistics</h2>
                    <p className="text-xs text-text-secondary">Date: {dining.date || '—'}</p>
                  </div>
                </div>
                <div className="rounded-xl bg-surface-muted px-3.5 py-2 text-right border border-border">
                  <div className="text-[11px] font-medium text-text-secondary">Total Guests</div>
                  <div className="text-lg font-black tabular-nums text-text-primary">
                    {dining.totalGuests ?? 0}
                  </div>
                </div>
              </div>

              {dining.meals?.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {dining.meals.map((meal, idx) => (
                    <div
                      key={meal._id || meal.mealType || idx}
                      className="rounded-xl border border-border bg-surface-muted/50 p-3 flex items-center justify-between"
                    >
                      <span className="text-sm font-medium text-text-primary">
                        {humanize(meal.mealType || meal._id || meal.name) || `Meal ${idx + 1}`}
                      </span>
                      <span className="text-sm font-bold tabular-nums text-text-primary">
                        {meal.guestCount ?? meal.totalGuests ?? meal.count ?? 0}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-text-secondary">No meal records for {dining.date || 'today'}.</p>
              )}
            </section>
          )}
        </div>
      )}
    </DashboardShell>
  )
}
