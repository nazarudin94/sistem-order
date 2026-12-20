import { errorResponse, getSql, jsonResponse, type PagesContext } from './_lib/env'

function maskPhone(phone: string): string {
  const digits = phone.trim()
  if (digits.length <= 6) return digits
  return `${digits.slice(0, 4)}****${digits.slice(-3)}`
}

/**
 * GET /api/track?code=ORD-YYYYMM-XXXX atau INV-YYYYMM-XXXX
 * Publik (tanpa login): konsumen dapat melacak status pesanan & invoice miliknya.
 */
export async function onRequestGet(context: PagesContext): Promise<Response> {
  const url = new URL(context.request.url)
  const rawCode = url.searchParams.get('code')?.trim().toUpperCase() ?? ''

  if (!rawCode) {
    return errorResponse('Masukkan kode pesanan (ORD-...) atau nomor invoice (INV-...).', 400)
  }

  try {
    const sql = getSql(context.env)

    // Cari berdasarkan invoice_number terlebih dahulu jika kode diawali INV-
    let invoiceRows = (await sql`
      SELECT id, invoice_number, order_id, order_code, customer_name,
             customer_phone, items_snapshot, total_qty, subtotal,
             discount_amount, shipping_cost, grand_total, dp_amount, status,
             issue_date::text AS issue_date, due_date::text AS due_date,
             payment_notes, updated_at
      FROM invoices
      WHERE UPPER(invoice_number) = ${rawCode} OR UPPER(order_code) = ${rawCode}
      LIMIT 1
    `) as Array<Record<string, unknown>>

    let orderRows: Array<Record<string, unknown>> = []
    if (invoiceRows.length > 0) {
      orderRows = (await sql`
        SELECT id, order_code, customer_name, customer_phone, status,
               total_qty, subtotal, estimated_discount, estimated_shipping,
               grand_total, invoice_number, created_at, updated_at
        FROM orders
        WHERE id = ${String(invoiceRows[0].order_id)}
        LIMIT 1
      `) as Array<Record<string, unknown>>
    } else {
      orderRows = (await sql`
        SELECT id, order_code, customer_name, customer_phone, status,
               total_qty, subtotal, estimated_discount, estimated_shipping,
               grand_total, invoice_number, created_at, updated_at
        FROM orders
        WHERE UPPER(order_code) = ${rawCode}
        LIMIT 1
      `) as Array<Record<string, unknown>>
    }

    if (orderRows.length === 0 && invoiceRows.length === 0) {
      return errorResponse(
        `Pesanan atau invoice dengan kode "${rawCode}" tidak ditemukan.`,
        404,
      )
    }

    const order = orderRows[0] ?? null
    const invoice = invoiceRows[0] ?? null

    let items: Array<Record<string, unknown>> = []
    if (order) {
      items = (await sql`
        SELECT id, product_name, size, unit_price, qty, subtotal, custom_note
        FROM order_items
        WHERE order_id = ${String(order.id)}
        ORDER BY id ASC
      `) as Array<Record<string, unknown>>
    }

    return jsonResponse({
      order: order
        ? {
            order_code: order.order_code,
            customer_name: order.customer_name,
            customer_phone_masked: maskPhone(String(order.customer_phone ?? '')),
            status: order.status,
            total_qty: order.total_qty,
            subtotal: order.subtotal,
            estimated_discount: order.estimated_discount,
            grand_total: order.grand_total,
            invoice_number: order.invoice_number ?? undefined,
            created_at: order.created_at,
            items: items.map((i) => ({
              ...i,
              custom_note: i.custom_note ?? undefined,
            })),
          }
        : null,
      invoice: invoice
        ? {
            invoice_number: invoice.invoice_number,
            order_code: invoice.order_code,
            customer_name: invoice.customer_name,
            customer_phone_masked: maskPhone(String(invoice.customer_phone ?? '')),
            status: invoice.status,
            issue_date: invoice.issue_date,
            due_date: invoice.due_date,
            total_qty: invoice.total_qty,
            subtotal: invoice.subtotal,
            discount_amount: invoice.discount_amount,
            shipping_cost: invoice.shipping_cost,
            grand_total: invoice.grand_total,
            dp_amount: Number(invoice.dp_amount ?? 0),
            payment_notes: invoice.payment_notes ?? undefined,
            items_snapshot: invoice.items_snapshot,
          }
        : null,
    })
  } catch (err) {
    console.error('GET /api/track error:', err)
    return errorResponse('Gagal mencari status pesanan/invoice.', 500)
  }
}
