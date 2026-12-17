import { useMemo } from 'react'
import { useAuth } from '../../context/AuthContext'
import { extractList, getId } from '../../utils/apiData'
import { ROLE_LABELS, ROLES } from '../../utils/constants'
import { useUsers } from '../users/useUsersHooks'
import { useShiftHandovers } from './useShiftHandoversHooks'

/**
 * Staff who can receive a handover or a task, as select options.
 * GET /users is owner/supervisor only, so Front Office gets the people named in earlier handovers.
 */
export function useHandoverStaff(enabled) {
  const { user } = useAuth()
  const canListUsers = user?.role === ROLES.OWNER || user?.role === ROLES.SUPERVISOR

  const usersQuery = useUsers({ isActive: 'true', limit: 100 }, { enabled: enabled && canListUsers })
  const handoversQuery = useShiftHandovers({ limit: 100 }, { enabled: enabled && !canListUsers })

  const staffOptions = useMemo(() => {
    const people = canListUsers
      ? extractList(usersQuery.data, 'users')
      : extractList(handoversQuery.data, 'handovers').flatMap((h) => [
          h.handedOverBy,
          h.handedOverTo,
          h.acknowledgedBy,
          ...(h.pendingTasks ?? []).map((t) => t.assignedTo),
        ])
    const byId = new Map(people.filter((p) => p?.name && getId(p)).map((p) => [getId(p), p]))
    return [...byId]
      .map(([value, p]) => ({
        value,
        label: [p.name, ROLE_LABELS[p.role] || p.role, p.employeeId].filter(Boolean).join(' · '),
      }))
      .sort((a, b) => a.label.localeCompare(b.label))
  }, [canListUsers, usersQuery.data, handoversQuery.data])

  return {
    staffOptions,
    isLimited: !canListUsers,
    isLoading: usersQuery.isLoading || handoversQuery.isLoading,
    currentUserId: getId(user),
  }
}
