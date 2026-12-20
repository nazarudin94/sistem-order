import { useEffect, useMemo, useState } from 'react'
import { AlertCircle, Plus, Shirt, Sparkles } from 'lucide-react'
import { PublicLayout } from '../components/layout/PublicLayout'
import { CustomerForm } from '../components/order/CustomerForm'
import { InvoiceTrackerCard } from '../components/order/InvoiceTrackerCard'
import { OrderConfirmation } from '../components/order/OrderConfirmation'
import { OrderItemCard } from '../components/order/OrderItemCard'
import { OrderSummaryCard } from '../components/order/OrderSummaryCard'
import { catalogService } from '../services/catalogService'
import { orderService } from '../services/orderService'
import type { ProductWithVariants } from '../types/catalog'
import type { CustomerFormInput, Order, OrderItemDraft } from '../types/order'
import { formatRupiah, generateLocalId } from '../utils/format'
import { calculateOrderSummary, calculateUnitPrice } from '../utils/pricing'

function createInitialItemDraft(products: ProductWithVariants[]): OrderItemDraft {
  const firstProduct = products[0]
  const defaultVariant =
    firstProduct?.variants.find((v) => v.size === 'L' && v.is_available) ??
    firstProduct?.variants.find((v) => v.is_available)

  return {
    local_id: generateLocalId('row'),
    product_id: firstProduct?.id ?? '',
    variant_id: defaultVariant?.id ?? '',
    qty: 1,
    custom_note: '',
  }
}

const EMPTY_CUSTOMER: CustomerFormInput = {
  customer_name: '',
  customer_phone: '',
  shipping_address: '',
  notes: '',
}

