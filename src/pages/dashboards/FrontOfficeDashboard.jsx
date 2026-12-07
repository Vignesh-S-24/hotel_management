import { BedDouble, Coffee, Footprints, ShieldCheck } from 'lucide-react'
import { useFoDashboard } from '../../hooks/dashboard/useDashboardHooks'
import DashboardShell from './components/DashboardShell'
import { OpsSkeleton } from './components/DashboardSkeletons'
import OpsOverview from './components/OpsOverview'
import { useRoleDashboard } from './useRoleDashboard'

const QUICK_ACTIONS = [
  { to: '/app/room-verification', icon: ShieldCheck, label: 'Verify Rooms', tone: 'purple' },
  { to: '/app/rooms', icon: BedDouble, label: 'Room Status', tone: 'blue' },
  { to: '/app/floor-walk', icon: Footprints, label: 'Floor Walk', tone: 'sky' },
  { to: '/app/breakfast-tea', icon: Coffee, label: 'Breakfast & Tea', tone: 'amber' },
]

export default function FrontOfficeDashboard() {
  const dashboard = useRoleDashboard(useFoDashboard, 'fo')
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
        <OpsOverview d={dashboard.data || {}} quickActions={QUICK_ACTIONS} />
      )}
    </DashboardShell>
  )
}
