import type { JerseySize } from './catalog'

export type InvoiceStatus = 'DRAFT' | 'ISSUED' | 'PARTIAL' | 'PAID' | 'VOID'

/** Snapshot permanen item & harga saat invoice dibuat/diterbitkan */
export interface InvoiceItemSnapshot {
  id: string
  product_id: string
  variant_id: string
  product_name: string
  size: JerseySize
  unit_price: number
  qty: number
  subtotal: number
  custom_note?: string
}

export interface Invoice {
  id: string
  invoice_number: string
  order_id: string
  order_code: string
  /** Snapshot data pemesan agar tidak berubah jika order diedit */
  customer_name: string
  customer_phone: string
  shipping_address: string
  order_notes?: string
  /** Snapshot baris item & harga */
  items_snapshot: InvoiceItemSnapshot[]
  total_qty: number
  subtotal: number
  discount_amount: number
  shipping_cost: number
  grand_total: number
  /** Nominal DP / pembayaran sebagian yang sudah diterima */
  dp_amount: number
  status: InvoiceStatus
  issue_date: string
  due_date: string
  payment_notes?: string
  created_at: string
  updated_at: string
}

export interface SaveInvoiceInput {
  order_id: string
  due_date: string
  discount_amount: number
  shipping_cost: number
  dp_amount: number
  status: InvoiceStatus
  payment_notes?: string
  /** Harga satuan custom per item yang ditentukan admin khusus untuk konsumen ini */
  items_override?: Array<{
    id: string
    unit_price: number
  }>
}
