import { Minus, Plus, Trash2 } from 'lucide-react'
import type { ProductWithVariants } from '../../types/catalog'
import type { OrderItemDraft } from '../../types/order'
import { formatRupiah } from '../../utils/format'
import { calculateItemSubtotal, calculateUnitPrice } from '../../utils/pricing'

interface OrderItemCardProps {
  index: number
  item: OrderItemDraft
  products: ProductWithVariants[]
  canRemove: boolean
  error?: string
  onUpdate: (localId: string, patch: Partial<OrderItemDraft>) => void
  onRemove: (localId: string) => void
}

export function OrderItemCard({
  index,
  item,
  products,
  canRemove,
  error,
  onUpdate,
  onRemove,
}: OrderItemCardProps) {
  const selectedProduct = products.find((p) => p.id === item.product_id) ?? products[0]
  const availableVariants = selectedProduct?.variants.filter((v) => v.is_available) ?? []
  const unitPrice = calculateUnitPrice(selectedProduct, item.variant_id)
  const subtotal = calculateItemSubtotal(unitPrice, item.qty)

  const handleProductChange = (newProductId: string) => {
    const nextProduct = products.find((p) => p.id === newProductId)
    const defaultVariant = nextProduct?.variants.find((v) => v.size === 'L' && v.is_available)
      ?? nextProduct?.variants.find((v) => v.is_available)
    onUpdate(item.local_id, {
      product_id: newProductId,
      variant_id: defaultVariant?.id ?? '',
    })
  }

  const handleQtyChange = (nextQty: number) => {
    const clamped = Math.max(1, Number.isNaN(nextQty) ? 1 : Math.floor(nextQty))
    onUpdate(item.local_id, { qty: clamped })
  }

  return (
    <div
      className={`rounded-2xl border p-4 transition sm:p-4 ${
        error
          ? 'border-rose-300 bg-rose-50/40'
          : 'border-slate-200 bg-slate-50/60 hover:border-slate-300'
      }`}
    >
      {/* Header kartu item */}
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span
            className="h-3 w-3 shrink-0 rounded-full ring-2 ring-white shadow-sm"
            style={{ backgroundColor: selectedProduct?.accent_color ?? '#059669' }}
          />
          <span className="text-xs font-bold uppercase tracking-wide text-slate-600">
            Item #{index + 1}
          </span>
          {selectedProduct?.badge && (
            <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
              {selectedProduct.badge}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => onRemove(item.local_id)}
          disabled={!canRemove}
          className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-rose-600 transition hover:bg-rose-100 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
          aria-label={`Hapus item ${index + 1}`}
        >
          <Trash2 className="h-3.5 w-3.5" />
          <span>Hapus</span>
        </button>
      </div>

      {/* Form grid: stack di mobile, rapi di desktop */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-12 md:items-end">
        {/* Model Jersey */}
        <div className="md:col-span-5">
          <label
            htmlFor={`product_${item.local_id}`}
            className="mb-1 block text-xs font-semibold text-slate-600"
          >
            Model Jersey
          </label>
          <select
            id={`product_${item.local_id}`}
            value={item.product_id}
            onChange={(e) => handleProductChange(e.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-medium text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
          >
            {products.map((product) => (
              <option key={product.id} value={product.id}>
                {product.name} — {formatRupiah(product.base_price)}
              </option>
            ))}
          </select>
        </div>

        {/* Ukuran / Varian */}
        <div className="md:col-span-3">
          <label
            htmlFor={`variant_${item.local_id}`}
            className="mb-1 block text-xs font-semibold text-slate-600"
          >
            Ukuran / Varian
          </label>
          <select
            id={`variant_${item.local_id}`}
            value={item.variant_id}
            onChange={(e) => onUpdate(item.local_id, { variant_id: e.target.value })}
            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-medium text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
          >
            {availableVariants.map((variant) => (
              <option key={variant.id} value={variant.id}>
                {variant.size}
                {variant.price_adjustment > 0
                  ? ` (+${formatRupiah(variant.price_adjustment)})`
                  : ''}
              </option>
            ))}
          </select>
        </div>

        {/* Qty stepper ramah mobile */}
        <div className="md:col-span-4">
          <label
            htmlFor={`qty_${item.local_id}`}
            className="mb-1 block text-xs font-semibold text-slate-600"
          >
            Jumlah (pcs)
          </label>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => handleQtyChange(item.qty - 1)}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-300 bg-white text-slate-700 transition hover:bg-slate-100 active:scale-95 cursor-pointer"
              aria-label="Kurangi jumlah"
            >
              <Minus className="h-4 w-4" />
            </button>
            <input
              id={`qty_${item.local_id}`}
              type="number"
              min={1}
              inputMode="numeric"
              value={item.qty}
              onChange={(e) => handleQtyChange(Number.parseInt(e.target.value, 10))}
              className="h-10 w-full rounded-xl border border-slate-300 bg-white px-2 text-center text-sm font-bold text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
            />
            <button
              type="button"
              onClick={() => handleQtyChange(item.qty + 1)}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-300 bg-white text-slate-700 transition hover:bg-slate-100 active:scale-95 cursor-pointer"
              aria-label="Tambah jumlah"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Catatan custom & subtotal baris */}
      <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex-1">
          <label
            htmlFor={`note_${item.local_id}`}
            className="mb-1 block text-xs font-semibold text-slate-600"
          >
            Catatan Custom <span className="font-normal text-slate-400">(opsional)</span>
          </label>
          <input
            id={`note_${item.local_id}`}
            type="text"
            value={item.custom_note}
            onChange={(e) => onUpdate(item.local_id, { custom_note: e.target.value })}
            placeholder="Mis. Nama punggung: ARDI, No. 10, lengan panjang"
            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
          />
        </div>

        <div className="flex items-center justify-between rounded-xl bg-white px-3.5 py-2.5 ring-1 ring-slate-200 sm:min-w-[180px] sm:flex-col sm:items-end sm:justify-center">
          <span className="text-[11px] font-medium text-slate-500">
            Subtotal ({formatRupiah(unitPrice)}/pcs)
          </span>
          <span className="text-sm font-extrabold text-emerald-700 sm:text-base">
            {formatRupiah(subtotal)}
          </span>
        </div>
      </div>

      {error && <p className="mt-2 text-xs font-medium text-rose-600">{error}</p>}
    </div>
  )
}
