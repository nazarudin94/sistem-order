import { CheckCircle2, FileText, Printer, Save } from 'lucide-react'
import type { Invoice, InvoiceStatus } from '../../types/invoice'
import type { Order } from '../../types/order'
import { formatRupiah } from '../../utils/format'
import { calculateInvoiceGrandTotal } from '../../utils/pricing'

interface InvoiceFormState {
  due_date: string
  discount_amount: number
  shipping_cost: number
  status: InvoiceStatus
  payment_notes: string
}

interface InvoiceFormPanelProps {
  order: Order
  existingInvoice: Invoice | null
  nextInvoiceNumber: string
  form: InvoiceFormState
  isSaving: boolean
  saveMessage: string | null
  onChange: (patch: Partial<InvoiceFormState>) => void
  onSave: () => void
  onPrint: () => void
}

const INVOICE_STATUS_OPTIONS: InvoiceStatus[] = ['DRAFT', 'ISSUED', 'PAID', 'VOID']

export function InvoiceFormPanel({
  order,
  existingInvoice,
  nextInvoiceNumber,
  form,
  isSaving,
  saveMessage,
  onChange,
  onSave,
  onPrint,
}: InvoiceFormPanelProps) {
  const baseSubtotal = existingInvoice ? existingInvoice.subtotal : order.subtotal
  const grandTotal = calculateInvoiceGrandTotal(
    baseSubtotal,
    form.discount_amount,
    form.shipping_cost,
  )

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

      {/* Ringkasan item pesanan (read-only snapshot source) */}
      <div className="mt-4 rounded-xl bg-slate-50 p-3.5 text-xs">
        <p className="font-bold text-slate-700">
          {existingInvoice
            ? 'Snapshot item tersimpan permanen di invoice:'
            : 'Item yang akan di-snapshot saat invoice disimpan:'}
        </p>
        <ul className="mt-2 space-y-1.5 text-slate-600">
          {(existingInvoice ? existingInvoice.items_snapshot : order.items).map((item) => (
            <li key={item.id} className="flex items-start justify-between gap-2">
              <span>
                <span className="font-semibold text-slate-800">{item.product_name}</span> ({item.size}) ×{' '}
                {item.qty}
                {item.custom_note ? ` — ${item.custom_note}` : ''}
              </span>
              <span className="shrink-0 font-semibold text-slate-800">
                {formatRupiah(item.subtotal)}
              </span>
            </li>
          ))}
        </ul>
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
              <option key={statusOption} value={statusOption}>
                {statusOption}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="inv_discount"
            className="mb-1 block text-xs font-semibold text-slate-700"
          >
            Diskon (Rp)
          </label>
          <input
            id="inv_discount"
            type="number"
            min={0}
            step={5000}
            value={form.discount_amount}
            onChange={(e) =>
              onChange({ discount_amount: Math.max(0, Number(e.target.value) || 0) })
            }
            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-semibold outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
          />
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
            type="number"
            min={0}
            step={1000}
            value={form.shipping_cost}
            onChange={(e) =>
              onChange({ shipping_cost: Math.max(0, Number(e.target.value) || 0) })
            }
            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-semibold outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
          />
        </div>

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
