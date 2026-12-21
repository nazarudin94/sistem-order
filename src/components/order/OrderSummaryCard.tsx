import { Info, Send } from 'lucide-react'
import type { OrderPriceSummary } from '../../types/order'

interface OrderSummaryCardProps {
  summary: OrderPriceSummary
  itemCount: number
  isSubmitting: boolean
  onSubmit: () => void
  onSaveDraft: () => void
}

export function OrderSummaryCard({
  summary,
  itemCount,
  isSubmitting,
  onSubmit,
  onSaveDraft,
}: OrderSummaryCardProps) {
  return (
    <aside className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6 lg:sticky lg:top-20">
      <h2 className="text-base font-bold text-slate-900 sm:text-lg">Ringkasan Pesanan</h2>
      <p className="mt-0.5 text-xs text-slate-500">
        Pastikan model, ukuran, dan jumlah jersey sudah sesuai.
      </p>

      <div className="mt-4 space-y-2.5 border-t border-slate-100 pt-4 text-sm">
        <div className="flex items-center justify-between text-slate-600">
          <span>Baris Item</span>
          <span className="font-semibold text-slate-900">{itemCount} baris</span>
        </div>

        <div className="flex items-center justify-between text-slate-600">
          <span>Total Jumlah (qty)</span>
          <span className="text-lg font-extrabold text-emerald-700">
            {summary.total_qty} pcs
          </span>
        </div>
      </div>

      <div className="mt-4 flex items-start gap-2 rounded-xl bg-slate-50 p-3 text-xs text-slate-600 ring-1 ring-inset ring-slate-200">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
        <p>
          Harga & ongkos kirim akan dikonfirmasi oleh admin melalui invoice resmi sesuai
          spesifikasi pesanan Anda.
        </p>
      </div>

      <div className="mt-5 flex flex-col gap-2.5">
        <button
          type="button"
          onClick={onSubmit}
          disabled={isSubmitting}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3.5 text-sm font-bold text-white shadow-sm shadow-emerald-600/20 transition hover:bg-emerald-700 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
        >
          <Send className="h-4 w-4" />
          {isSubmitting ? 'Mengirim Pesanan...' : 'Kirim Pesanan'}
        </button>

        <button
          type="button"
          onClick={onSaveDraft}
          disabled={isSubmitting}
          className="inline-flex w-full items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
        >
          Simpan sebagai Draft
        </button>
      </div>

      <p className="mt-3 text-center text-[11px] text-slate-400">
        Setelah kirim, Anda langsung mendapat kode pesanan unik untuk disimpan/screenshot.
      </p>
    </aside>
  )
}