export function OrderPage() {
  const [products, setProducts] = useState<ProductWithVariants[]>([])
  const [isLoadingCatalog, setIsLoadingCatalog] = useState(true)
  const [catalogError, setCatalogError] = useState<string | null>(null)

  const [customer, setCustomer] = useState<CustomerFormInput>(EMPTY_CUSTOMER)
  const [items, setItems] = useState<OrderItemDraft[]>([])

  const [customerErrors, setCustomerErrors] = useState<
    Partial<Record<keyof CustomerFormInput, string>>
  >({})
  const [itemErrors, setItemErrors] = useState<Record<string, string>>({})
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null)

  useEffect(() => {
    let active = true
    const loadCatalog = async () => {
      try {
        setIsLoadingCatalog(true)
        const data = await catalogService.listProducts()
        if (!active) return
        setProducts(data)
        if (data.length > 0) {
          setItems([createInitialItemDraft(data)])
        }
      } catch (err) {
        if (!active) return
        setCatalogError(err instanceof Error ? err.message : 'Gagal memuat katalog jersey.')
      } finally {
        if (active) setIsLoadingCatalog(false)
      }
    }
    loadCatalog()
    return () => {
      active = false
    }
  }, [])

  const summary = useMemo(() => calculateOrderSummary(items, products), [items, products])

  const handleCustomerChange = <K extends keyof CustomerFormInput>(
    field: K,
    value: CustomerFormInput[K],
  ) => {
    setCustomer((prev) => ({ ...prev, [field]: value }))
    if (customerErrors[field]) {
      setCustomerErrors((prev) => ({ ...prev, [field]: undefined }))
    }
  }

  const handleAddItem = () => {
    if (products.length === 0) return
    setItems((prev) => [...prev, createInitialItemDraft(products)])
  }

  const handleUpdateItem = (localId: string, patch: Partial<OrderItemDraft>) => {
    setItems((prev) =>
      prev.map((row) => (row.local_id === localId ? { ...row, ...patch } : row)),
    )
    if (itemErrors[localId]) {
      setItemErrors((prev) => {
        const next = { ...prev }
        delete next[localId]
        return next
      })
    }
  }

  const handleRemoveItem = (localId: string) => {
    setItems((prev) => (prev.length <= 1 ? prev : prev.filter((row) => row.local_id !== localId)))
  }

  const validateForm = (): boolean => {
    const nextCustomerErrors: Partial<Record<keyof CustomerFormInput, string>> = {}
    const nextItemErrors: Record<string, string> = {}

    if (!customer.customer_name.trim()) {
      nextCustomerErrors.customer_name = 'Nama lengkap wajib diisi.'
    }
    if (!customer.customer_phone.trim()) {
      nextCustomerErrors.customer_phone = 'Nomor WhatsApp/kontak wajib diisi.'
    } else if (customer.customer_phone.replace(/\D/g, '').length < 8) {
      nextCustomerErrors.customer_phone = 'Masukkan nomor kontak yang valid.'
    }
    if (!customer.shipping_address.trim()) {
      nextCustomerErrors.shipping_address = 'Alamat pengiriman wajib diisi.'
    }

    if (items.length === 0) {
      setSubmitError('Tambahkan minimal 1 item jersey.')
      return false
    }

    for (const row of items) {
      const product = products.find((p) => p.id === row.product_id)
      const variant = product?.variants.find((v) => v.id === row.variant_id)
      if (!product || !variant) {
        nextItemErrors[row.local_id] = 'Pilih model jersey dan ukuran yang tersedia.'
      } else if (!Number.isFinite(row.qty) || row.qty < 1) {
        nextItemErrors[row.local_id] = 'Jumlah (qty) minimal 1 pcs.'
      }
    }

    setCustomerErrors(nextCustomerErrors)
    setItemErrors(nextItemErrors)

    return (
      Object.keys(nextCustomerErrors).length === 0 && Object.keys(nextItemErrors).length === 0
    )
  }

  const handleSubmitOrder = async (status: 'DRAFT' | 'PENDING_REVIEW') => {
    setSubmitError(null)
    if (!validateForm()) {
      setSubmitError('Mohon periksa kembali field yang ditandai merah.')
      return
    }

    try {
      setIsSubmitting(true)
      const normalizedItems = items.map((row) => {
        const product = products.find((p) => p.id === row.product_id)!
        const variant = product.variants.find((v) => v.id === row.variant_id)!
        return {
          product_id: product.id,
          variant_id: variant.id,
          product_name: product.name,
          size: variant.size,
          unit_price: calculateUnitPrice(product, variant.id),
          qty: Math.max(1, Math.floor(row.qty)),
          custom_note: row.custom_note.trim() || undefined,
        }
      })

      const created = await orderService.createOrder({
        ...customer,
        items: normalizedItems,
        status,
      })

      setConfirmedOrder(created)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : 'Terjadi kesalahan saat menyimpan pesanan.',
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleCreateNew = () => {
    setConfirmedOrder(null)
    setCustomer(EMPTY_CUSTOMER)
    setItems(products.length > 0 ? [createInitialItemDraft(products)] : [])
    setCustomerErrors({})
    setItemErrors({})
    setSubmitError(null)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  if (confirmedOrder) {
    return (
      <PublicLayout>
        <OrderConfirmation order={confirmedOrder} onCreateNew={handleCreateNew} />
      </PublicLayout>
    )
  }

  return (
    <PublicLayout>
      <div className="mx-auto max-w-6xl px-4 pb-24 pt-5 sm:px-6 sm:pt-8 lg:pb-12">
        {/* Hero ringkas & ramah mobile */}
        <section className="mb-6 overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-slate-900 to-emerald-950 px-5 py-6 text-white shadow-lg sm:px-8 sm:py-8">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 px-3 py-1 text-xs font-semibold text-emerald-300 ring-1 ring-inset ring-emerald-400/30">
                <Sparkles className="h-3.5 w-3.5" />
                Estimasi Harga Otomatis & Langsung Konfirmasi
              </span>
              <h1 className="mt-3 text-2xl font-extrabold tracking-tight sm:text-3xl">
                Form Pemesanan Jersey Custom
              </h1>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-300">
                Pilih model, ukuran, dan jumlah jersey tim Anda. Tanpa perlu login atau buat
                akun—simpan kode pesanan langsung setelah selesai mengisi.
              </p>
            </div>

            {products.length > 0 && (
              <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap md:max-w-sm md:justify-end">
                {products.map((product) => (
                  <div
                    key={product.id}
                    className="rounded-xl bg-white/10 px-3 py-2 backdrop-blur-sm"
                  >
                    <div className="flex items-center gap-1.5">
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: product.accent_color }}
                      />
                      <p className="truncate text-[11px] font-semibold text-slate-100">
                        {product.name}
                      </p>
                    </div>
                    <p className="mt-0.5 text-xs font-bold text-emerald-300">
                      {formatRupiah(product.base_price)}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Fitur lacak pesanan / invoice tanpa login */}
        <InvoiceTrackerCard />

        {isLoadingCatalog && (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
            Memuat katalog jersey...
          </div>
        )}

        {catalogError && (
          <div className="mb-4 flex items-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
            <AlertCircle className="h-5 w-5 shrink-0" />
            <span>{catalogError}</span>
          </div>
        )}

        {!isLoadingCatalog && !catalogError && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
            {/* Kolom utama form */}
            <div className="space-y-6 lg:col-span-8">
              <CustomerForm
                value={customer}
                errors={customerErrors}
                onChange={handleCustomerChange}
              />

              {/* Daftar baris item jersey */}
              <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700 font-bold text-sm">
                      2
                    </span>
                    <div>
                      <h2 className="text-base font-bold text-slate-900 sm:text-lg">
                        Pilih Item Jersey
                      </h2>
                      <p className="text-xs text-slate-500">
                        Tambahkan baris berbeda untuk kombinasi model atau ukuran lain.
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleAddItem}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-700 ring-1 ring-inset ring-emerald-600/20 transition hover:bg-emerald-100 cursor-pointer"
                  >
                    <Plus className="h-4 w-4" />
                    Tambah Baris
                  </button>
                </div>

                {items.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">
                    <Shirt className="mx-auto mb-2 h-8 w-8 text-slate-300" />
                    Belum ada item jersey dipilih.
                  </div>
                ) : (
                  <div className="space-y-3.5">
                    {items.map((item, idx) => (
                      <OrderItemCard
                        key={item.local_id}
                        index={idx}
                        item={item}
                        products={products}
                        canRemove={items.length > 1}
                        error={itemErrors[item.local_id]}
                        onUpdate={handleUpdateItem}
                        onRemove={handleRemoveItem}
                      />
                    ))}
                  </div>
                )}

                <button
                  type="button"
                  onClick={handleAddItem}
                  className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-emerald-400 bg-emerald-50/40 px-4 py-3 text-sm font-bold text-emerald-700 transition hover:bg-emerald-50 cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                  Tambah Item Jersey Lain
                </button>
              </section>

              {submitError && (
                <div className="flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm font-medium text-rose-700">
                  <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
                  <span>{submitError}</span>
                </div>
              )}
            </div>

            {/* Ringkasan sticky di desktop */}
            <div className="lg:col-span-4">
              <OrderSummaryCard
                summary={summary}
                itemCount={items.length}
                isSubmitting={isSubmitting}
                onSubmit={() => handleSubmitOrder('PENDING_REVIEW')}
                onSaveDraft={() => handleSubmitOrder('DRAFT')}
              />
            </div>
          </div>
        )}
      </div>

      {/* Bar total sticky bawah khusus layar mobile */}
      {!isLoadingCatalog && !catalogError && (
        <div className="no-print fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 px-4 py-3 shadow-[0_-4px_20px_rgba(15,23,42,0.08)] backdrop-blur lg:hidden">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
            <div>
              <p className="text-[11px] font-medium text-slate-500">
                Total ({summary.total_qty} pcs)
              </p>
              <p className="text-base font-extrabold text-emerald-700">
                {formatRupiah(summary.grand_total)}
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleSubmitOrder('PENDING_REVIEW')}
              disabled={isSubmitting}
              className="rounded-xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-60 cursor-pointer"
            >
              {isSubmitting ? 'Mengirim...' : 'Kirim Pesanan'}
            </button>
          </div>
        </div>
      )}
    </PublicLayout>
  )
}
