import { useHkDashboard } from '../../hooks/dashboard/useDashboardHooks'
import DashboardShell from './components/DashboardShell'
import { HkSkeleton } from './components/DashboardSkeletons'
import HkOverview from './components/HkOverview'
import { useRoleDashboard } from './useRoleDashboard'

export default function HousekeepingDashboard() {
  const dashboard = useRoleDashboard(useHkDashboard, 'hk')
  return (
    <DashboardShell
      user={dashboard.user}
      roleLabel="Housekeeping"
      subtitle="Here are your rooms and tasks for today."
      dashboard={dashboard}
    >
      {dashboard.isLoading ? <HkSkeleton /> : <HkOverview data={dashboard.data} />}
    </DashboardShell>
  )
}
