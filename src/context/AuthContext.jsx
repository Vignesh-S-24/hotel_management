import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react'
import LogoutOverlay from '../components/common/LogoutOverlay'
import { publicUser } from '../data/users'
import { useLocalStorage } from '../hooks/useLocalStorage'
import { STORAGE_KEYS } from '../utils/constants'
import {
  useChangePassword,
  useLogin,
  useLogout,
  useProfile,
  useSwitchRole,
} from '../hooks/auth/useAuthHooks'
import { apiPost } from '../services/apiService'
import { USERS_CREATE } from '../services/endpoints'

const AuthContext = createContext(null)

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

const matches = (user, identifier) => {
  const id = identifier.trim().toLowerCase()
  return user.email.toLowerCase() === id || user.employeeId.toLowerCase() === id
}

export function AuthProvider({ children }) {
  const [users, setUsers] = useLocalStorage(STORAGE_KEYS.users, [])
  const [session, setSession] = useLocalStorage(STORAGE_KEYS.auth, null)
  const resetTokens = useRef(new Map())
  const [isLoggingOut, setIsLoggingOut] = useState(false)
  const logoutInFlight = useRef(false)

  const { mutateAsync: loginMutate } = useLogin()
  const { mutateAsync: logoutMutate } = useLogout()
  const { mutateAsync: switchRoleMutate } = useSwitchRole()
  const { mutateAsync: changePasswordMutate } = useChangePassword()
  const { data: profileData, refetch: refetchProfile } = useProfile()

  const user = useMemo(() => {
    const apiUser = profileData?.data?.user || profileData?.data || profileData?.user
    if (apiUser) return publicUser({ ...apiUser, id: apiUser.id || apiUser._id })
    if (session?.user) return publicUser(session.user)
    const found = session && users.find((u) => u.id === session.userId)
    return found ? publicUser(found) : null
  }, [profileData, session, users])

  const login = useCallback(
    async (identifier, password, remember = true) => {
      try {
        const res = await loginMutate({ identifier: identifier.trim(), password })
        const payload = res?.data || res
        let loggedInUser = payload?.user
        if (!loggedInUser && localStorage.getItem('accessToken')) {
          const prof = await refetchProfile()
          loggedInUser = prof?.data?.data?.user || prof?.data?.data || prof?.data?.user
        }

        const normalizedUser = loggedInUser
          ? { ...loggedInUser, id: loggedInUser.id || loggedInUser._id }
          : null

        setSession({
          userId: normalizedUser?.id,
          user: normalizedUser,
          remember,
          at: new Date().toISOString(),
        })
        return { ok: true, user: publicUser(normalizedUser) }
      } catch (err) {
        const msg = err?.response?.data?.message || err?.message || 'Login failed. Please check your credentials.'
        return { ok: false, error: msg }
      }
    },
    [loginMutate, refetchProfile, setSession],
  )

  const logout = useCallback(async () => {
    if (logoutInFlight.current) return
    logoutInFlight.current = true
    setIsLoggingOut(true)
    const refreshToken = localStorage.getItem('refreshToken')
    try {
      if (refreshToken) {
        await logoutMutate({ refreshToken })
      }
    } catch {
      /* ignore network errors on logout */
    } finally {
      setSession(null)
      setIsLoggingOut(false)
      logoutInFlight.current = false
    }
  }, [logoutMutate, setSession])

  const switchRole = useCallback(
    async (role) => {
      const res = await switchRoleMutate({ role })
      const payload = res?.data || res
      const switchedUser = payload?.user
      if (!switchedUser) return null
      const normalized = { ...switchedUser, id: switchedUser.id || switchedUser._id }
      setSession({ userId: normalized.id, user: normalized, remember: true, at: new Date().toISOString() })
      return publicUser(normalized)
    },
    [switchRoleMutate, setSession],
  )

  const loginAs = useCallback(
    (userId) => {
      setSession({ userId, remember: true, at: new Date().toISOString() })
    },
    [setSession],
  )

  const requestPasswordReset = useCallback(
    async (identifier) => {
      await wait(500)
      const found = users.find((u) => matches(u, identifier))
      if (!found) return { ok: false, error: 'No demo account matches that Employee ID or email.' }
      const token = Math.random().toString(36).slice(2, 10)
      resetTokens.current.set(token, found.id)
      return { ok: true, token, email: found.email }
    },
    [users],
  )

  const resetPassword = useCallback(
    async (token, newPassword) => {
      await wait(450)
      const userId = resetTokens.current.get(token)
      if (!userId) return { ok: false, error: 'This reset link is invalid or has expired. Request a new one.' }
      resetTokens.current.delete(token)
      setUsers((list) => list.map((u) => (u.id === userId ? { ...u, password: newPassword } : u)))
      return { ok: true }
    },
    [setUsers],
  )

  const changePassword = useCallback(
    async (currentPassword, newPassword) => {
      try {
        await changePasswordMutate({ currentPassword, newPassword })
        return { ok: true }
      } catch (err) {
        const msg = err?.response?.data?.message || err?.message || 'Failed to change password.'
        return { ok: false, error: msg }
      }
    },
    [changePasswordMutate],
  )

  const updateProfile = useCallback(
    (patch) => {
      setUsers((list) => list.map((u) => (u.id === session?.userId ? { ...u, ...patch } : u)))
    },
    [session, setUsers],
  )

  const resetAccounts = useCallback(() => setUsers([]), [setUsers])

  const addUser = useCallback(
    async (userData) => {
      const payload = {
        employeeId: userData.employeeId || `TR-${Math.floor(100 + Math.random() * 900)}`,
        name: userData.name,
        email: userData.email,
        password: userData.password || 'demo1234',
        role: userData.role,
        phone: userData.phone,
      }
      const res = await apiPost(USERS_CREATE, payload)
      const created = res?.data?.user || res?.data || res?.user
      const newUser = {
        id: created?.id || created?._id || `u-${Date.now()}`,
        staffId: created?.staffId || `s-${Date.now()}`,
        avatar: userData.avatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150',
        ...userData,
        ...payload,
      }
      setUsers((list) => [...list, newUser])
      return newUser
    },
    [setUsers]
  )

  const updateUserRole = useCallback(
    (userId, newRole) => {
      setUsers((list) =>
        list.map((u) => (u.id === userId ? { ...u, role: newRole } : u))
      )
    },
    [setUsers]
  )

  const updateUserAvailability = useCallback(
    (userId, availability) => {
      setUsers((list) =>
        list.map((u) => (u.id === userId ? { ...u, availability } : u))
      )
    },
    [setUsers]
  )

  const deleteUser = useCallback(
    (userId) => {
      setUsers((list) => list.filter((u) => u.id !== userId))
    },
    [setUsers]
  )

  const value = useMemo(
    () => ({
      user,
      users: users.map(publicUser),
      isAuthenticated: Boolean(user),
      isLoggingOut,
      login,
      logout,
      switchRole,
      loginAs,
      requestPasswordReset,
      resetPassword,
      changePassword,
      updateProfile,
      resetAccounts,
      addUser,
      updateUserRole,
      updateUserAvailability,
      deleteUser,
    }),
    [
      user,
      users,
      isLoggingOut,
      login,
      logout,
      switchRole,
      loginAs,
      requestPasswordReset,
      resetPassword,
      changePassword,
      updateProfile,
      resetAccounts,
      addUser,
      updateUserRole,
      updateUserAvailability,
      deleteUser,
    ]
  )

  return (
    <AuthContext.Provider value={value}>
      {children}
      {isLoggingOut && <LogoutOverlay />}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
