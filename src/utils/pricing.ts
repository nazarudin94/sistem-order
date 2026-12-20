import type { ProductWithVariants } from '../types/catalog'
import type { OrderItemDraft, OrderPriceSummary } from '../types/order'

export const BULK_DISCOUNT_THRESHOLD = 12
export const BULK_DISCOUNT_RATE = 0.05 // Estimasi diskon 5% untuk pesanan tim >= 12 pcs

export function calculateUnitPrice(
  product: ProductWithVariants | undefined,
  variantId: string,
): number {
  if (!product) return 0
  const variant = product.variants.find((v) => v.id === variantId)
  return product.base_price + (variant?.price_adjustment ?? 0)
}

export function calculateItemSubtotal(unitPrice: number, qty: number): number {
  const safeQty = Number.isFinite(qty) && qty > 0 ? Math.floor(qty) : 0
  const safePrice = Number.isFinite(unitPrice) && unitPrice > 0 ? unitPrice : 0
  return safePrice * safeQty
}

export function calculateOrderSummary(
  draftItems: OrderItemDraft[],
  products: ProductWithVariants[],
): OrderPriceSummary {
  let total_qty = 0
  let subtotal = 0

  for (const item of draftItems) {
    const product = products.find((p) => p.id === item.product_id)
    const unitPrice = calculateUnitPrice(product, item.variant_id)
    const qty = Number.isFinite(item.qty) && item.qty > 0 ? Math.floor(item.qty) : 0
    total_qty += qty
    subtotal += unitPrice * qty
  }

  // Estimasi diskon otomatis untuk pesanan tim (final dikonfirmasi di invoice admin)
  const estimated_discount =
    total_qty >= BULK_DISCOUNT_THRESHOLD ? Math.round(subtotal * BULK_DISCOUNT_RATE) : 0
  const estimated_shipping = 0
  const grand_total = Math.max(0, subtotal - estimated_discount + estimated_shipping)

  return {
    total_qty,
    subtotal,
    estimated_discount,
    estimated_shipping,
    grand_total,
  }
}

export function calculateInvoiceGrandTotal(
  subtotal: number,
  discountAmount: number,
  shippingCost: number,
): number {
  const safeSubtotal = Math.max(0, Number.isFinite(subtotal) ? subtotal : 0)
  const safeDiscount = Math.max(0, Number.isFinite(discountAmount) ? discountAmount : 0)
  const safeShipping = Math.max(0, Number.isFinite(shippingCost) ? shippingCost : 0)
  return Math.max(0, safeSubtotal - safeDiscount + safeShipping)
}
