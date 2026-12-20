import { errorResponse, getSql, jsonResponse, type PagesContext } from './_lib/env'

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

export async function onRequestGet(context: PagesContext): Promise<Response> {
  try {
    const sql = getSql(context.env)

    const products = (await sql`
      SELECT id, sku, name, category, description, material, base_price,
             is_active, accent_color, badge, created_at
      FROM products
      WHERE is_active = TRUE
      ORDER BY created_at ASC, name ASC
    `) as ProductRow[]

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
