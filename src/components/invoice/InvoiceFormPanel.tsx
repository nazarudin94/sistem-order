import { useState } from 'react'
import { CheckCircle2, FileText, Printer, Save } from 'lucide-react'
import type { Invoice, InvoiceItemSnapshot, InvoiceStatus } from '../../types/invoice'
import type { Order } from '../../types/order'
import { formatNumberInput, formatRupiah, parseNumberInput } from '../../utils/format'
import { calculateInvoiceGrandTotal } from '../../utils/pricing'

interface InvoiceFormState {
  due_date: string
  discount_amount: number
  shipping_cost: number
  dp_amount: number
  status: InvoiceStatus
  payment_notes: string
}

interface InvoiceFormPanelProps {
  order: Order
  existingInvoice: Invoice | null
  editableItems: InvoiceItemSnapshot[]
  nextInvoiceNumber: string
  form: InvoiceFormState
  isSaving: boolean
  saveMessage: string | null
  onChange: (patch: Partial<InvoiceFormState>) => void
  onItemPriceChange: (itemId: string, unitPrice: number) => void
  onSave: () => void
  onPrint: () => void
}

const INVOICE_STATUS_OPTIONS: Array<{ value: InvoiceStatus; label: string }> = [
  { value: 'DRAFT', label: 'DRAFT — Draf Sementara' },
  { value: 'ISSUED', label: 'ISSUED — Menunggu Pembayaran' },
  { value: 'PARTIAL', label: 'PARTIAL — DP / Dibayar Sebagian' },
  { value: 'PAID', label: 'PAID — Lunas' },
  { value: 'VOID', label: 'VOID — Batal / Tidak Berlaku' },
]

