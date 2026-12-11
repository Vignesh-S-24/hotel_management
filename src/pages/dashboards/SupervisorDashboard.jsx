import { Boxes, ClipboardCheck, Footprints, ShieldCheck } from 'lucide-react'
import { useSupervisorDashboard } from '../../hooks/dashboard/useDashboardHooks'
import DashboardShell from './components/DashboardShell'
import { OpsSkeleton } from './components/DashboardSkeletons'
import OpsOverview from './components/OpsOverview'
import { useRoleDashboard } from './useRoleDashboard'

const QUICK_ACTIONS = [
  { to: '/tasks', icon: ClipboardCheck, label: 'Assign Task', tone: 'blue' },
  { to: '/room-verification', icon: ShieldCheck, label: 'Verify Rooms', tone: 'purple' },
  { to: '/floor-walk', icon: Footprints, label: 'Floor Walk', tone: 'sky' },
  { to: '/stock', icon: Boxes, label: 'Stock', tone: 'emerald' },
]

export default function SupervisorDashboard() {
  const dashboard = useRoleDashboard(useSupervisorDashboard, 'supervisor')
  const raw = dashboard.data || {}
  const cp = raw.cleaningProgress || {}

  const normalizedData = {
    ...raw,
    rooms: raw.rooms || {
      cleaningRequired: cp.cleaningRequired ?? 0,
      inspectionPending: raw.pendingInspections ?? 0,
      byStatus: {
        cleaning_required: cp.cleaningRequired ?? 0,
        cleaning_assigned: cp.cleaningAssigned ?? 0,
        cleaning_in_progress: cp.cleaningInProgress ?? 0,
        re_cleaning_required: cp.reCleaningRequired ?? 0,
        inspection_pending: raw.pendingInspections ?? 0,
      },
    },
    tasks: raw.tasks ? { ...raw.tasks, byStatus: raw.tasks.byStatus || raw.tasks } : {},
    maintenance:
      raw.maintenance ||
      (raw.maintenanceTickets
        ? { ...raw.maintenanceTickets, byStatus: raw.maintenanceTickets.byStatus || raw.maintenanceTickets }
        : {}),
    stock: raw.stock || { pendingRequests: raw.pendingStockRequests ?? 0 },
    laundry:
      raw.laundry ||
      (raw.laundryStatus ? { ...raw.laundryStatus, byStatus: raw.laundryStatus.byStatus || raw.laundryStatus } : {}),
  }

  return (
    <DashboardShell
      user={dashboard.user}
      roleLabel="Supervisor"
      subtitle="Keep rooms moving: assign, inspect and follow up."
      dashboard={dashboard}
    >
      {dashboard.isLoading ? (
        <OpsSkeleton />
      ) : (
        <OpsOverview d={normalizedData} quickActions={QUICK_ACTIONS} />
      )}
    </DashboardShell>
  )
}
