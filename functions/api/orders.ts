import {
  errorResponse,
  getSql,
  getYearMonthPrefix,
  jsonResponse,
  makeId,
  nextSequenceCode,
  verifyAdminRequest,
  type PagesContext,
} from './_lib/env'

const BULK_DISCOUNT_THRESHOLD = 12
const BULK_DISCOUNT_RATE = 0.05

interface OrderRow {
  id: string
  order_code: string
  customer_name: string
  customer_phone: string
  shipping_address: string
  notes: string | null
  status: string
  total_qty: number
  subtotal: number
  estimated_discount: number
  estimated_shipping: number
  grand_total: number
  invoice_id: string | null
  invoice_number: string | null
  created_at: string
  updated_at: string
}

interface OrderItemRow {
  id: string
  order_id: string
  product_id: string
  variant_id: string
  product_name: string
  size: string
  unit_price: number
  qty: number
  subtotal: number
  custom_note: string | null
}

interface CreateOrderBody {
  customer_name?: string
  customer_phone?: string
  shipping_address?: string
  notes?: string
  status?: 'DRAFT' | 'PENDING_REVIEW'
  items?: Array<{
    product_id: string
    variant_id: string
    qty: number
    custom_note?: string
  }>
}

/** GET /api/orders — Khusus admin untuk melihat pesanan masuk */
export async function onRequestGet(context: PagesContext): Promise<Response> {
  const auth = await verifyAdminRequest(context.request, context.env)
  if (!auth.ok) return auth.response

  try {
    const sql = getSql(context.env)

    const orders = (await sql`
      SELECT id, order_code, customer_name, customer_phone, shipping_address,
             notes, status, total_qty, subtotal, estimated_discount,
             estimated_shipping, grand_total, invoice_id, invoice_number,
             created_at, updated_at
      FROM orders
      ORDER BY created_at DESC
    `) as OrderRow[]

    const items = (await sql`
      SELECT id, order_id, product_id, variant_id, product_name, size,
             unit_price, qty, subtotal, custom_note
      FROM order_items
      ORDER BY id ASC
    `) as OrderItemRow[]

    const itemMap = new Map<string, OrderItemRow[]>()
    for (const item of items) {
      const list = itemMap.get(item.order_id) ?? []
      list.push(item)
      itemMap.set(item.order_id, list)
    }

    const result = orders.map((order) => ({
      ...order,
      notes: order.notes ?? undefined,
      invoice_id: order.invoice_id ?? undefined,
      invoice_number: order.invoice_number ?? undefined,
      items: (itemMap.get(order.id) ?? []).map((i) => ({
        ...i,
        custom_note: i.custom_note ?? undefined,
      })),
    }))

    return jsonResponse(result)
  } catch (err) {
    console.error('GET /api/orders error:', err)
    return errorResponse('Gagal memuat daftar pesanan dari database.', 500)
  }
}

