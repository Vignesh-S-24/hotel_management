import { lazy } from 'react'
import { useAuth } from '../../context/AuthContext'
import { ROLES } from '../../utils/constants'

// One dashboard page per role, each calling its own endpoint.
const OwnerDashboard = lazy(() => import('../dashboards/OwnerDashboard'))
const SupervisorDashboard = lazy(() => import('../dashboards/SupervisorDashboard'))
const FrontOfficeDashboard = lazy(() => import('../dashboards/FrontOfficeDashboard'))
const HousekeepingDashboard = lazy(() => import('../dashboards/HousekeepingDashboard'))

const DASHBOARDS = {
  [ROLES.OWNER]: OwnerDashboard,
  [ROLES.SUPERVISOR]: SupervisorDashboard,
  [ROLES.FO]: FrontOfficeDashboard,
  [ROLES.HK]: HousekeepingDashboard,
}

export default function DashboardPage() {
  const { user } = useAuth()
  const Dashboard = DASHBOARDS[user?.role]

  if (!Dashboard) {
    return (
      <div className="rounded-xl border border-dashed border-border bg-surface p-8 text-center text-sm text-text-secondary">
        No dashboard is available for your role.
      </div>
    )
  }
  return <Dashboard />
}
