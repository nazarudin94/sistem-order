import { createContext } from 'react'
import type { AdminSession, LoginCredentials } from '../types/auth'

export interface AuthContextValue {
  session: AdminSession | null
  isAuthenticated: boolean
  login: (credentials: LoginCredentials) => Promise<void>
  logout: () => void
}

export const AuthContext = createContext<AuthContextValue | undefined>(undefined)
