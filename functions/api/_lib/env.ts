import { neon } from '@neondatabase/serverless'

export interface Env {
  DATABASE_URL: string
  ADMIN_EMAIL: string
  ADMIN_PASSWORD: string
  ADMIN_TOKEN_SECRET: string
}

export interface PagesContext<P extends Record<string, string> = Record<string, string>> {
  request: Request
  env: Env
  params: P
}

export function getSql(env: Env) {
  if (!env.DATABASE_URL) {
    throw new Error('DATABASE_URL belum dikonfigurasi pada environment backend.')
  }
  return neon(env.DATABASE_URL)
}

export function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  })
}

export function errorResponse(message: string, status = 400): Response {
  return jsonResponse({ error: message }, status)
}

export function makeId(prefix: string): string {
  return `${prefix}_${crypto.randomUUID().replace(/-/g, '').slice(0, 12)}`
}

export function getYearMonthPrefix(date = new Date()): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  return `${year}${month}`
}

export function nextSequenceCode(
  prefix: 'ORD' | 'INV',
  existingCodes: string[],
  date = new Date(),
): string {
  const ym = getYearMonthPrefix(date)
  const pattern = new RegExp(`^${prefix}-${ym}-(\\d+)$`)
  let maxSeq = 0

  for (const code of existingCodes) {
    const match = code.match(pattern)
    if (match) {
      const seq = Number.parseInt(match[1], 10)
      if (!Number.isNaN(seq) && seq > maxSeq) {
        maxSeq = seq
      }
    }
  }

  return `${prefix}-${ym}-${String(maxSeq + 1).padStart(4, '0')}`
}

async function hmacSign(payload: string, secret: string): Promise<string> {
  const encoder = new TextEncoder()
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  )
  const signature = await crypto.subtle.sign('HMAC', key, encoder.encode(payload))
  return btoa(String.fromCharCode(...new Uint8Array(signature)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '')
}

function toBase64Url(input: string): string {
  return btoa(input).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function fromBase64Url(input: string): string {
  const padded = input.replace(/-/g, '+').replace(/_/g, '/')
  return atob(padded.padEnd(padded.length + ((4 - (padded.length % 4)) % 4), '='))
}

export async function createAdminToken(email: string, secret: string): Promise<string> {
  const payload = JSON.stringify({
    email,
    role: 'ADMIN',
    exp: Date.now() + 1000 * 60 * 60 * 24, // Berlaku 24 jam
  })
  const encoded = toBase64Url(payload)
  const sig = await hmacSign(encoded, secret)
  return `${encoded}.${sig}`
}

export async function verifyAdminRequest(
  request: Request,
  env: Env,
): Promise<{ ok: true; email: string } | { ok: false; response: Response }> {
  const authHeader = request.headers.get('Authorization') ?? ''
  if (!authHeader.startsWith('Bearer ')) {
    return { ok: false, response: errorResponse('Akses ditolak. Silakan login admin.', 401) }
  }

  if (!env.ADMIN_TOKEN_SECRET) {
    return {
      ok: false,
      response: errorResponse('ADMIN_TOKEN_SECRET belum dikonfigurasi di server.', 500),
    }
  }

  const token = authHeader.slice(7).trim()
  const parts = token.split('.')
  if (parts.length !== 2) {
    return { ok: false, response: errorResponse('Token tidak valid.', 401) }
  }

  const [encoded, signature] = parts
  const expectedSig = await hmacSign(encoded, env.ADMIN_TOKEN_SECRET)
  if (signature !== expectedSig) {
    return { ok: false, response: errorResponse('Token tidak valid.', 401) }
  }

  try {
    const parsed = JSON.parse(fromBase64Url(encoded)) as {
      email?: string
      role?: string
      exp?: number
    }
    if (!parsed.exp || Date.now() > parsed.exp || parsed.role !== 'ADMIN' || !parsed.email) {
      return { ok: false, response: errorResponse('Sesi admin telah berakhir.', 401) }
    }
    return { ok: true, email: parsed.email }
  } catch {
    return { ok: false, response: errorResponse('Token rusak.', 401) }
  }
}
