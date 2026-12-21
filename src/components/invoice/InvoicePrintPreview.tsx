import { Shirt } from 'lucide-react'
import { APP_CONFIG } from '../../config/env'
import type { Invoice, InvoiceItemSnapshot, InvoiceStatus } from '../../types/invoice'
import type { Order } from '../../types/order'
import { formatDateId, formatRupiah, toDateInputValue } from '../../utils/format'
import { calculateInvoiceGrandTotal } from '../../utils/pricing'

interface InvoicePrintPreviewProps {
  order: Order
  existingInvoice: Invoice | null
  itemsOverride?: InvoiceItemSnapshot[]
  invoiceNumber: string
  dueDate: string
  discountAmount: number
  shippingCost: number
  dpAmount: number
  status: InvoiceStatus
  paymentNotes: string
}

const STATUS_STYLE: Record<InvoiceStatus, string> = {
  DRAFT: 'border-slate-300 bg-slate-100 text-slate-700',
  ISSUED: 'border-sky-300 bg-sky-50 text-sky-800',
  PARTIAL: 'border-amber-300 bg-amber-50 text-amber-800',
  PAID: 'border-emerald-300 bg-emerald-50 text-emerald-800',
  VOID: 'border-rose-300 bg-rose-50 text-rose-700',
}

