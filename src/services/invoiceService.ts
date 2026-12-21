import { USE_REMOTE_API } from '../config/env'
import { SEED_INVOICES } from '../data/seed'
import type { Invoice, InvoiceItemSnapshot, SaveInvoiceInput } from '../types/invoice'
import type { Order } from '../types/order'
import { generateDocumentCode, generateLocalId, toDateInputValue } from '../utils/format'
import { calculateInvoiceGrandTotal } from '../utils/pricing'
import { apiFetch } from './apiClient'
import { orderService } from './orderService'
import { readStorage, STORAGE_KEYS, writeStorage } from './storage'

function loadLocalInvoices(): Invoice[] {
  const existing = readStorage<Invoice[] | null>(STORAGE_KEYS.invoices, null)
  if (existing && Array.isArray(existing)) {
    return existing
  }
  writeStorage(STORAGE_KEYS.invoices, SEED_INVOICES)
  return [...SEED_INVOICES]
}

function saveLocalInvoices(invoices: Invoice[]): void {
  writeStorage(STORAGE_KEYS.invoices, invoices)
}

/**
 * Layer repository invoice.
 * Saat invoice dibuat/diterbitkan, seluruh item & harga disimpan sebagai snapshot
 * sehingga perubahan katalog di masa depan tidak mengubah invoice lama.
 */
export const invoiceService = {
  async listInvoices(): Promise<Invoice[]> {
    if (USE_REMOTE_API) {
      return apiFetch<Invoice[]>('/invoices', { auth: true })
    }

    const invoices = loadLocalInvoices()
    return [...invoices].sort(
      (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
    )
  },

  async previewNextInvoiceNumber(): Promise<string> {
    const invoices = await this.listInvoices()
    return generateDocumentCode(
      'INV',
      invoices.map((inv) => inv.invoice_number),
    )
  },

  async upsertInvoiceForOrder(
    order: Order,
    input: SaveInvoiceInput,
  ): Promise<{ invoice: Invoice; updatedOrder: Order }> {
    if (USE_REMOTE_API) {
      return apiFetch<{ invoice: Invoice; updatedOrder: Order }>('/invoices', {
        method: 'POST',
        auth: true,
        body: JSON.stringify(input),
      })
    }

    const invoices = loadLocalInvoices()
    const existingIndex = invoices.findIndex((inv) => inv.order_id === order.id)
    const nowIso = new Date().toISOString()

    const overrideMap = new Map<string, number>()
    if (Array.isArray(input.items_override)) {
      for (const row of input.items_override) {
        overrideMap.set(row.id, Math.max(0, Math.round(row.unit_price || 0)))
      }
    }

    if (existingIndex >= 0) {
      // Perbarui invoice yang sudah ada beserta penyesuaian harga satuan admin bila ada
      const current = invoices[existingIndex]
      const updatedSnapshot: InvoiceItemSnapshot[] = current.items_snapshot.map((item) => {
        const unit_price = overrideMap.has(item.id)
          ? overrideMap.get(item.id)!
          : item.unit_price
        return {
          ...item,
          unit_price,
          subtotal: unit_price * item.qty,
        }
      })
      const updatedSubtotal = updatedSnapshot.reduce((sum, item) => sum + item.subtotal, 0)
      const discount_amount = Math.max(0, Math.round(input.discount_amount || 0))
      const shipping_cost = Math.max(0, Math.round(input.shipping_cost || 0))
      const grand_total = calculateInvoiceGrandTotal(
        updatedSubtotal,
        discount_amount,
        shipping_cost,
      )
      const dp_amount = Math.min(grand_total, Math.max(0, Math.round(input.dp_amount || 0)))

      const updatedInvoice: Invoice = {
        ...current,
        items_snapshot: updatedSnapshot,
        subtotal: updatedSubtotal,
        due_date: input.due_date,
        discount_amount,
        shipping_cost,
        grand_total,
        dp_amount,
        status: input.status,
        payment_notes: input.payment_notes?.trim() || undefined,
        updated_at: nowIso,
      }

      invoices[existingIndex] = updatedInvoice
      saveLocalInvoices(invoices)

      const updatedOrder = await orderService.updateOrderStatus(order.id, 'INVOICED', {
        invoice_id: updatedInvoice.id,
        invoice_number: updatedInvoice.invoice_number,
      })

      return { invoice: updatedInvoice, updatedOrder }
    }

    // Buat invoice baru dengan snapshot item & harga dari order saat ini
    const invoiceNumber = generateDocumentCode(
      'INV',
      invoices.map((inv) => inv.invoice_number),
    )
    const itemsSnapshot: InvoiceItemSnapshot[] = order.items.map((item) => {
      const unit_price = overrideMap.has(item.id)
        ? overrideMap.get(item.id)!
        : item.unit_price
      return {
        id: item.id,
        product_id: item.product_id,
        variant_id: item.variant_id,
        product_name: item.product_name,
        size: item.size,
        unit_price,
        qty: item.qty,
        subtotal: unit_price * item.qty,
        custom_note: item.custom_note,
      }
    })

    const computedSubtotal = itemsSnapshot.reduce((sum, item) => sum + item.subtotal, 0)
    const discount_amount = Math.max(0, Math.round(input.discount_amount || 0))
    const shipping_cost = Math.max(0, Math.round(input.shipping_cost || 0))
    const grand_total = calculateInvoiceGrandTotal(
      computedSubtotal,
      discount_amount,
      shipping_cost,
    )
    const dp_amount = Math.min(grand_total, Math.max(0, Math.round(input.dp_amount || 0)))

    const newInvoice: Invoice = {
      id: generateLocalId('inv'),
      invoice_number: invoiceNumber,
      order_id: order.id,
      order_code: order.order_code,
      customer_name: order.customer_name,
      customer_phone: order.customer_phone,
      shipping_address: order.shipping_address,
      order_notes: order.notes,
      items_snapshot: itemsSnapshot,
      total_qty: order.total_qty,
      subtotal: computedSubtotal,
      discount_amount,
      shipping_cost,
      grand_total,
      dp_amount,
      status: input.status,
      issue_date: toDateInputValue(),
      due_date: input.due_date,
      payment_notes: input.payment_notes?.trim() || undefined,
      created_at: nowIso,
      updated_at: nowIso,
    }

    saveLocalInvoices([newInvoice, ...invoices])

    const updatedOrder = await orderService.updateOrderStatus(order.id, 'INVOICED', {
      invoice_id: newInvoice.id,
      invoice_number: newInvoice.invoice_number,
    })

    return { invoice: newInvoice, updatedOrder }
  },
}
