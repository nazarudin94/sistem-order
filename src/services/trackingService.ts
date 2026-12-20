import { USE_REMOTE_API } from '../config/env'
import { SEED_INVOICES, SEED_ORDERS } from '../data/seed'
import type { Invoice, InvoiceItemSnapshot, InvoiceStatus } from '../types/invoice'
import type { Order, OrderStatus } from '../types/order'
import { apiFetch } from './apiClient'
import { readStorage, STORAGE_KEYS } from './storage'

export interface TrackingResult {
  order: {
    order_code: string
    customer_name: string
    customer_phone_masked: string
    status: OrderStatus
    total_qty: number
    subtotal: number
    estimated_discount: number
    grand_total: number
    invoice_number?: string
    created_at: string
    items: Array<{
      id: string
      product_name: string
      size: string
      unit_price: number
      qty: number
      subtotal: number
      custom_note?: string
    }>
  } | null
  invoice: {
    invoice_number: string
    order_code: string
    customer_name: string
    customer_phone_masked: string
    status: InvoiceStatus
    issue_date: string
    due_date: string
    total_qty: number
    subtotal: number
    discount_amount: number
    shipping_cost: number
    grand_total: number
    dp_amount: number
    payment_notes?: string
    items_snapshot: InvoiceItemSnapshot[]
  } | null
}

function maskPhone(phone: string): string {
  const value = phone.trim()
  if (value.length <= 6) return value
  return `${value.slice(0, 4)}****${value.slice(-3)}`
}

export const trackingService = {
  async trackByCode(code: string): Promise<TrackingResult> {
    const normalized = code.trim().toUpperCase()
    if (!normalized) {
      throw new Error('Masukkan kode pesanan (ORD-...) atau nomor invoice (INV-...).')
    }

    if (USE_REMOTE_API) {
      return apiFetch<TrackingResult>(`/track?code=${encodeURIComponent(normalized)}`)
    }

    const orders = readStorage<Order[]>(STORAGE_KEYS.orders, SEED_ORDERS)
    const invoices = readStorage<Invoice[]>(STORAGE_KEYS.invoices, SEED_INVOICES)

    const invoice =
      invoices.find(
        (i) =>
          i.invoice_number.toUpperCase() === normalized ||
          i.order_code.toUpperCase() === normalized,
      ) ?? null

    const order = invoice
      ? orders.find((o) => o.id === invoice.order_id) ?? null
      : orders.find((o) => o.order_code.toUpperCase() === normalized) ?? null

    if (!order && !invoice) {
      throw new Error(`Pesanan atau invoice dengan kode "${normalized}" tidak ditemukan.`)
    }

    return {
      order: order
        ? {
            order_code: order.order_code,
            customer_name: order.customer_name,
            customer_phone_masked: maskPhone(order.customer_phone),
            status: order.status,
            total_qty: order.total_qty,
            subtotal: order.subtotal,
            estimated_discount: order.estimated_discount,
            grand_total: order.grand_total,
            invoice_number: order.invoice_number,
            created_at: order.created_at,
            items: order.items.map((item) => ({
              id: item.id,
              product_name: item.product_name,
              size: item.size,
              unit_price: item.unit_price,
              qty: item.qty,
              subtotal: item.subtotal,
              custom_note: item.custom_note,
            })),
          }
        : null,
      invoice: invoice
        ? {
            invoice_number: invoice.invoice_number,
            order_code: invoice.order_code,
            customer_name: invoice.customer_name,
            customer_phone_masked: maskPhone(invoice.customer_phone),
            status: invoice.status,
            issue_date: invoice.issue_date,
            due_date: invoice.due_date,
            total_qty: invoice.total_qty,
            subtotal: invoice.subtotal,
            discount_amount: invoice.discount_amount,
            shipping_cost: invoice.shipping_cost,
            grand_total: invoice.grand_total,
            dp_amount: invoice.dp_amount ?? 0,
            payment_notes: invoice.payment_notes,
            items_snapshot: invoice.items_snapshot,
          }
        : null,
    }
  },
}
