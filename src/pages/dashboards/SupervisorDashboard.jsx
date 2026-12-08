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
        <OpsOverview d={dashboard.data || {}} quickActions={QUICK_ACTIONS} />
      )}
    </DashboardShell>
  )
}
