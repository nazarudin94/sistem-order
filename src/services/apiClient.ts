import { APP_CONFIG } from '../config/env'
import type { AdminSession } from '../types/auth'
import { readStorage, STORAGE_KEYS } from './storage'

interface ApiRequestOptions extends RequestInit {
  auth?: boolean
}

export async function apiFetch<T>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<T> {
  const { auth = false, headers: customHeaders, ...rest } = options
  const headers = new Headers(customHeaders)

  if (rest.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }

  if (auth) {
    const session = readStorage<AdminSession | null>(STORAGE_KEYS.adminSession, null)
    if (session?.token) {
      headers.set('Authorization', `Bearer ${session.token}`)
    }
  }

  const base = APP_CONFIG.apiBaseUrl.replace(/\/+$/, '')
  const normalizedPath = path.startsWith('/') ? path : `/${path}`
  const response = await fetch(`${base}${normalizedPath}`, {
    ...rest,
    headers,
  })

  if (!response.ok) {
    let message = `Permintaan API gagal (${response.status}).`
    try {
      const payload = (await response.json()) as { error?: string }
      if (payload?.error) message = payload.error
    } catch {
      // Gunakan pesan default jika body bukan JSON
    }
    throw new Error(message)
  }

  return (await response.json()) as T
}
