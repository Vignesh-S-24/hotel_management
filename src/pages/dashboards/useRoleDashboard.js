import { useAuth } from '../../context/AuthContext'
import { useDashboard } from '../../hooks/dashboard/useDashboardHooks'

export function useRoleDashboard(useRoleQuery, key) {
  const { user } = useAuth()
  const userKey = user?.id || user?._id || null
  const signedIn = Boolean(user)

  const roleQuery = useRoleQuery(undefined, {
    enabled: signedIn,
    queryKey: ['dashboard', key, userKey],
  })
  const fallbackQuery = useDashboard(undefined, {
    enabled: signedIn && roleQuery.isError,
    queryKey: ['dashboard', 'general', userKey],
  })
  const query = roleQuery.isError ? fallbackQuery : roleQuery

  return {
    user,
    data: query.data?.data || null,
    isLoading: query.isLoading || (!query.data && query.fetchStatus === 'fetching'),
    isError: query.isError,
    isFetching: query.isFetching,
    refetch: query.refetch,
    updatedAt: query.dataUpdatedAt,
  }
}
