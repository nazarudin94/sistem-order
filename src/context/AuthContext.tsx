import { useCallback, useMemo, useState, type ReactNode } from 'react'
import { authService } from '../services/authService'
import type { AdminSession, LoginCredentials } from '../types/auth'
import { AuthContext, type AuthContextValue } from './authContextDef'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<AdminSession | null>(() => authService.getSession())

  const login = useCallback(async (credentials: LoginCredentials) => {
    const nextSession = await authService.login(credentials)
    setSession(nextSession)
  }, [])

  const logout = useCallback(() => {
    authService.logout()
    setSession(null)
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      isAuthenticated: Boolean(session?.token),
      login,
      logout,
    }),
    [session, login, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
