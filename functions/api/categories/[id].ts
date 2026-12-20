import {
  errorResponse,
  getSql,
  jsonResponse,
  verifyAdminRequest,
  type PagesContext,
} from '../_lib/env'

interface UpdateCategoryBody {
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

/** PUT /api/categories/:id — Khusus admin (otomatis sinkronisasi nama kategori di tabel products) */
export async function onRequestPut(
  context: PagesContext<{ id: string }>,
): Promise<Response> {
  const auth = await verifyAdminRequest(context.request, context.env)
  if (!auth.ok) return auth.response

  const categoryId = context.params.id
  if (!categoryId) {
    return errorResponse('ID kategori tidak valid.', 400)
  }

  let body: UpdateCategoryBody
  try {
    body = (await context.request.json()) as UpdateCategoryBody
  } catch {
    return errorResponse('Format JSON tidak valid.', 400)
  }

  const name = body.name?.trim() ?? ''
  const slug = toSlug(body.slug?.trim() || name)
  const description = body.description?.trim() ?? ''
  const isActive = body.is_active ?? true

  if (!name || !slug) {
    return errorResponse('Nama dan slug kategori wajib diisi.', 400)
  }

  try {
    const sql = getSql(context.env)

    const existingRows = (await sql`
      SELECT id, name FROM categories WHERE id = ${categoryId} LIMIT 1
    `) as Array<{ id: string; name: string }>

    if (existingRows.length === 0) {
      return errorResponse('Kategori tidak ditemukan.', 404)
    }

    const oldName = existingRows[0].name

    const updatedRows = (await sql`
      UPDATE categories
      SET
        name = ${name},
        slug = ${slug},
        description = ${description},
        is_active = ${isActive}
      WHERE id = ${categoryId}
      RETURNING id, name, slug, description, is_active, created_at
    `) as Array<Record<string, unknown>>

    // Jika nama kategori berubah, perbarui referensi teks di tabel products
    if (oldName !== name) {
      await sql`
        UPDATE products
        SET category = ${name}
        WHERE category = ${oldName}
      `
    }

    const countRows = (await sql`
      SELECT COUNT(*)::int AS product_count FROM products WHERE category = ${name}
    `) as Array<{ product_count: number }>

    return jsonResponse({
      ...updatedRows[0],
      product_count: countRows[0]?.product_count ?? 0,
    })
  } catch (err) {
    console.error('PUT /api/categories/:id error:', err)
    const message = err instanceof Error ? err.message : ''
    if (message.includes('duplicate key') || message.includes('unique')) {
      return errorResponse('Nama atau slug kategori sudah digunakan.', 409)
    }
    return errorResponse('Gagal memperbarui kategori.', 500)
  }
}

/** DELETE /api/categories/:id — Khusus admin */
export async function onRequestDelete(
  context: PagesContext<{ id: string }>,
): Promise<Response> {
  const auth = await verifyAdminRequest(context.request, context.env)
  if (!auth.ok) return auth.response

  const categoryId = context.params.id
  if (!categoryId) {
    return errorResponse('ID kategori tidak valid.', 400)
  }

  try {
    const sql = getSql(context.env)

    const existingRows = (await sql`
      SELECT id, name FROM categories WHERE id = ${categoryId} LIMIT 1
    `) as Array<{ id: string; name: string }>

    if (existingRows.length === 0) {
      return errorResponse('Kategori tidak ditemukan.', 404)
    }

    const categoryName = existingRows[0].name
    const usedRows = (await sql`
      SELECT COUNT(*)::int AS count FROM products WHERE category = ${categoryName}
    `) as Array<{ count: number }>

    if ((usedRows[0]?.count ?? 0) > 0) {
      return errorResponse(
        `Kategori masih digunakan oleh ${usedRows[0].count} produk. Ubah kategori produk tersebut terlebih dahulu atau nonaktifkan kategori ini.`,
        409,
      )
    }

    await sql`DELETE FROM categories WHERE id = ${categoryId}`
    return jsonResponse({ deleted: true, id: categoryId })
  } catch (err) {
    console.error('DELETE /api/categories/:id error:', err)
    return errorResponse('Gagal menghapus kategori.', 500)
  }
}
