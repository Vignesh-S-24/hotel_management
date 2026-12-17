import { Suspense, lazy } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import CommonLoader from '../components/common/CommonLoader'
import AppLayout from '../layouts/AppLayout'
import AuthLayout from '../layouts/AuthLayout'
import ProtectedRoute, { GuestRoute, RoleRedirect } from './ProtectedRoute'
import { ROLES } from '../utils/constants'

import Login from '../pages/auth/Login'
import ForgotPassword from '../pages/auth/ForgotPassword'
const ResetPassword = lazy(() => import('../pages/auth/ResetPassword'))
const NotFound = lazy(() => import('../pages/NotFound'))
const Unauthorized = lazy(() => import('../pages/Unauthorized'))

// Shared Thai Residency Modules
const Dashboard = lazy(() => import('../pages/shared/DashboardPage'))
const RoomsPage = lazy(() => import('../pages/shared/RoomsPage'))
const FloorWalkPage = lazy(() => import('../pages/shared/FloorWalkPage'))
const LaundryPage = lazy(() => import('../pages/shared/LaundryPage'))
const LaundryDetailPage = lazy(() => import('../pages/shared/LaundryDetailPage'))
const SuppliesPage = lazy(() => import('../pages/shared/SuppliesPage'))
const StockPage = lazy(() => import('../pages/shared/StockPage'))
const ReportsPage = lazy(() => import('../pages/shared/ReportsPage'))
const AuditLogPage = lazy(() => import('../pages/shared/AuditLogPage'))
const UsersPage = lazy(() => import('../pages/shared/UsersPage'))
const ProfilePage = lazy(() => import('../pages/shared/ProfilePage'))
const MaintenancePage = lazy(() => import('../pages/shared/MaintenancePage'))
const BreakfastTeaPage = lazy(() => import('../pages/shared/BreakfastTeaPage'))

// Role-Specific Portals
const OwnerPortal = lazy(() => import('../pages/owner/OwnerPortal'))
const TaskVerificationPage = lazy(() => import('../pages/supervisor/TaskVerificationPage'))
const RoomVerificationPage = lazy(() => import('../pages/fo/RoomVerificationPage'))
const ShiftHandoverPage = lazy(() => import('../pages/shared/ShiftHandoverPage'))
const CleaningTimerChecklist = lazy(() => import('../pages/hk/CleaningTimerChecklist'))
const CleaningHistoryPage = lazy(() => import('../pages/hk/CleaningHistoryPage'))
const MyStockRequests = lazy(() => import('../pages/hk/MyStockRequests'))

export default function AppRoutes() {
  return (
    <Suspense fallback={<CommonLoader fullPage />}>
      <Routes>
        <Route path="/" element={<RoleRedirect />} />

        {/* Guest Authentication */}
        <Route element={<GuestRoute />}>
          <Route element={<AuthLayout />}>
            <Route path="/login" element={<Login />} />
            {/* <Route path="/signup" element={<Signup />} /> */}
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password" element={<ResetPassword />} />
          </Route>
        </Route>

        {/* Authenticated Application */}
        <Route element={<ProtectedRoute />}>
          <Route path="/" element={<AppLayout />}>
            <Route index element={<Navigate to="dashboard" replace />} />
            
            {/* Common to all authenticated users */}
            <Route path="dashboard" element={<Dashboard />} />
            <Route path="profile" element={<ProfilePage />} />
            <Route path="tasks" element={<TaskVerificationPage />} />
            <Route path="rooms" element={<RoomsPage />} />
            <Route path="maintenance" element={<MaintenancePage />} />
            <Route path="supplies" element={<SuppliesPage />} />
            <Route path="laundry" element={<LaundryPage />} />
            <Route path="laundry/:id" element={<LaundryDetailPage />} />

            {/* Owner & Supervisor & FO routes */}
            <Route element={<ProtectedRoute roles={[ROLES.OWNER, ROLES.SUPERVISOR, ROLES.FO]} />}>
              <Route path="floor-walk" element={<FloorWalkPage />} />
              <Route path="breakfast-tea" element={<BreakfastTeaPage />} />
              <Route path="stock" element={<StockPage />} />
              <Route path="reports" element={<ReportsPage />} />
              <Route path="audit-log" element={<AuditLogPage />} />
            </Route>

            {/* Front Office only */}
            <Route element={<ProtectedRoute roles={[ROLES.FO, ROLES.SUPERVISOR, ROLES.OWNER]} />}>
              <Route path="room-verification" element={<RoomVerificationPage />} />
              <Route path="shift-handover" element={<ShiftHandoverPage />} />
            </Route>

            {/* Housekeeping only */}
            <Route element={<ProtectedRoute roles={[ROLES.HK, ROLES.SUPERVISOR, ROLES.OWNER]} />}>
              <Route path="cleaning-timer" element={<CleaningTimerChecklist />} />
              <Route path="cleaning-history" element={<CleaningHistoryPage />} />
              <Route path="my-stock" element={<MyStockRequests />} />
            </Route>

            {/* Owner Only */}
            <Route element={<ProtectedRoute roles={[ROLES.OWNER]} />}>
              <Route path="owner-control" element={<OwnerPortal />} />
              <Route path="users" element={<UsersPage />} />
            </Route>

            <Route path="*" element={<NotFound embedded />} />
          </Route>
        </Route>

        {/* Fallbacks */}
        <Route path="/unauthorized" element={<Unauthorized />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Suspense>
  )
}
