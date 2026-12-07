import { Mail, Phone, Shield, Clock, CheckCircle2 } from 'lucide-react'
import CommonBadge from '../../../components/common/CommonBadge'
import CommonButton from '../../../components/common/CommonButton'
import CommonDrawer from '../../../components/common/CommonDrawer'
import { Skeleton } from '../../../components/common/CommonLoader'
import { useUser } from '../../../hooks/users/useUsersHooks'
import { ROLE_LABELS } from '../../../utils/constants'

const formatDate = (iso) => {
  if (!iso) return '—'
  return new Date(iso).toLocaleString()
}

export default function UserDetails({ user, onClose }) {
  const userId = user?._id || user?.id
  const { data: userRes, isLoading } = useUser(userId)
  const staff = userRes?.data || user

  if (!staff) return null

  return (
    <CommonDrawer
      open={Boolean(user)}
      onClose={onClose}
      title={`Staff Profile: ${staff.name}`}
      description={`${staff.employeeId} · ${ROLE_LABELS[staff.role] || staff.role}`}
      width="sm:max-w-lg"
      footer={
        <CommonButton variant="secondary" onClick={onClose}>
          Close
        </CommonButton>
      }
    >
      {isLoading ? (
        <div className="space-y-4">
          <Skeleton className="h-24 rounded-xl" />
          <Skeleton className="h-40 rounded-xl" />
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-surface-muted p-3">
            <div className="space-y-1">
              <h3 className="font-bold text-base text-text-primary">{staff.name}</h3>
              <div className="flex items-center gap-2 text-xs text-text-secondary">
                <Mail className="h-3.5 w-3.5" />
                <span>{staff.email}</span>
              </div>
              <div className="flex items-center gap-2 text-xs text-text-secondary">
                <Phone className="h-3.5 w-3.5" />
                <span>{staff.phone || '—'}</span>
              </div>
            </div>
            <div className="flex flex-col items-end gap-1.5">
              <CommonBadge variant="info">{ROLE_LABELS[staff.role] || staff.role}</CommonBadge>
              <CommonBadge variant={staff.isActive ? 'success' : 'danger'}>
                {staff.isActive ? 'Active' : 'Inactive'}
              </CommonBadge>
            </div>
          </div>

          <div className="rounded-xl border border-border bg-card p-3 space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-text-secondary flex items-center gap-1.5">
                <Shield className="h-3.5 w-3.5" /> Employee ID
              </span>
              <span className="font-mono font-semibold text-text-primary">{staff.employeeId}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-text-secondary flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5" /> Availability
              </span>
              <span className="font-semibold capitalize text-text-primary">
                {(staff.availabilityStatus || 'available').replace('_', ' ')}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-text-secondary flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5" /> Last Login
              </span>
              <span className="text-text-primary">{formatDate(staff.lastLoginAt)}</span>
            </div>
          </div>
        </div>
      )}
    </CommonDrawer>
  )
}
