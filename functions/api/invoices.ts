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

const ALLOWED_INVOICE_STATUSES = new Set(['DRAFT', 'ISSUED', 'PARTIAL', 'PAID', 'VOID'])

interface SaveInvoiceBody {
  order_id?: string
  due_date?: string
  discount_amount?: number
  shipping_cost?: number
  dp_amount?: number
  status?: string
  payment_notes?: string
  items_override?: Array<{
    id: string
    unit_price: number
  }>
}

function applyPriceOverrides(
  items: Array<Record<string, unknown>>,
  overrides: Map<string, number>,
) {
  return items.map((i) => {
    const id = String(i.id)
    const qty = Math.max(1, Math.floor(Number(i.qty) || 1))
    const baseUnitPrice = Math.max(0, Math.round(Number(i.unit_price) || 0))
    const unitPrice = overrides.has(id) ? overrides.get(id)! : baseUnitPrice
    return {
      id,
      product_id: i.product_id,
      variant_id: i.variant_id,
      product_name: i.product_name,
      size: i.size,
      unit_price: unitPrice,
      qty,
      subtotal: unitPrice * qty,
      custom_note: i.custom_note ?? undefined,
    }
  })
}

/** GET /api/invoices — Khusus admin */
export async function onRequestGet(context: PagesContext): Promise<Response> {
  const auth = await verifyAdminRequest(context.request, context.env)
  if (!auth.ok) return auth.response

  try {
    const sql = getSql(context.env)
    const rows = (await sql`
      SELECT id, invoice_number, order_id, order_code, customer_name,
             customer_phone, shipping_address, order_notes, items_snapshot,
             total_qty, subtotal, discount_amount, shipping_cost, grand_total,
             dp_amount, status, issue_date::text AS issue_date,
             due_date::text AS due_date, payment_notes, created_at, updated_at
      FROM invoices
      ORDER BY created_at DESC
    `) as Array<Record<string, unknown>>

    return jsonResponse(
      rows.map((inv) => ({
        ...inv,
        order_notes: inv.order_notes ?? undefined,
        payment_notes: inv.payment_notes ?? undefined,
      })),
    )
  } catch (err) {
    console.error('GET /api/invoices error:', err)
    return errorResponse('Gagal memuat daftar invoice.', 500)
  }
}

