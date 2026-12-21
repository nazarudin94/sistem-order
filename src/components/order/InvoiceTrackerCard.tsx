import { useState, type FormEvent } from 'react'
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  FileText,
  PackageCheck,
  Search,
  X,
} from 'lucide-react'
import { trackingService, type TrackingResult } from '../../services/trackingService'
import type { InvoiceStatus } from '../../types/invoice'
import type { OrderStatus } from '../../types/order'
import { formatDateId, formatRupiah } from '../../utils/format'

const ORDER_STATUS_STYLE: Record<OrderStatus, string> = {
  DRAFT: 'bg-slate-100 text-slate-700',
  PENDING_REVIEW: 'bg-amber-100 text-amber-800',
  INVOICED: 'bg-sky-100 text-sky-800',
  CANCELLED: 'bg-rose-100 text-rose-700',
}

const INVOICE_STATUS_STYLE: Record<InvoiceStatus, string> = {
  DRAFT: 'bg-slate-100 text-slate-700',
  ISSUED: 'bg-sky-100 text-sky-800',
  PARTIAL: 'bg-amber-100 text-amber-800',
  PAID: 'bg-emerald-100 text-emerald-800',
  VOID: 'bg-rose-100 text-rose-700',
}

const INVOICE_STATUS_LABEL: Record<InvoiceStatus, string> = {
  DRAFT: 'Draft Invoice',
  ISSUED: 'Menunggu Pembayaran',
  PARTIAL: 'DP Dibayar / Sebagian',
  PAID: 'Lunas',
  VOID: 'Dibatalkan',
}

