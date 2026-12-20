import {
  errorResponse,
  getSql,
  jsonResponse,
  makeId,
  verifyAdminRequest,
  type PagesContext,
} from './_lib/env'

interface CategoryRow {
  id: string
  name: string
  slug: string
  description: string
  is_active: boolean
  created_at: string
  product_count?: number
}

interface CreateCategoryBody {
  name?: string
  slug?: string
  description?: string
  is_active?: boolean
}

function toSlug(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

/**
 * GET /api/categories
 * - Publik: hanya kategori aktif
 * - Admin (?include_inactive=true dengan Bearer token): semua kategori + jumlah produk
 */
export async function onRequestGet(context: PagesContext): Promise<Response> {
  try {
    const url = new URL(context.request.url)
    const wantsInactive = url.searchParams.get('include_inactive') === 'true'
    let includeInactive = false

    if (wantsInactive) {
      const auth = await verifyAdminRequest(context.request, context.env)
      if (!auth.ok) return auth.response
      includeInactive = true
    }

    const sql = getSql(context.env)

    const rows = includeInactive
      ? ((await sql`
          SELECT
            c.id, c.name, c.slug, c.description, c.is_active, c.created_at,
            COUNT(p.id)::int AS product_count
          FROM categories c
          LEFT JOIN products p ON p.category = c.name
          GROUP BY c.id
          ORDER BY c.created_at DESC, c.name ASC
        `) as CategoryRow[])
      : ((await sql`
          SELECT id, name, slug, description, is_active, created_at
          FROM categories
          WHERE is_active = TRUE
          ORDER BY name ASC
        `) as CategoryRow[])

    return jsonResponse(rows)
  } catch (err) {
    console.error('GET /api/categories error:', err)
    return errorResponse('Gagal memuat daftar kategori dari database.', 500)
  }
}

/** POST /api/categories — Khusus admin */
export async function onRequestPost(context: PagesContext): Promise<Response> {
  const auth = await verifyAdminRequest(context.request, context.env)
  if (!auth.ok) return auth.response

  let body: CreateCategoryBody
  try {
    body = (await context.request.json()) as CreateCategoryBody
  } catch {
    return errorResponse('Format JSON tidak valid.', 400)
  }

  const name = body.name?.trim() ?? ''
  const slug = toSlug(body.slug?.trim() || name)
  const description = body.description?.trim() ?? ''
  const isActive = body.is_active ?? true

  if (!name) {
    return errorResponse('Nama kategori wajib diisi.', 400)
  }
  if (!slug) {
    return errorResponse('Slug kategori tidak valid.', 400)
  }

  try {
    const sql = getSql(context.env)
    const id = makeId('cat')

    const inserted = (await sql`
      INSERT INTO categories (id, name, slug, description, is_active)
      VALUES (${id}, ${name}, ${slug}, ${description}, ${isActive})
      RETURNING id, name, slug, description, is_active, created_at
    `) as CategoryRow[]

    return jsonResponse({ ...inserted[0], product_count: 0 }, 201)
  } catch (err) {
    console.error('POST /api/categories error:', err)
    const message = err instanceof Error ? err.message : ''
    if (message.includes('duplicate key') || message.includes('unique')) {
      return errorResponse('Nama atau slug kategori sudah digunakan.', 409)
    }
    return errorResponse('Gagal menambahkan kategori baru.', 500)
  }
}
