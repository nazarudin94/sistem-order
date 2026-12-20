import {
  errorResponse,
  getSql,
  jsonResponse,
  verifyAdminRequest,
  type PagesContext,
} from '../_lib/env'

const ALLOWED_STATUSES = new Set(['DRAFT', 'PENDING_REVIEW', 'INVOICED', 'CANCELLED'])

interface PatchOrderBody {
  status?: string
  invoice_id?: string
  invoice_number?: string
}

export async function onRequestPatch(
  context: PagesContext<{ id: string }>,
): Promise<Response> {
  const auth = await verifyAdminRequest(context.request, context.env)
  if (!auth.ok) return auth.response

  const orderId = context.params.id
  if (!orderId) {
    return errorResponse('ID pesanan tidak valid.', 400)
  }

  let body: PatchOrderBody
  try {
    body = (await context.request.json()) as PatchOrderBody
  } catch {
    return errorResponse('Format JSON tidak valid.', 400)
  }

  if (!body.status || !ALLOWED_STATUSES.has(body.status)) {
    return errorResponse('Status pesanan tidak valid.', 400)
  }

  try {
    const sql = getSql(context.env)

    const updated = await sql`
      UPDATE orders
      SET
        status = ${body.status},
        invoice_id = COALESCE(${body.invoice_id ?? null}, invoice_id),
        invoice_number = COALESCE(${body.invoice_number ?? null}, invoice_number),
        updated_at = NOW()
      WHERE id = ${orderId}
      RETURNING *
    `

    if (!Array.isArray(updated) || updated.length === 0) {
      return errorResponse('Pesanan tidak ditemukan.', 404)
    }

    const items = await sql`
      SELECT id, order_id, product_id, variant_id, product_name, size,
             unit_price, qty, subtotal, custom_note
      FROM order_items
      WHERE order_id = ${orderId}
      ORDER BY id ASC
    `

    const order = updated[0] as Record<string, unknown>
    return jsonResponse({
      ...order,
      notes: order.notes ?? undefined,
      invoice_id: order.invoice_id ?? undefined,
      invoice_number: order.invoice_number ?? undefined,
      items: (items as Array<Record<string, unknown>>).map((i) => ({
        ...i,
        custom_note: i.custom_note ?? undefined,
      })),
    })
  } catch (err) {
    console.error('PATCH /api/orders/:id error:', err)
    return errorResponse('Gagal memperbarui status pesanan.', 500)
  }
}