export function InvoicePrintPreview({
  order,
  existingInvoice,
  itemsOverride,
  invoiceNumber,
  dueDate,
  discountAmount,
  shippingCost,
  dpAmount,
  status,
  paymentNotes,
}: InvoicePrintPreviewProps) {
  const items = itemsOverride ?? (existingInvoice ? existingInvoice.items_snapshot : order.items)
  const subtotal = items.reduce((sum, item) => sum + item.subtotal, 0)
  const totalQty = items.reduce((sum, item) => sum + item.qty, 0)
  const issueDate = existingInvoice?.issue_date ?? toDateInputValue()
  const grandTotal = calculateInvoiceGrandTotal(subtotal, discountAmount, shippingCost)
  const remainingBalance = status === 'PAID' ? 0 : Math.max(0, grandTotal - dpAmount)

  return (
    <article className="print-surface rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
      {/* Header Invoice */}
      <div className="print-avoid-break flex flex-col justify-between gap-4 border-b-2 border-slate-900 pb-5 sm:flex-row sm:items-start print:flex-row print:items-start">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white">
            <Shirt className="h-6 w-6" />
          </div>
          <div>
            <h3 className="text-lg font-extrabold text-slate-900">{APP_CONFIG.brandName}</h3>
            <p className="text-xs text-slate-500">{APP_CONFIG.brandAddress}</p>
            <p className="text-xs text-slate-500">
              {APP_CONFIG.brandPhone} • {APP_CONFIG.brandEmail}
            </p>
          </div>
        </div>

        <div className="sm:text-right print:text-right">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-slate-400">
            Invoice
          </p>
          <p className="mt-0.5 font-mono text-xl font-extrabold text-slate-900">
            {invoiceNumber}
          </p>
          <span
            className={`mt-2 inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${STATUS_STYLE[status]}`}
          >
            STATUS: {status}
          </span>
        </div>
      </div>

      {/* Info tagihan & tanggal */}
      <div className="print-avoid-break mt-6 grid grid-cols-1 gap-5 text-xs sm:grid-cols-2 print:grid-cols-2">
        <div>
          <p className="font-bold uppercase tracking-wider text-slate-400">Ditagihkan Kepada</p>
          <p className="mt-1.5 text-sm font-bold text-slate-900">
            {existingInvoice?.customer_name ?? order.customer_name}
          </p>
          <p className="mt-0.5 text-slate-600">
            {existingInvoice?.customer_phone ?? order.customer_phone}
          </p>
          <p className="mt-0.5 text-slate-600">
            {existingInvoice?.shipping_address ?? order.shipping_address}
          </p>
        </div>

        <div className="space-y-1.5 sm:text-right print:text-right">
          <div className="flex justify-between sm:justify-end sm:gap-6 print:justify-end print:gap-6">
            <span className="text-slate-500">Ref. Order:</span>
            <span className="font-mono font-bold text-slate-900">
              {existingInvoice?.order_code ?? order.order_code}
            </span>
          </div>
          <div className="flex justify-between sm:justify-end sm:gap-6 print:justify-end print:gap-6">
            <span className="text-slate-500">Tanggal Terbit:</span>
            <span className="font-semibold text-slate-900">{formatDateId(issueDate)}</span>
          </div>
          <div className="flex justify-between sm:justify-end sm:gap-6 print:justify-end print:gap-6">
            <span className="text-slate-500">Jatuh Tempo:</span>
            <span className="font-bold text-slate-900">{formatDateId(dueDate)}</span>
          </div>
        </div>
      </div>

      {/* Tabel item invoice */}
      <div className="mt-6 overflow-x-auto print:overflow-visible">
        <table className="w-full min-w-[480px] border-collapse text-left text-xs print:min-w-0">
          <thead>
            <tr className="border-y border-slate-200 bg-slate-50 text-slate-600">
              <th className="py-2.5 pl-3 pr-2 font-bold">Deskripsi Jersey</th>
              <th className="px-2 py-2.5 text-center font-bold">Ukuran</th>
              <th className="px-2 py-2.5 text-right font-bold">Harga</th>
              <th className="px-2 py-2.5 text-center font-bold">Qty</th>
              <th className="py-2.5 pl-2 pr-3 text-right font-bold">Subtotal</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {items.map((item) => (
              <tr key={item.id}>
                <td className="py-3 pl-3 pr-2 align-top">
                  <p className="font-semibold text-slate-900">{item.product_name}</p>
                  {item.custom_note && (
                    <p className="mt-0.5 text-[11px] text-slate-500">
                      Custom: {item.custom_note}
                    </p>
                  )}
                </td>
                <td className="px-2 py-3 text-center align-top font-semibold text-slate-700">
                  {item.size}
                </td>
                <td className="px-2 py-3 text-right align-top text-slate-600">
                  {formatRupiah(item.unit_price)}
                </td>
                <td className="px-2 py-3 text-center align-top font-semibold text-slate-900">
                  {item.qty}
                </td>
                <td className="py-3 pl-2 pr-3 text-right align-top font-bold text-slate-900">
                  {formatRupiah(item.subtotal)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Ringkasan & info pembayaran */}
      <div className="print-avoid-break mt-6 flex flex-col gap-6 border-t border-slate-200 pt-5 sm:flex-row sm:items-start sm:justify-between print:flex-row print:items-start print:justify-between">
        <div className="max-w-sm space-y-2 text-xs text-slate-600">
          <div className="rounded-xl bg-slate-50 p-3">
            <p className="font-bold text-slate-800">Informasi Transfer Bank</p>
            <p className="mt-1">
              {APP_CONFIG.bankInfo.bankName} —{' '}
              <span className="font-mono font-bold text-slate-900">
                {APP_CONFIG.bankInfo.accountNumber}
              </span>
            </p>
            <p>a.n. {APP_CONFIG.bankInfo.accountHolder}</p>
          </div>
          {paymentNotes && (
            <p className="text-[11px] leading-relaxed text-slate-500">
              <span className="font-semibold text-slate-700">Catatan:</span> {paymentNotes}
            </p>
          )}
        </div>

        <div className="w-full space-y-2 text-xs sm:w-64 print:w-64 print:shrink-0">
          <div className="flex justify-between text-slate-600">
            <span>Subtotal ({totalQty} pcs)</span>
            <span className="font-semibold text-slate-900">{formatRupiah(subtotal)}</span>
          </div>
          <div className="flex justify-between text-slate-600">
            <span>Diskon</span>
            <span className="font-semibold text-emerald-700">
              - {formatRupiah(discountAmount)}
            </span>
          </div>
          <div className="flex justify-between text-slate-600">
            <span>Ongkos Kirim</span>
            <span className="font-semibold text-slate-900">{formatRupiah(shippingCost)}</span>
          </div>
          <div className="flex items-baseline justify-between border-t-2 border-slate-900 pt-2.5 text-sm">
            <span className="font-extrabold text-slate-900">Total Tagihan</span>
            <span className="font-extrabold text-emerald-700">
              {formatRupiah(grandTotal)}
            </span>
          </div>
          {(status === 'PARTIAL' || dpAmount > 0) && (
            <>
              <div className="flex justify-between text-amber-800">
                <span>Sudah Dibayar (DP)</span>
                <span className="font-bold">- {formatRupiah(dpAmount)}</span>
              </div>
              <div className="flex items-baseline justify-between border-t border-slate-300 pt-2 text-sm">
                <span className="font-extrabold text-slate-900">Sisa Pelunasan</span>
                <span className="font-extrabold text-rose-700">
                  {formatRupiah(remainingBalance)}
                </span>
              </div>
            </>
          )}
        </div>
      </div>

      <p className="mt-8 border-t border-slate-100 pt-4 text-center text-[11px] text-slate-400">
        Terima kasih atas kepercayaan Anda memesan di {APP_CONFIG.brandName}. Invoice ini sah
        dan dicetak secara elektronik.
      </p>
    </article>
  )
}
