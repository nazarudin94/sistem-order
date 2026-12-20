import { USE_REMOTE_API } from '../config/env'
import type { AdminSession, LoginCredentials } from '../types/auth'
import { generateLocalId } from '../utils/format'
import { apiFetch } from './apiClient'
import { readStorage, removeStorage, STORAGE_KEYS, writeStorage } from './storage'

/**
 * Kredensial DEMO khusus MVP frontend (bukan kredensial produksi/database).
 * Ganti dengan autentikasi backend (JWT/session cookie) saat API produksi aktif.
 */
export const DEMO_ADMIN_CREDENTIALS = {
  email: 'admin@garudakit.id',
  password: 'admin123',
} as const

export const authService = {
  getSession(): AdminSession | null {
    return readStorage<AdminSession | null>(STORAGE_KEYS.adminSession, null)
  },

  async login(credentials: LoginCredentials): Promise<AdminSession> {
    if (USE_REMOTE_API) {
      const session = await apiFetch<AdminSession>('/auth/login', {
        method: 'POST',
        body: JSON.stringify(credentials),
      })
      writeStorage(STORAGE_KEYS.adminSession, session)
      return session
    }

    const emailNormalized = credentials.email.trim().toLowerCase()
    if (
      emailNormalized !== DEMO_ADMIN_CREDENTIALS.email ||
      credentials.password !== DEMO_ADMIN_CREDENTIALS.password
    ) {
      throw new Error('Email atau kata sandi salah. Gunakan akun demo yang tertera.')
    }

    const session: AdminSession = {
      user: {
        id: 'adm_demo_01',
        email: DEMO_ADMIN_CREDENTIALS.email,
        name: 'Admin GarudaKit',
        role: 'ADMIN',
      },
      token: generateLocalId('mock_tok'),
      logged_in_at: new Date().toISOString(),
    }

    writeStorage(STORAGE_KEYS.adminSession, session)
    return session
  },

  logout(): void {
    removeStorage(STORAGE_KEYS.adminSession)
  },
}
