import {
  errorResponse,
  getSql,
  jsonResponse,
  makeId,
  verifyAdminRequest,
  type PagesContext,
} from './_lib/env'

interface ProductRow {
  id: string
  sku: string
  name: string
  category: string
  description: string
  material: string
  base_price: number
  is_active: boolean
  accent_color: string
  badge: string | null
  created_at: string
}

interface VariantRow {
  id: string
  product_id: string
  size: string
  sku: string
  price_adjustment: number
  is_available: boolean
}

interface VariantInput {
  id?: string
  size?: string
  sku?: string
  price_adjustment?: number
  is_available?: boolean
}

interface CreateProductBody {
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

/**
 * GET /api/products
 * - Publik: hanya mengembalikan produk aktif (is_active = TRUE)
 * - Admin (?include_inactive=true dengan Bearer token valid): semua produk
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

    const products = includeInactive
      ? ((await sql`
          SELECT id, sku, name, category, description, material, base_price,
                 is_active, accent_color, badge, created_at
          FROM products
          ORDER BY created_at DESC, name ASC
        `) as ProductRow[])
      : ((await sql`
          SELECT id, sku, name, category, description, material, base_price,
                 is_active, accent_color, badge, created_at
          FROM products
          WHERE is_active = TRUE
          ORDER BY created_at ASC, name ASC
        `) as ProductRow[])

    const variants = (await sql`
      SELECT id, product_id, size, sku, price_adjustment, is_available
      FROM product_variants
      ORDER BY id ASC
    `) as VariantRow[]

    const variantMap = new Map<string, VariantRow[]>()
    for (const v of variants) {
      const list = variantMap.get(v.product_id) ?? []
      list.push(v)
      variantMap.set(v.product_id, list)
    }

    const result = products.map((product) => ({
      ...product,
      badge: product.badge ?? undefined,
      variants: variantMap.get(product.id) ?? [],
    }))

    return jsonResponse(result)
  } catch (err) {
    console.error('GET /api/products error:', err)
    return errorResponse('Gagal memuat katalog jersey dari database.', 500)
  }
}

/** POST /api/products — Khusus admin untuk menambah produk + varian */
export async function onRequestPost(context: PagesContext): Promise<Response> {
  const auth = await verifyAdminRequest(context.request, context.env)
  if (!auth.ok) return auth.response

  let body: CreateProductBody
  try {
    body = (await context.request.json()) as CreateProductBody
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
    const productId = makeId('prod')

    const insertedProducts = (await sql`
      INSERT INTO products (
        id, sku, name, category, description, material, base_price,
        is_active, accent_color, badge
      )
      VALUES (
        ${productId}, ${sku}, ${name}, ${category}, ${description}, ${material},
        ${basePrice}, ${isActive}, ${accentColor}, ${badge}
      )
      RETURNING *
    `) as ProductRow[]

    const insertedVariants: VariantRow[] = []
    for (const v of rawVariants) {
      const size = v.size?.trim().toUpperCase() ?? ''
      if (!size) continue
      const variantId = makeId('var')
      const variantSku = (v.sku?.trim() || `${sku}-${size}`).toUpperCase()
      const priceAdjustment = Math.round(Number(v.price_adjustment) || 0)
      const isAvailable = v.is_available ?? true

      const rows = (await sql`
        INSERT INTO product_variants (id, product_id, size, sku, price_adjustment, is_available)
        VALUES (${variantId}, ${productId}, ${size}, ${variantSku}, ${priceAdjustment}, ${isAvailable})
        RETURNING *
      `) as VariantRow[]
      if (rows[0]) insertedVariants.push(rows[0])
    }

    const created = insertedProducts[0]
    return jsonResponse(
      {
        ...created,
        badge: created.badge ?? undefined,
        variants: insertedVariants,
      },
      201,
    )
  } catch (err) {
    console.error('POST /api/products error:', err)
    const message = err instanceof Error ? err.message : ''
    if (message.includes('duplicate key') || message.includes('unique')) {
      return errorResponse('SKU produk atau varian sudah digunakan.', 409)
    }
    return errorResponse('Gagal menambahkan produk baru.', 500)
  }
}
