import {
  createAdminToken,
  errorResponse,
  jsonResponse,
  type PagesContext,
} from '../_lib/env'

interface LoginBody {
  email?: string
  password?: string
}

export async function onRequestPost(context: PagesContext): Promise<Response> {
  const { request, env } = context

  if (!env.ADMIN_EMAIL || !env.ADMIN_PASSWORD || !env.ADMIN_TOKEN_SECRET) {
    return errorResponse(
      'Konfigurasi ADMIN_EMAIL / ADMIN_PASSWORD / ADMIN_TOKEN_SECRET belum lengkap di server.',
      500,
    )
  }

  let body: LoginBody
  try {
    body = (await request.json()) as LoginBody
  } catch {
    return errorResponse('Format JSON tidak valid.', 400)
  }

  const email = body.email?.trim().toLowerCase() ?? ''
  const password = body.password ?? ''

  if (email !== env.ADMIN_EMAIL.trim().toLowerCase() || password !== env.ADMIN_PASSWORD) {
    return errorResponse('Email atau kata sandi admin salah.', 401)
  }

  const token = await createAdminToken(email, env.ADMIN_TOKEN_SECRET)

  return jsonResponse({
    user: {
      id: 'adm_neon_01',
      email,
      name: 'Admin GarudaKit',
      role: 'ADMIN',
    },
    token,
    logged_in_at: new Date().toISOString(),
  })
}
