import { useState } from 'react'
import { Check, CheckCircle2, Copy, Printer, RotateCcw } from 'lucide-react'
import { APP_CONFIG } from '../../config/env'
import type { Order } from '../../types/order'
import { formatDateTimeId, formatRupiah } from '../../utils/format'

interface OrderConfirmationProps {
  order: Order
  onCreateNew: () => void
}

export function OrderConfirmation({ order, onCreateNew }: OrderConfirmationProps) {
  const [copied, setCopied] = useState(false)

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(order.order_code)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopied(false)
    }
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-6 sm:px-6 sm:py-10">
      <div className="print-surface overflow-hidden rounded-3xl border border-emerald-200 bg-white shadow-lg shadow-emerald-950/5">
        {/* Header sukses */}
        <div className="bg-gradient-to-br from-emerald-600 to-teal-700 px-5 py-6 text-white sm:px-8 sm:py-8">
          <div className="flex items-start gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white/15 backdrop-blur">
              <CheckCircle2 className="h-6 w-6 text-white" />
            </span>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-emerald-100">
                {order.status === 'DRAFT' ? 'Draft Pesanan Tersimpan' : 'Pesanan Berhasil Dikirim'}
              </p>
              <h1 className="mt-1 text-xl font-extrabold sm:text-2xl">
                Terima kasih, {order.customer_name}!
              </h1>
              <p className="mt-1 text-xs text-emerald-100 sm:text-sm">
                Simpan atau screenshot halaman ini sebagai bukti pemesanan Anda.
              </p>
            </div>
          </div>

          <div className="mt-5 flex flex-col gap-2 rounded-2xl bg-white/10 p-4 backdrop-blur sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wider text-emerald-100">
                Kode Pesanan Unik
              </p>
              <p className="mt-0.5 font-mono text-2xl font-extrabold tracking-tight text-white">
                {order.order_code}
              </p>
            </div>
            <button
              type="button"
              onClick={handleCopyCode}
              className="no-print inline-flex items-center justify-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-bold text-emerald-800 transition hover:bg-emerald-50 cursor-pointer"
            >
              {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              {copied ? 'Kode Disalin!' : 'Salin Kode'}
            </button>
          </div>
        </div>

        {/* Detail pemesan */}
        <div className="space-y-5 p-5 sm:p-8">
          <div className="grid grid-cols-1 gap-4 rounded-2xl bg-slate-50 p-4 text-sm sm:grid-cols-2">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                Pemesan & Kontak
              </p>
              <p className="mt-1 font-bold text-slate-900">{order.customer_name}</p>
              <p className="text-slate-600">{order.customer_phone}</p>
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                Status & Waktu
              </p>
              <span className="mt-1 inline-flex items-center rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-800">
                {order.status}
              </span>
              <p className="mt-1 text-xs text-slate-500">{formatDateTimeId(order.created_at)}</p>
            </div>
            <div className="sm:col-span-2">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                Alamat Pengiriman
              </p>
              <p className="mt-1 text-slate-700">{order.shipping_address}</p>
            </div>
            {order.notes && (
              <div className="sm:col-span-2">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                  Catatan
                </p>
                <p className="mt-1 text-slate-700">{order.notes}</p>
              </div>
            )}
          </div>

          {/* Rincian item */}
          <div>
            <h2 className="mb-3 text-sm font-bold text-slate-900">
              Rincian Item Jersey ({order.total_qty} pcs)
            </h2>
            <div className="divide-y divide-slate-200 rounded-2xl border border-slate-200">
              {order.items.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col gap-1 p-3.5 text-sm sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <p className="font-bold text-slate-900">
                      {item.product_name}{' '}
                      <span className="ml-1 rounded bg-slate-100 px-1.5 py-0.5 text-xs font-semibold text-slate-700">
                        Size {item.size}
                      </span>
                    </p>
                    <p className="text-xs text-slate-500">
                      {item.qty} pcs × {formatRupiah(item.unit_price)}
                    </p>
                    {item.custom_note && (
                      <p className="mt-1 text-xs font-medium text-emerald-700">
                        Custom: {item.custom_note}
                      </p>
                    )}
                  </div>
                  <p className="font-bold text-slate-900 sm:text-right">
                    {formatRupiah(item.subtotal)}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Total */}
          <div className="space-y-2 rounded-2xl bg-slate-50 p-4 text-sm">
            <div className="flex justify-between text-slate-600">
              <span>Subtotal</span>
              <span className="font-semibold text-slate-900">{formatRupiah(order.subtotal)}</span>
            </div>
            {order.estimated_discount > 0 && (
              <div className="flex justify-between text-emerald-700">
                <span>Estimasi Diskon Tim</span>
                <span className="font-semibold">- {formatRupiah(order.estimated_discount)}</span>
              </div>
            )}
            <div className="flex justify-between text-slate-600">
              <span>Ongkos Kirim</span>
              <span className="text-xs text-slate-500">Akan dihitung pada invoice admin</span>
            </div>
            <div className="flex items-baseline justify-between border-t border-slate-200 pt-2.5">
              <span className="font-bold text-slate-900">Estimasi Total</span>
              <span className="text-lg font-extrabold text-emerald-700">
                {formatRupiah(order.grand_total)}
              </span>
            </div>
          </div>

          <p className="text-center text-xs text-slate-500">
            Tim {APP_CONFIG.brandName} akan meninjau pesanan Anda dan menerbitkan invoice resmi
            melalui kontak yang tercantum.
          </p>

          {/* Aksi */}
          <div className="no-print flex flex-col gap-2.5 sm:flex-row">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 cursor-pointer"
            >
              <Printer className="h-4 w-4" />
              Cetak / Simpan PDF
            </button>
            <button
              type="button"
              onClick={onCreateNew}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-bold text-white transition hover:bg-emerald-700 cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
              Buat Pesanan Baru
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
