import {
  errorResponse,
  getSql,
  jsonResponse,
  makeId,
  verifyAdminRequest,
  type PagesContext,
} from '../_lib/env'

interface VariantInput {
  id?: string
  size?: string
  sku?: string
  price_adjustment?: number
  is_available?: boolean
}

interface UpdateProductBody {
  sku?: string
  name?: string
  category?: string
  description?: string
  material?: string
  base_price?: number
  is_active?: boolean
  accent_color?: string
  badge?: string
  variants?: VariantInput[]
}

/** PUT /api/products/:id — Khusus admin untuk memperbarui produk & varian */
export async function onRequestPut(
  context: PagesContext<{ id: string }>,
): Promise<Response> {
  const auth = await verifyAdminRequest(context.request, context.env)
  if (!auth.ok) return auth.response

  const productId = context.params.id
  if (!productId) {
    return errorResponse('ID produk tidak valid.', 400)
  }

  let body: UpdateProductBody
  try {
    body = (await context.request.json()) as UpdateProductBody
  } catch {
    return errorResponse('Format JSON tidak valid.', 400)
  }

  const sku = body.sku?.trim().toUpperCase() ?? ''
  const name = body.name?.trim() ?? ''
  const category = body.category?.trim() ?? ''
  const description = body.description?.trim() ?? ''
  const material = body.material?.trim() ?? ''
  const basePrice = Math.round(Number(body.base_price))
  const isActive = body.is_active ?? true
  const accentColor = body.accent_color?.trim() || '#059669'
  const badge = body.badge?.trim() || null
  const rawVariants = Array.isArray(body.variants) ? body.variants : []

  if (!sku || !name || !category) {
    return errorResponse('SKU, nama produk, dan kategori wajib diisi.', 400)
  }
  if (!Number.isFinite(basePrice) || basePrice < 0) {
    return errorResponse('Harga dasar tidak valid.', 400)
  }
  if (rawVariants.length === 0) {
    return errorResponse('Tambahkan minimal 1 ukuran/varian.', 400)
  }

  try {
    const sql = getSql(context.env)

    const updatedProducts = (await sql`
      UPDATE products
      SET
        sku = ${sku},
        name = ${name},
        category = ${category},
        description = ${description},
        material = ${material},
        base_price = ${basePrice},
        is_active = ${isActive},
        accent_color = ${accentColor},
        badge = ${badge}
      WHERE id = ${productId}
      RETURNING *
    `) as Array<Record<string, unknown>>

    if (updatedProducts.length === 0) {
      return errorResponse('Produk tidak ditemukan.', 404)
    }

    const existingVariants = (await sql`
      SELECT id FROM product_variants WHERE product_id = ${productId}
    `) as Array<{ id: string }>
    const existingIds = new Set(existingVariants.map((v) => v.id))
    const keptIds = new Set<string>()

    for (const v of rawVariants) {
      const size = v.size?.trim().toUpperCase() ?? ''
      if (!size) continue
      const variantSku = (v.sku?.trim() || `${sku}-${size}`).toUpperCase()
      const priceAdjustment = Math.round(Number(v.price_adjustment) || 0)
      const isAvailable = v.is_available ?? true

      if (v.id && existingIds.has(v.id)) {
        await sql`
          UPDATE product_variants
          SET
            size = ${size},
            sku = ${variantSku},
            price_adjustment = ${priceAdjustment},
            is_available = ${isAvailable}
          WHERE id = ${v.id} AND product_id = ${productId}
        `
        keptIds.add(v.id)
      } else {
        const newId = makeId('var')
        await sql`
          INSERT INTO product_variants (id, product_id, size, sku, price_adjustment, is_available)
          VALUES (${newId}, ${productId}, ${size}, ${variantSku}, ${priceAdjustment}, ${isAvailable})
        `
        keptIds.add(newId)
      }
    }

    // Hapus varian yang dibuang hanya jika belum dipakai di order_items;
    // jika sudah pernah dipesan, nonaktifkan saja agar riwayat pesanan tetap aman.
    for (const oldId of existingIds) {
      if (keptIds.has(oldId)) continue
      const usedRows = (await sql`
        SELECT 1 FROM order_items WHERE variant_id = ${oldId} LIMIT 1
      `) as Array<Record<string, unknown>>
      if (usedRows.length > 0) {
        await sql`UPDATE product_variants SET is_available = FALSE WHERE id = ${oldId}`
      } else {
        await sql`DELETE FROM product_variants WHERE id = ${oldId}`
      }
    }

    const finalVariants = await sql`
      SELECT id, product_id, size, sku, price_adjustment, is_available
      FROM product_variants
      WHERE product_id = ${productId}
      ORDER BY id ASC
    `

    const product = updatedProducts[0]
    return jsonResponse({
      ...product,
      badge: product.badge ?? undefined,
      variants: finalVariants,
    })
  } catch (err) {
    console.error('PUT /api/products/:id error:', err)
    const message = err instanceof Error ? err.message : ''
    if (message.includes('duplicate key') || message.includes('unique')) {
      return errorResponse('SKU produk atau varian sudah digunakan.', 409)
    }
    return errorResponse('Gagal memperbarui produk.', 500)
  }
}

/** DELETE /api/products/:id — Khusus admin untuk menghapus produk */
export async function onRequestDelete(
  context: PagesContext<{ id: string }>,
): Promise<Response> {
  const auth = await verifyAdminRequest(context.request, context.env)
  if (!auth.ok) return auth.response

  const productId = context.params.id
  if (!productId) {
    return errorResponse('ID produk tidak valid.', 400)
  }

  try {
    const sql = getSql(context.env)

    const usedInOrders = (await sql`
      SELECT 1 FROM order_items WHERE product_id = ${productId} LIMIT 1
    `) as Array<Record<string, unknown>>

    if (usedInOrders.length > 0) {
      return errorResponse(
        'Produk sudah pernah dipesan sehingga tidak dapat dihapus permanen. Nonaktifkan status produk agar tidak tampil di halaman pemesanan.',
        409,
      )
    }

    const deleted = (await sql`
      DELETE FROM products WHERE id = ${productId} RETURNING id
    `) as Array<{ id: string }>

    if (deleted.length === 0) {
      return errorResponse('Produk tidak ditemukan.', 404)
    }

    return jsonResponse({ deleted: true, id: productId })
  } catch (err) {
    console.error('DELETE /api/products/:id error:', err)
    return errorResponse('Gagal menghapus produk.', 500)
  }
}
