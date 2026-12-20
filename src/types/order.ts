import type { JerseySize } from './catalog'

export type OrderStatus =
  | 'DRAFT'
  | 'PENDING_REVIEW'
  | 'INVOICED'
  | 'CANCELLED'

export interface OrderItem {
  id: string
  order_id: string
  product_id: string
  variant_id: string
  product_name: string
  size: JerseySize
  unit_price: number
  qty: number
  subtotal: number
  custom_note?: string
}

export interface Order {
  id: string
  order_code: string
  customer_name: string
  customer_phone: string
  shipping_address: string
  notes?: string
  status: OrderStatus
  total_qty: number
  subtotal: number
  estimated_discount: number
  estimated_shipping: number
  grand_total: number
  items: OrderItem[]
  invoice_id?: string
  invoice_number?: string
  created_at: string
  updated_at: string
}

/** Input baris item jersey di form konsumen */
export interface OrderItemDraft {
  local_id: string
  product_id: string
  variant_id: string
  qty: number
  custom_note: string
}

export interface CustomerFormInput {
  customer_name: string
  customer_phone: string
  shipping_address: string
  notes: string
}

export interface CreateOrderInput extends CustomerFormInput {
  items: Array<{
    product_id: string
    variant_id: string
    product_name: string
    size: JerseySize
    unit_price: number
    qty: number
    custom_note?: string
  }>
  status?: Extract<OrderStatus, 'DRAFT' | 'PENDING_REVIEW'>
}

export interface OrderPriceSummary {
  total_qty: number
  subtotal: number
  estimated_discount: number
  estimated_shipping: number
  grand_total: number
}
