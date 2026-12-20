import { USE_REMOTE_API } from '../config/env'
import { SEED_ORDERS } from '../data/seed'
import type { CreateOrderInput, Order, OrderItem, OrderStatus } from '../types/order'
import { generateDocumentCode, generateLocalId } from '../utils/format'
import { BULK_DISCOUNT_RATE, BULK_DISCOUNT_THRESHOLD } from '../utils/pricing'
import { apiFetch } from './apiClient'
import { readStorage, STORAGE_KEYS, writeStorage } from './storage'

function loadLocalOrders(): Order[] {
  const existing = readStorage<Order[] | null>(STORAGE_KEYS.orders, null)
  if (existing && Array.isArray(existing)) {
    return existing
  }
  writeStorage(STORAGE_KEYS.orders, SEED_ORDERS)
  return [...SEED_ORDERS]
}

function saveLocalOrders(orders: Order[]): void {
  writeStorage(STORAGE_KEYS.orders, orders)
}

/**
 * Layer repository pesanan (orders & order_items).
 * Siap disambungkan ke API backend Neon PostgreSQL tanpa mengubah komponen UI.
 */
export const orderService = {
  async listOrders(): Promise<Order[]> {
    if (USE_REMOTE_API) {
      return apiFetch<Order[]>('/orders', { auth: true })
    }

    const orders = loadLocalOrders()
    return [...orders].sort(
      (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
    )
  },

  async createOrder(input: CreateOrderInput): Promise<Order> {
    if (USE_REMOTE_API) {
      return apiFetch<Order>('/orders', {
        method: 'POST',
        body: JSON.stringify(input),
      })
    }

    const orders = loadLocalOrders()
    const nowIso = new Date().toISOString()
    const orderId = generateLocalId('ord')
    const orderCode = generateDocumentCode(
      'ORD',
      orders.map((o) => o.order_code),
    )

    const items: OrderItem[] = input.items.map((item) => {
      const qty = Math.max(1, Math.floor(item.qty))
      const subtotal = item.unit_price * qty
      return {
        id: generateLocalId('item'),
        order_id: orderId,
        product_id: item.product_id,
        variant_id: item.variant_id,
        product_name: item.product_name,
        size: item.size,
        unit_price: item.unit_price,
        qty,
        subtotal,
        custom_note: item.custom_note?.trim() || undefined,
      }
    })

    const total_qty = items.reduce((sum, item) => sum + item.qty, 0)
    const subtotal = items.reduce((sum, item) => sum + item.subtotal, 0)
    const estimated_discount =
      total_qty >= BULK_DISCOUNT_THRESHOLD ? Math.round(subtotal * BULK_DISCOUNT_RATE) : 0
    const estimated_shipping = 0
    const grand_total = Math.max(0, subtotal - estimated_discount + estimated_shipping)

    const newOrder: Order = {
      id: orderId,
      order_code: orderCode,
      customer_name: input.customer_name.trim(),
      customer_phone: input.customer_phone.trim(),
      shipping_address: input.shipping_address.trim(),
      notes: input.notes.trim() || undefined,
      status: input.status ?? 'PENDING_REVIEW',
      total_qty,
      subtotal,
      estimated_discount,
      estimated_shipping,
      grand_total,
      items,
      created_at: nowIso,
      updated_at: nowIso,
    }

    saveLocalOrders([newOrder, ...orders])
    return newOrder
  },

  async updateOrderStatus(
    orderId: string,
    status: OrderStatus,
    invoiceMeta?: { invoice_id: string; invoice_number: string },
  ): Promise<Order> {
    if (USE_REMOTE_API) {
      return apiFetch<Order>(`/orders/${orderId}`, {
        method: 'PATCH',
        auth: true,
        body: JSON.stringify({ status, ...invoiceMeta }),
      })
    }

    const orders = loadLocalOrders()
    const index = orders.findIndex((o) => o.id === orderId)
    if (index === -1) {
      throw new Error('Pesanan tidak ditemukan.')
    }

    const updated: Order = {
      ...orders[index],
      status,
      ...(invoiceMeta ?? {}),
      updated_at: new Date().toISOString(),
    }

    orders[index] = updated
    saveLocalOrders(orders)
    return updated
  },
}