/** POST /api/orders — Publik (tanpa login) untuk submit pesanan konsumen */
export async function onRequestPost(context: PagesContext): Promise<Response> {
  let body: CreateOrderBody
  try {
    body = (await context.request.json()) as CreateOrderBody
  } catch {
    return errorResponse('Format JSON tidak valid.', 400)
  }

  const customerName = body.customer_name?.trim() ?? ''
  const customerPhone = body.customer_phone?.trim() ?? ''
  const shippingAddress = body.shipping_address?.trim() ?? ''
  const notes = body.notes?.trim() || null
  const status = body.status === 'DRAFT' ? 'DRAFT' : 'PENDING_REVIEW'
  const rawItems = Array.isArray(body.items) ? body.items : []

  if (!customerName || !customerPhone || !shippingAddress) {
    return errorResponse('Nama, nomor kontak, dan alamat pengiriman wajib diisi.', 400)
  }
  if (rawItems.length === 0) {
    return errorResponse('Pesanan minimal harus memiliki 1 item jersey.', 400)
  }

  try {
    const sql = getSql(context.env)

    // Ambil harga resmi dari database agar harga tidak bisa dimanipulasi dari klien
    const catalogRows = (await sql`
      SELECT
        p.id AS product_id,
        p.name AS product_name,
        p.base_price,
        v.id AS variant_id,
        v.size,
        v.price_adjustment
      FROM products p
      INNER JOIN product_variants v ON v.product_id = p.id
      WHERE p.is_active = TRUE AND v.is_available = TRUE
    `) as Array<{
      product_id: string
      product_name: string
      base_price: number
      variant_id: string
      size: string
      price_adjustment: number
    }>

    const catalogMap = new Map(
      catalogRows.map((row) => [`${row.product_id}:${row.variant_id}`, row]),
    )

    const orderId = makeId('ord')
    const preparedItems: Array<{
      id: string
      order_id: string
      product_id: string
      variant_id: string
      product_name: string
      size: string
      unit_price: number
      qty: number
      subtotal: number
      custom_note: string | null
    }> = []

    for (const raw of rawItems) {
      const lookup = catalogMap.get(`${raw.product_id}:${raw.variant_id}`)
      if (!lookup) {
        return errorResponse('Salah satu produk/ukuran tidak ditemukan atau tidak tersedia.', 400)
      }
      const qty = Math.floor(Number(raw.qty))
      if (!Number.isFinite(qty) || qty < 1) {
        return errorResponse('Jumlah (qty) minimal 1 pcs.', 400)
      }
      const unitPrice = lookup.base_price + lookup.price_adjustment
      preparedItems.push({
        id: makeId('item'),
        order_id: orderId,
        product_id: lookup.product_id,
        variant_id: lookup.variant_id,
        product_name: lookup.product_name,
        size: lookup.size,
        unit_price: unitPrice,
        qty,
        subtotal: unitPrice * qty,
        custom_note: raw.custom_note?.trim() || null,
      })
    }

    const ymPrefix = `ORD-${getYearMonthPrefix()}-%`
    const existingCodesRows = (await sql`
      SELECT order_code FROM orders WHERE order_code LIKE ${ymPrefix}
    `) as Array<{ order_code: string }>

    const orderCode = nextSequenceCode(
      'ORD',
      existingCodesRows.map((r) => r.order_code),
    )

    const totalQty = preparedItems.reduce((sum, item) => sum + item.qty, 0)
    const subtotal = preparedItems.reduce((sum, item) => sum + item.subtotal, 0)
    const estimatedDiscount =
      totalQty >= BULK_DISCOUNT_THRESHOLD ? Math.round(subtotal * BULK_DISCOUNT_RATE) : 0
    const estimatedShipping = 0
    const grandTotal = Math.max(0, subtotal - estimatedDiscount + estimatedShipping)

    const insertedOrders = (await sql`
      INSERT INTO orders (
        id, order_code, customer_name, customer_phone, shipping_address,
        notes, status, total_qty, subtotal, estimated_discount,
        estimated_shipping, grand_total
      )
      VALUES (
        ${orderId}, ${orderCode}, ${customerName}, ${customerPhone}, ${shippingAddress},
        ${notes}, ${status}, ${totalQty}, ${subtotal}, ${estimatedDiscount},
        ${estimatedShipping}, ${grandTotal}
      )
      RETURNING *
    `) as OrderRow[]

    for (const item of preparedItems) {
      await sql`
        INSERT INTO order_items (
          id, order_id, product_id, variant_id, product_name, size,
          unit_price, qty, subtotal, custom_note
        )
        VALUES (
          ${item.id}, ${item.order_id}, ${item.product_id}, ${item.variant_id},
          ${item.product_name}, ${item.size}, ${item.unit_price}, ${item.qty},
          ${item.subtotal}, ${item.custom_note}
        )
      `
    }

    const createdOrder = insertedOrders[0]
    return jsonResponse(
      {
        ...createdOrder,
        notes: createdOrder.notes ?? undefined,
        invoice_id: createdOrder.invoice_id ?? undefined,
        invoice_number: createdOrder.invoice_number ?? undefined,
        items: preparedItems.map((i) => ({
          ...i,
          custom_note: i.custom_note ?? undefined,
        })),
      },
      201,
    )
  } catch (err) {
    console.error('POST /api/orders error:', err)
    return errorResponse('Gagal menyimpan pesanan ke database.', 500)
  }
}