/** POST /api/invoices — Buat atau perbarui invoice dengan snapshot item permanen */
export async function onRequestPost(context: PagesContext): Promise<Response> {
  const auth = await verifyAdminRequest(context.request, context.env)
  if (!auth.ok) return auth.response

  let body: SaveInvoiceBody
  try {
    body = (await context.request.json()) as SaveInvoiceBody
  } catch {
    return errorResponse('Format JSON tidak valid.', 400)
  }

  const orderId = body.order_id?.trim() ?? ''
  const dueDate = body.due_date?.trim() ?? ''
  const status = body.status ?? 'ISSUED'
  const discountAmount = Math.max(0, Math.round(Number(body.discount_amount) || 0))
  const shippingCost = Math.max(0, Math.round(Number(body.shipping_cost) || 0))
  const rawDpAmount = Math.max(0, Math.round(Number(body.dp_amount) || 0))
  const paymentNotes = body.payment_notes?.trim() || null
  const overrideMap = new Map<string, number>()
  if (Array.isArray(body.items_override)) {
    for (const row of body.items_override) {
      if (row && typeof row.id === 'string') {
        const price = Math.max(0, Math.round(Number(row.unit_price) || 0))
        overrideMap.set(row.id, price)
      }
    }
  }

  if (!orderId || !dueDate) {
    return errorResponse('order_id dan due_date wajib diisi.', 400)
  }
  if (!ALLOWED_INVOICE_STATUSES.has(status)) {
    return errorResponse('Status invoice tidak valid.', 400)
  }

  try {
    const sql = getSql(context.env)

    const orderRows = (await sql`
      SELECT * FROM orders WHERE id = ${orderId} LIMIT 1
    `) as Array<Record<string, unknown>>

    if (orderRows.length === 0) {
      return errorResponse('Pesanan tidak ditemukan.', 404)
    }
    const order = orderRows[0]

    const existingInvoiceRows = (await sql`
      SELECT * FROM invoices WHERE order_id = ${orderId} LIMIT 1
    `) as Array<Record<string, unknown>>

    let invoiceRecord: Record<string, unknown>

    if (existingInvoiceRows.length > 0) {
      // Update invoice yang sudah ada, termasuk jika admin menyesuaikan harga satuan per item
      const current = existingInvoiceRows[0]
      const currentItems = Array.isArray(current.items_snapshot)
        ? (current.items_snapshot as Array<Record<string, unknown>>)
        : []
      const updatedSnapshot = applyPriceOverrides(currentItems, overrideMap)
      const currentSubtotal = updatedSnapshot.reduce((sum, item) => sum + item.subtotal, 0)
      const grandTotal = Math.max(0, currentSubtotal - discountAmount + shippingCost)
      const dpAmount = Math.min(grandTotal, rawDpAmount)
      const snapshotJson = JSON.stringify(updatedSnapshot)

      const updatedRows = (await sql`
        UPDATE invoices
        SET
          items_snapshot = ${snapshotJson}::jsonb,
          subtotal = ${currentSubtotal},
          due_date = ${dueDate}::date,
          discount_amount = ${discountAmount},
          shipping_cost = ${shippingCost},
          grand_total = ${grandTotal},
          dp_amount = ${dpAmount},
          status = ${status},
          payment_notes = ${paymentNotes},
          updated_at = NOW()
        WHERE id = ${String(current.id)}
        RETURNING id, invoice_number, order_id, order_code, customer_name,
                  customer_phone, shipping_address, order_notes, items_snapshot,
                  total_qty, subtotal, discount_amount, shipping_cost, grand_total,
                  dp_amount, status, issue_date::text AS issue_date,
                  due_date::text AS due_date, payment_notes, created_at, updated_at
      `) as Array<Record<string, unknown>>
      invoiceRecord = updatedRows[0]
    } else {
      // Buat invoice baru dengan snapshot permanen dari order_items (beserta harga custom admin)
      const items = (await sql`
        SELECT id, product_id, variant_id, product_name, size,
               unit_price, qty, subtotal, custom_note
        FROM order_items
        WHERE order_id = ${orderId}
        ORDER BY id ASC
      `) as Array<Record<string, unknown>>

      const ymPrefix = `INV-${getYearMonthPrefix()}-%`
      const existingNums = (await sql`
        SELECT invoice_number FROM invoices WHERE invoice_number LIKE ${ymPrefix}
      `) as Array<{ invoice_number: string }>

      const invoiceId = makeId('inv')
      const invoiceNumber = nextSequenceCode(
        'INV',
        existingNums.map((r) => r.invoice_number),
      )

      const preparedSnapshot = applyPriceOverrides(items, overrideMap)
      const subtotal = preparedSnapshot.reduce((sum, item) => sum + item.subtotal, 0)
      const grandTotal = Math.max(0, subtotal - discountAmount + shippingCost)
      const dpAmount = Math.min(grandTotal, rawDpAmount)
      const snapshotJson = JSON.stringify(preparedSnapshot)

      const insertedRows = (await sql`
        INSERT INTO invoices (
          id, invoice_number, order_id, order_code, customer_name,
          customer_phone, shipping_address, order_notes, items_snapshot,
          total_qty, subtotal, discount_amount, shipping_cost, grand_total,
          dp_amount, status, issue_date, due_date, payment_notes
        )
        VALUES (
          ${invoiceId}, ${invoiceNumber}, ${orderId}, ${String(order.order_code)},
          ${String(order.customer_name)}, ${String(order.customer_phone)},
          ${String(order.shipping_address)}, ${order.notes ? String(order.notes) : null},
          ${snapshotJson}::jsonb, ${Number(order.total_qty)}, ${subtotal},
          ${discountAmount}, ${shippingCost}, ${grandTotal}, ${dpAmount}, ${status},
          CURRENT_DATE, ${dueDate}::date, ${paymentNotes}
        )
        RETURNING id, invoice_number, order_id, order_code, customer_name,
                  customer_phone, shipping_address, order_notes, items_snapshot,
                  total_qty, subtotal, discount_amount, shipping_cost, grand_total,
                  dp_amount, status, issue_date::text AS issue_date,
                  due_date::text AS due_date, payment_notes, created_at, updated_at
      `) as Array<Record<string, unknown>>
      invoiceRecord = insertedRows[0]
    }

    // Ubah status order menjadi INVOICED
    const updatedOrderRows = (await sql`
      UPDATE orders
      SET
        status = 'INVOICED',
        invoice_id = ${String(invoiceRecord.id)},
        invoice_number = ${String(invoiceRecord.invoice_number)},
        updated_at = NOW()
      WHERE id = ${orderId}
      RETURNING *
    `) as Array<Record<string, unknown>>

    const orderItems = (await sql`
      SELECT id, order_id, product_id, variant_id, product_name, size,
             unit_price, qty, subtotal, custom_note
      FROM order_items
      WHERE order_id = ${orderId}
      ORDER BY id ASC
    `) as Array<Record<string, unknown>>

    const updatedOrder = updatedOrderRows[0]

    return jsonResponse({
      invoice: {
        ...invoiceRecord,
        order_notes: invoiceRecord.order_notes ?? undefined,
        payment_notes: invoiceRecord.payment_notes ?? undefined,
      },
      updatedOrder: {
        ...updatedOrder,
        notes: updatedOrder.notes ?? undefined,
        invoice_id: updatedOrder.invoice_id ?? undefined,
        invoice_number: updatedOrder.invoice_number ?? undefined,
        items: orderItems.map((i) => ({
          ...i,
          custom_note: i.custom_note ?? undefined,
        })),
      },
    })
  } catch (err) {
    console.error('POST /api/invoices error:', err)
    return errorResponse('Gagal menyimpan invoice ke database.', 500)
  }
}
