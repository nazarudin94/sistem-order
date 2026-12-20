import { Search } from 'lucide-react'
import type { Order, OrderStatus } from '../../types/order'
import { formatDateId, formatRupiah } from '../../utils/format'

const STATUS_BADGE_MAP: Record<OrderStatus, string> = {
  DRAFT: 'bg-slate-100 text-slate-700',
  PENDING_REVIEW: 'bg-amber-100 text-amber-800',
  INVOICED: 'bg-emerald-100 text-emerald-800',
  CANCELLED: 'bg-rose-100 text-rose-700',
}

interface OrderListPanelProps {
  orders: Order[]
  selectedOrderId: string | null
  searchQuery: string
  statusFilter: OrderStatus | 'ALL'
  onSearchChange: (q: string) => void
  onStatusFilterChange: (status: OrderStatus | 'ALL') => void
  onSelectOrder: (orderId: string) => void
}

export function OrderListPanel({
  orders,
  selectedOrderId,
  searchQuery,
  statusFilter,
  onSearchChange,
  onStatusFilterChange,
  onSelectOrder,
}: OrderListPanelProps) {
  const filterOptions: Array<{ value: OrderStatus | 'ALL'; label: string }> = [
    { value: 'ALL', label: 'Semua' },
    { value: 'PENDING_REVIEW', label: 'Review' },
    { value: 'DRAFT', label: 'Draft' },
    { value: 'INVOICED', label: 'Invoiced' },
  ]

  return (
    <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden flex flex-col">
      <div className="border-b border-slate-100 p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900">Pesanan Masuk</h2>
          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-600">
            {orders.length}
          </span>
        </div>

        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Cari nama atau kode ORD..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-xs outline-none transition focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-100"
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {filterOptions.map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => onStatusFilterChange(option.value)}
              className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition cursor-pointer ${
                statusFilter === option.value
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      <div className="custom-scrollbar max-h-[420px] overflow-y-auto divide-y divide-slate-100 lg:max-h-[640px]">
        {orders.length === 0 ? (
          <div className="p-6 text-center text-xs text-slate-500">
            Tidak ada pesanan yang cocok dengan filter.
          </div>
        ) : (
          orders.map((order) => {
            const isSelected = order.id === selectedOrderId
            return (
              <button
                key={order.id}
                type="button"
                onClick={() => onSelectOrder(order.id)}
                className={`w-full text-left p-4 transition cursor-pointer ${
                  isSelected
                    ? 'bg-emerald-50/80 ring-inset ring-2 ring-emerald-500/40'
                    : 'hover:bg-slate-50'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-mono text-xs font-bold text-slate-900">
                      {order.order_code}
                    </p>
                    <p className="mt-0.5 truncate text-sm font-semibold text-slate-800">
                      {order.customer_name}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      STATUS_BADGE_MAP[order.status]
                    }`}
                  >
                    {order.status}
                  </span>
                </div>

                <div className="mt-2 flex items-center justify-between text-xs text-slate-500">
                  <span>
                    {order.total_qty} pcs • {formatDateId(order.created_at)}
                  </span>
                  <span className="font-bold text-slate-900">
                    {formatRupiah(order.subtotal)}
                  </span>
                </div>

                {order.invoice_number && (
                  <p className="mt-1.5 font-mono text-[11px] font-semibold text-emerald-700">
                    {order.invoice_number}
                  </p>
                )}
              </button>
            )
          })
        )}
      </div>
    </div>
  )
}