export function InvoiceTrackerCard() {
  const [code, setCode] = useState('')
  const [isSearching, setIsSearching] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<TrackingResult | null>(null)

  const handleSearch = async (e: FormEvent) => {
    e.preventDefault()
    const query = code.trim()
    if (!query) {
      setError('Masukkan kode pesanan (ORD-...) atau nomor invoice (INV-...).')
      return
    }
    try {
      setIsSearching(true)
      setError(null)
      const data = await trackingService.trackByCode(query)
      setResult(data)
    } catch (err) {
      setResult(null)
      setError(err instanceof Error ? err.message : 'Kode tidak ditemukan.')
    } finally {
      setIsSearching(false)
    }
  }

  const handleClear = () => {
    setCode('')
    setError(null)
    setResult(null)
  }

  return (
    <section className="no-print mb-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 className="text-sm font-bold text-slate-900 sm:text-base">
            Lacak Status Pesanan / Invoice
          </h2>
          <p className="text-xs text-slate-500">
            Sudah pernah memesan? Masukkan kode <span className="font-mono font-semibold">ORD-YYYYMM-XXXX</span> atau{' '}
            <span className="font-mono font-semibold">INV-YYYYMM-XXXX</span> tanpa perlu login.
          </p>
        </div>

        <form onSubmit={handleSearch} className="flex w-full gap-2 md:max-w-md">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="Contoh: ORD-202612-0001"
              className="w-full rounded-xl border border-slate-300 bg-slate-50 py-2.5 pl-9 pr-8 font-mono text-xs uppercase outline-none transition focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-100 sm:text-sm"
            />
            {(code || result || error) && (
              <button
                type="button"
                onClick={handleClear}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:bg-slate-200 hover:text-slate-700 cursor-pointer"
                aria-label="Bersihkan pencarian"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
          <button
            type="submit"
            disabled={isSearching}
            className="shrink-0 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-emerald-700 disabled:opacity-60 sm:text-sm cursor-pointer"
          >
            {isSearching ? 'Mencari...' : 'Lacak'}
          </button>
        </form>
      </div>

      {error && (
        <div className="mt-3 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {result && (
        <div className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50/40 p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                {result.invoice ? (
                  <FileText className="h-4 w-4 text-emerald-700" />
                ) : (
                  <Clock className="h-4 w-4 text-amber-600" />
                )}
                <span className="font-mono text-sm font-extrabold text-slate-900">
                  {result.invoice?.invoice_number ?? result.order?.order_code}
                </span>
                {result.invoice ? (
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                      INVOICE_STATUS_STYLE[result.invoice.status]
                    }`}
                  >
                    {result.invoice.status} • {INVOICE_STATUS_LABEL[result.invoice.status]}
                  </span>
                ) : result.order ? (
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                      ORDER_STATUS_STYLE[result.order.status]
                    }`}
                  >
                    {result.order.status}
                  </span>
                ) : null}
              </div>

              <p className="text-xs text-slate-600">
                Pemesan:{' '}
                <span className="font-semibold text-slate-900">
                  {result.invoice?.customer_name ?? result.order?.customer_name}
                </span>{' '}
                ({result.invoice?.customer_phone_masked ?? result.order?.customer_phone_masked})
              </p>
              {result.order && (
                <p className="text-xs text-slate-500">
                  Kode Order:{' '}
                  <span className="font-mono font-semibold text-slate-700">
                    {result.order.order_code}
                  </span>{' '}
                  • Dibuat {formatDateId(result.order.created_at)}
                </p>
              )}
              {result.invoice && (
                <p className="text-xs text-slate-500">
                  Terbit: {formatDateId(result.invoice.issue_date)} • Jatuh Tempo:{' '}
                  <span className="font-semibold text-slate-700">
                    {formatDateId(result.invoice.due_date)}
                  </span>
                </p>
              )}
            </div>

            <div className="rounded-xl bg-white px-4 py-2.5 ring-1 ring-emerald-200/80 sm:text-right">
              {result.invoice ? (
                <>
                  <p className="text-[11px] font-medium text-slate-500">
                    Total Tagihan Invoice
                  </p>
                  <p className="text-lg font-extrabold text-emerald-700">
                    {formatRupiah(result.invoice.grand_total)}
                  </p>
                  {(result.invoice.status === 'PARTIAL' || result.invoice.dp_amount > 0) && (
                    <div className="mt-1 space-y-0.5 border-t border-slate-100 pt-1 text-[11px]">
                      <p className="text-amber-700 font-semibold">
                        DP Masuk: {formatRupiah(result.invoice.dp_amount)}
                      </p>
                      <p className="text-rose-700 font-bold">
                        Sisa:{' '}
                        {formatRupiah(
                          result.invoice.status === 'PAID'
                            ? 0
                            : Math.max(0, result.invoice.grand_total - result.invoice.dp_amount),
                        )}
                      </p>
                    </div>
                  )}
                </>
              ) : (
                <>
                  <p className="text-[11px] font-medium text-slate-500">Total Jumlah</p>
                  <p className="text-lg font-extrabold text-emerald-700">
                    {result.order?.total_qty ?? 0} pcs
                  </p>
                  <p className="mt-0.5 text-[10px] text-slate-500">
                    Menunggu invoice dari admin
                  </p>
                </>
              )}
            </div>
          </div>

          {/* Progress langkah sederhana */}
          <div className="mt-4 grid grid-cols-3 gap-2 text-[11px] font-semibold">
            <div className="flex items-center gap-1.5 rounded-lg bg-white px-2.5 py-2 text-emerald-700 ring-1 ring-emerald-200">
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">Pesanan Masuk</span>
            </div>
            <div
              className={`flex items-center gap-1.5 rounded-lg px-2.5 py-2 ring-1 ${
                result.invoice
                  ? 'bg-white text-emerald-700 ring-emerald-200'
                  : 'bg-slate-100 text-slate-400 ring-slate-200'
              }`}
            >
              <FileText className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">Invoice Terbit</span>
            </div>
            <div
              className={`flex items-center gap-1.5 rounded-lg px-2.5 py-2 ring-1 ${
                result.invoice?.status === 'PAID'
                  ? 'bg-white text-emerald-700 ring-emerald-200'
                  : 'bg-slate-100 text-slate-400 ring-slate-200'
              }`}
            >
              <PackageCheck className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">Lunas / PAID</span>
            </div>
          </div>

          {/* Rincian item */}
          <div className="mt-3 divide-y divide-slate-200/80 rounded-xl bg-white px-3.5 text-xs ring-1 ring-slate-200">
            {(result.invoice ? result.invoice.items_snapshot : (result.order?.items ?? [])).map(
              (item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-2 py-2.5"
                >
                  <div>
                    <p className="font-semibold text-slate-800">
                      {item.product_name} ({item.size}) × {item.qty}
                    </p>
                    {item.custom_note && (
                      <p className="text-[11px] text-slate-500">Custom: {item.custom_note}</p>
                    )}
                  </div>
                  {result.invoice ? (
                    <span className="shrink-0 font-bold text-slate-900">
                      {formatRupiah(item.subtotal)}
                    </span>
                  ) : (
                    <span className="shrink-0 font-semibold text-slate-600">
                      {item.qty} pcs
                    </span>
                  )}
                </div>
              ),
            )}
          </div>

          {result.invoice?.payment_notes && (
            <p className="mt-2.5 text-[11px] text-slate-600">
              <span className="font-semibold text-slate-800">Catatan Pembayaran:</span>{' '}
              {result.invoice.payment_notes}
            </p>
          )}
        </div>
      )}
    </section>
  )
}
