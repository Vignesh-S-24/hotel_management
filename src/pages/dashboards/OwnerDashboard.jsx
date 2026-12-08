import { BarChart3, Boxes, ClipboardCheck, Users } from 'lucide-react'
import { useOwnerDashboard } from '../../hooks/dashboard/useDashboardHooks'
import DashboardShell from './components/DashboardShell'
import { OpsSkeleton } from './components/DashboardSkeletons'
import OpsOverview from './components/OpsOverview'
import { useRoleDashboard } from './useRoleDashboard'

const QUICK_ACTIONS = [
  { to: '/tasks', icon: ClipboardCheck, label: 'Assign Task', tone: 'blue' },
  { to: '/users', icon: Users, label: 'Manage Staff', tone: 'sky' },
  { to: '/reports', icon: BarChart3, label: 'Reports', tone: 'purple' },
  { to: '/stock', icon: Boxes, label: 'Stock', tone: 'emerald' },
]

export default function OwnerDashboard() {
  const dashboard = useRoleDashboard(useOwnerDashboard, 'owner')
  return (
    <DashboardShell
      user={dashboard.user}
      roleLabel="Owner"
      subtitle="Here's your residency overview for today."
      dashboard={dashboard}
    >
      {dashboard.isLoading ? (
        <OpsSkeleton />
      ) : (
        <OpsOverview d={dashboard.data || {}} isOwner quickActions={QUICK_ACTIONS} />
      )}
    </DashboardShell>
  )
}