export function InvoiceFormPanel({
  order,
  existingInvoice,
  editableItems,
  nextInvoiceNumber,
  form,
  isSaving,
  saveMessage,
  onChange,
  onItemPriceChange,
  onSave,
  onPrint,
}: InvoiceFormPanelProps) {
  const baseSubtotal = editableItems.reduce((sum, item) => sum + item.subtotal, 0)
  const grandTotal = calculateInvoiceGrandTotal(
    baseSubtotal,
    form.discount_amount,
    form.shipping_cost,
  )

  const [discountMode, setDiscountMode] = useState<'rp' | 'percent'>('rp')
  const [discountPercentText, setDiscountPercentText] = useState('')

  const effectivePercent =
    baseSubtotal > 0 ? Math.round((form.discount_amount / baseSubtotal) * 10000) / 100 : 0

  const handleModeSwitch = (mode: 'rp' | 'percent') => {
    setDiscountMode(mode)
    if (mode === 'percent') {
      setDiscountPercentText(effectivePercent > 0 ? String(effectivePercent) : '')
    }
  }

  const handlePercentChange = (raw: string) => {
    // Izinkan angka dan satu titik/koma desimal
    const sanitized = raw.replace(',', '.').replace(/[^0-9.]/g, '')
    const parts = sanitized.split('.')
    const normalized = parts.length > 2 ? `${parts[0]}.${parts.slice(1).join('')}` : sanitized
    setDiscountPercentText(normalized)

    const numeric = Number.parseFloat(normalized)
    if (!Number.isFinite(numeric) || numeric <= 0) {
      onChange({ discount_amount: 0 })
      return
    }
    const clamped = Math.min(100, numeric)
    if (numeric > 100) {
      setDiscountPercentText('100')
    }
    const computedAmount = Math.round((baseSubtotal * clamped) / 100)
    onChange({ discount_amount: computedAmount })
  }

  const displayInvoiceNumber = existingInvoice?.invoice_number ?? nextInvoiceNumber

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
        <div className="flex items-start gap-2.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-white">
            <FileText className="h-4 w-4" />
          </span>
          <div>
            <h2 className="text-base font-bold text-slate-900">
              {existingInvoice ? 'Pengaturan Invoice' : 'Buat Invoice Baru'}
            </h2>
            <p className="text-xs text-slate-500">
              Order <span className="font-mono font-semibold text-slate-700">{order.order_code}</span>{' '}
              • {order.customer_name}
            </p>
          </div>
        </div>

        <div className="rounded-xl bg-slate-100 px-3 py-1.5 text-right">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
            Nomor Invoice
          </p>
          <p className="font-mono text-sm font-extrabold text-slate-900">
            {displayInvoiceNumber}
          </p>
        </div>
      </div>

      {/* Editor harga satuan per item (khusus untuk konsumen ini) */}
      <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs">
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
          <p className="font-bold text-slate-800">
            Atur Harga Satuan per Item (Khusus Konsumen Ini)
          </p>
          <span className="text-[11px] text-slate-500">
            Tidak mengubah harga katalog produk
          </span>
        </div>
        <div className="space-y-2.5">
          {editableItems.map((item) => (
            <div
              key={item.id}
              className="flex flex-col gap-2 rounded-xl bg-white p-3 ring-1 ring-slate-200 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-slate-900">
                  {item.product_name}{' '}
                  <span className="ml-1 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-700">
                    {item.size}
                  </span>{' '}
                  <span className="text-slate-500">× {item.qty} pcs</span>
                </p>
                {item.custom_note && (
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    Custom: {item.custom_note}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-3 sm:shrink-0">
                <div className="w-36">
                  <label
                    htmlFor={`unit_price_${item.id}`}
                    className="mb-0.5 block text-[10px] font-semibold text-slate-500"
                  >
                    Harga / pcs (Rp)
                  </label>
                  <input
                    id={`unit_price_${item.id}`}
                    type="text"
                    inputMode="numeric"
                    placeholder="0"
                    value={formatNumberInput(item.unit_price)}
                    onChange={(e) =>
                      onItemPriceChange(item.id, parseNumberInput(e.target.value))
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-bold tabular-nums text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                  />
                </div>

                <div className="min-w-[96px] text-right">
                  <p className="text-[10px] font-medium text-slate-500">Subtotal</p>
                  <p className="font-bold text-emerald-700">
                    {formatRupiah(item.subtotal)}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Input form invoice */}
      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="inv_due_date"
            className="mb-1 block text-xs font-semibold text-slate-700"
          >
            Tanggal Jatuh Tempo (due_date)
          </label>
          <input
            id="inv_due_date"
            type="date"
            value={form.due_date}
            onChange={(e) => onChange({ due_date: e.target.value })}
            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
          />
        </div>

        <div>
          <label
            htmlFor="inv_status"
            className="mb-1 block text-xs font-semibold text-slate-700"
          >
            Status Invoice
          </label>
          <select
            id="inv_status"
            value={form.status}
            onChange={(e) => onChange({ status: e.target.value as InvoiceStatus })}
            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-semibold outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
          >
            {INVOICE_STATUS_OPTIONS.map((statusOption) => (
              <option key={statusOption.value} value={statusOption.value}>
                {statusOption.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <div className="mb-1 flex items-center justify-between gap-2">
            <label
              htmlFor="inv_discount"
              className="text-xs font-semibold text-slate-700"
            >
              Diskon {discountMode === 'rp' ? '(Rp)' : '(%)'}
            </label>
            <div className="inline-flex rounded-lg bg-slate-100 p-0.5 text-[11px] font-bold">
              <button
                type="button"
                onClick={() => handleModeSwitch('rp')}
                className={`rounded-md px-2 py-0.5 transition cursor-pointer ${
                  discountMode === 'rp'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                Rp
              </button>
              <button
                type="button"
                onClick={() => handleModeSwitch('percent')}
                className={`rounded-md px-2 py-0.5 transition cursor-pointer ${
                  discountMode === 'percent'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                %
              </button>
            </div>
          </div>

          {discountMode === 'rp' ? (
            <input
              id="inv_discount"
              type="text"
              inputMode="numeric"
              placeholder="0"
              value={formatNumberInput(form.discount_amount)}
              onChange={(e) =>
                onChange({ discount_amount: parseNumberInput(e.target.value) })
              }
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-semibold tabular-nums outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
            />
          ) : (
            <div className="relative">
              <input
                id="inv_discount"
                type="text"
                inputMode="decimal"
                placeholder="0"
                value={discountPercentText}
                onChange={(e) => handlePercentChange(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-3 pr-8 text-sm font-semibold tabular-nums outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
              />
              <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                %
              </span>
            </div>
          )}

          {discountMode === 'percent' && (
            <p className="mt-1 text-[11px] text-emerald-700 font-medium">
              = {formatRupiah(form.discount_amount)} dari subtotal
            </p>
          )}
          {discountMode === 'rp' && form.discount_amount > 0 && baseSubtotal > 0 && (
            <p className="mt-1 text-[11px] text-slate-500">
              ≈ {effectivePercent}% dari subtotal
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="inv_shipping"
            className="mb-1 block text-xs font-semibold text-slate-700"
          >
            Ongkos Kirim (Rp)
          </label>
          <input
            id="inv_shipping"
            type="text"
            inputMode="numeric"
            placeholder="0"
            value={formatNumberInput(form.shipping_cost)}
            onChange={(e) =>
              onChange({ shipping_cost: parseNumberInput(e.target.value) })
            }
            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-semibold tabular-nums outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
          />
        </div>

        {(form.status === 'PARTIAL' || form.dp_amount > 0) && (
          <div className="sm:col-span-2 rounded-xl border border-amber-200 bg-amber-50/70 p-3.5">
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <label
                htmlFor="inv_dp"
                className="text-xs font-bold text-amber-900"
              >
                Nominal DP Sudah Dibayar (Rp)
              </label>
              <button
                type="button"
                onClick={() =>
                  onChange({
                    dp_amount: Math.round(grandTotal * 0.5),
                    status: 'PARTIAL',
                  })
                }
                className="rounded-lg bg-amber-200/80 px-2.5 py-1 text-[11px] font-bold text-amber-900 transition hover:bg-amber-300 cursor-pointer"
              >
                Isi DP 50%
              </button>
            </div>
            <input
              id="inv_dp"
              type="text"
              inputMode="numeric"
              placeholder="0"
              value={formatNumberInput(form.dp_amount)}
              onChange={(e) =>
                onChange({
                  dp_amount: Math.min(grandTotal, parseNumberInput(e.target.value)),
                })
              }
              className="w-full rounded-xl border border-amber-300 bg-white px-3 py-2.5 text-sm font-bold tabular-nums outline-none transition focus:border-amber-500 focus:ring-2 focus:ring-amber-200"
            />
            <p className="mt-1.5 text-[11px] font-medium text-amber-800">
              Sisa pelunasan:{' '}
              <span className="font-extrabold">
                {formatRupiah(
                  form.status === 'PAID' ? 0 : Math.max(0, grandTotal - form.dp_amount),
                )}
              </span>
            </p>
          </div>
        )}

        <div className="sm:col-span-2">
          <label
            htmlFor="inv_payment_notes"
            className="mb-1 block text-xs font-semibold text-slate-700"
          >
            Catatan Pembayaran / Produksi
          </label>
          <textarea
            id="inv_payment_notes"
            rows={2}
            value={form.payment_notes}
            onChange={(e) => onChange({ payment_notes: e.target.value })}
            placeholder="Mis. DP minimal 50% untuk mulai produksi, estimasi pengerjaan 7-10 hari kerja."
            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
          />
        </div>
      </div>

      {/* Ringkasan hitung ulang otomatis */}
      <div className="mt-4 space-y-1.5 rounded-xl border border-emerald-200 bg-emerald-50/60 p-4 text-sm">
        <div className="flex justify-between text-slate-600">
          <span>Subtotal Snapshot</span>
          <span className="font-semibold text-slate-900">{formatRupiah(baseSubtotal)}</span>
        </div>
        <div className="flex justify-between text-slate-600">
          <span>Diskon</span>
          <span className="font-semibold text-emerald-700">
            - {formatRupiah(form.discount_amount)}
          </span>
        </div>
        <div className="flex justify-between text-slate-600">
          <span>Ongkos Kirim</span>
          <span className="font-semibold text-slate-900">
            + {formatRupiah(form.shipping_cost)}
          </span>
        </div>
        <div className="flex items-baseline justify-between border-t border-emerald-200 pt-2">
          <span className="font-bold text-slate-900">Grand Total Invoice</span>
          <span className="text-lg font-extrabold text-emerald-800">
            {formatRupiah(grandTotal)}
          </span>
        </div>
        {(form.status === 'PARTIAL' || form.dp_amount > 0) && (
          <>
            <div className="flex justify-between text-amber-800">
              <span>Sudah Dibayar (DP)</span>
              <span className="font-bold">- {formatRupiah(form.dp_amount)}</span>
            </div>
            <div className="flex items-baseline justify-between border-t border-emerald-200/70 pt-1.5 text-slate-900">
              <span className="font-bold">Sisa Pelunasan</span>
              <span className="text-base font-extrabold text-rose-700">
                {formatRupiah(
                  form.status === 'PAID' ? 0 : Math.max(0, grandTotal - form.dp_amount),
                )}
              </span>
            </div>
          </>
        )}
      </div>

      {saveMessage && (
        <div className="mt-3 flex items-center gap-2 rounded-xl bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{saveMessage}</span>
        </div>
      )}

      <div className="mt-4 flex flex-col gap-2.5 sm:flex-row">
        <button
          type="button"
          onClick={onSave}
          disabled={isSaving}
          className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-bold text-white transition hover:bg-emerald-700 disabled:opacity-60 cursor-pointer"
        >
          <Save className="h-4 w-4" />
          {isSaving
            ? 'Menyimpan...'
            : existingInvoice
              ? 'Perbarui Invoice'
              : 'Terbitkan & Simpan Invoice'}
        </button>

        <button
          type="button"
          onClick={onPrint}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-800 transition hover:bg-slate-50 cursor-pointer"
        >
          <Printer className="h-4 w-4" />
          Cetak / Save PDF
        </button>
      </div>
    </div>
  )
}
