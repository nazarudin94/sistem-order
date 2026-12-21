import { useEffect, useMemo, useState } from 'react'
import { AlertCircle, CheckCircle2, Clock, FileCheck2, Inbox } from 'lucide-react'
import { AdminLayout } from '../components/layout/AdminLayout'
import { InvoiceFormPanel } from '../components/invoice/InvoiceFormPanel'
import { InvoicePrintPreview } from '../components/invoice/InvoicePrintPreview'
import { OrderListPanel } from '../components/invoice/OrderListPanel'
import { invoiceService } from '../services/invoiceService'
import { orderService } from '../services/orderService'
import type { Invoice, InvoiceItemSnapshot, InvoiceStatus } from '../types/invoice'
import type { Order, OrderStatus } from '../types/order'
import { addDaysToDateInput } from '../utils/format'

interface InvoiceFormState {
  due_date: string
  discount_amount: number
  shipping_cost: number
  dp_amount: number
  status: InvoiceStatus
  payment_notes: string
}

function buildInitialForm(order: Order, existingInvoice: Invoice | null): InvoiceFormState {
  if (existingInvoice) {
    return {
      due_date: existingInvoice.due_date,
      discount_amount: existingInvoice.discount_amount,
      shipping_cost: existingInvoice.shipping_cost,
      dp_amount: existingInvoice.dp_amount ?? 0,
      status: existingInvoice.status,
      payment_notes: existingInvoice.payment_notes ?? '',
    }
  }
  return {
    due_date: addDaysToDateInput(7),
    discount_amount: order.estimated_discount,
    shipping_cost: order.estimated_shipping,
    dp_amount: 0,
    status: 'ISSUED',
    payment_notes: 'DP minimal 50% untuk memulai proses produksi (estimasi 7-10 hari kerja).',
  }
}

function buildEditableItems(order: Order, existingInvoice: Invoice | null): InvoiceItemSnapshot[] {
  if (existingInvoice) {
    return existingInvoice.items_snapshot.map((item) => ({ ...item }))
  }
  return order.items.map((item) => ({
    id: item.id,
    product_id: item.product_id,
    variant_id: item.variant_id,
    product_name: item.product_name,
    size: item.size,
    unit_price: item.unit_price,
    qty: item.qty,
    subtotal: item.subtotal,
    custom_note: item.custom_note,
  }))
}

export function AdminInvoicesPage() {
  const [orders, setOrders] = useState<Order[]>([])
  const [invoices, setInvoices] = useState<Invoice[]>([])
  const [nextInvoiceNumber, setNextInvoiceNumber] = useState('INV-YYYYMM-0001')

  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null)
  const [editableItems, setEditableItems] = useState<InvoiceItemSnapshot[]>([])
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<OrderStatus | 'ALL'>('ALL')

  const [form, setForm] = useState<InvoiceFormState>({
    due_date: addDaysToDateInput(7),
    discount_amount: 0,
    shipping_cost: 0,
    dp_amount: 0,
    status: 'ISSUED',
    payment_notes: '',
  })

  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [saveMessage, setSaveMessage] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    const loadAll = async () => {
      try {
        setIsLoading(true)
        const [loadedOrders, loadedInvoices, nextInv] = await Promise.all([
          orderService.listOrders(),
          invoiceService.listInvoices(),
          invoiceService.previewNextInvoiceNumber(),
        ])
        if (!active) return
        setOrders(loadedOrders)
        setInvoices(loadedInvoices)
        setNextInvoiceNumber(nextInv)

        if (loadedOrders.length > 0) {
          const initialOrder = loadedOrders[0]
          setSelectedOrderId(initialOrder.id)
          const inv = loadedInvoices.find((i) => i.order_id === initialOrder.id) ?? null
          setEditableItems(buildEditableItems(initialOrder, inv))
          setForm(buildInitialForm(initialOrder, inv))
        }
      } catch (err) {
        if (!active) return
        setError(err instanceof Error ? err.message : 'Gagal memuat data admin.')
      } finally {
        if (active) setIsLoading(false)
      }
    }
    loadAll()
    return () => {
      active = false
    }
  }, [])

  const filteredOrders = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()
    return orders.filter((order) => {
      if (statusFilter !== 'ALL' && order.status !== statusFilter) {
        return false
      }
      if (!query) return true
      return (
        order.order_code.toLowerCase().includes(query) ||
        order.customer_name.toLowerCase().includes(query) ||
        (order.invoice_number?.toLowerCase().includes(query) ?? false)
      )
    })
  }, [orders, searchQuery, statusFilter])

  const selectedOrder = useMemo(
    () => orders.find((o) => o.id === selectedOrderId) ?? null,
    [orders, selectedOrderId],
  )

  const existingInvoice = useMemo(
    () =>
      selectedOrder
        ? invoices.find((inv) => inv.order_id === selectedOrder.id) ?? null
        : null,
    [invoices, selectedOrder],
  )

  const stats = useMemo(() => {
    const pendingCount = orders.filter((o) => o.status === 'PENDING_REVIEW' || o.status === 'DRAFT').length
    const invoicedCount = orders.filter((o) => o.status === 'INVOICED').length
    const paidCount = invoices.filter((i) => i.status === 'PAID').length
    return { total: orders.length, pendingCount, invoicedCount, paidCount }
  }, [orders, invoices])

  const handleSelectOrder = (orderId: string) => {
    const nextOrder = orders.find((o) => o.id === orderId)
    if (!nextOrder) return
    setSelectedOrderId(orderId)
    setSaveMessage(null)
    const inv = invoices.find((i) => i.order_id === orderId) ?? null
    setEditableItems(buildEditableItems(nextOrder, inv))
    setForm(buildInitialForm(nextOrder, inv))
  }

  const handleItemPriceChange = (itemId: string, unitPrice: number) => {
    setEditableItems((prev) =>
      prev.map((item) => {
        if (item.id !== itemId) return item
        const safePrice = Math.max(0, Math.round(unitPrice || 0))
        return {
          ...item,
          unit_price: safePrice,
          subtotal: safePrice * item.qty,
        }
      }),
    )
    setSaveMessage(null)
  }

  const handleFormChange = (patch: Partial<InvoiceFormState>) => {
    setForm((prev) => ({ ...prev, ...patch }))
    setSaveMessage(null)
  }

  const handleSaveInvoice = async () => {
    if (!selectedOrder) return
    try {
      setIsSaving(true)
      setError(null)
      setSaveMessage(null)

      const { invoice, updatedOrder } = await invoiceService.upsertInvoiceForOrder(
        selectedOrder,
        {
          order_id: selectedOrder.id,
          due_date: form.due_date,
          discount_amount: form.discount_amount,
          shipping_cost: form.shipping_cost,
          dp_amount: form.dp_amount,
          status: form.status,
          payment_notes: form.payment_notes,
          items_override: editableItems.map((item) => ({
            id: item.id,
            unit_price: item.unit_price,
          })),
        },
      )

      setEditableItems(invoice.items_snapshot.map((item) => ({ ...item })))

      setOrders((prev) =>
        prev.map((o) => (o.id === updatedOrder.id ? updatedOrder : o)),
      )
      setInvoices((prev) => {
        const exists = prev.some((i) => i.id === invoice.id)
        if (exists) {
          return prev.map((i) => (i.id === invoice.id ? invoice : i))
        }
        return [invoice, ...prev]
      })

      const refreshedNext = await invoiceService.previewNextInvoiceNumber()
      setNextInvoiceNumber(refreshedNext)

      setSaveMessage(
        `Invoice ${invoice.invoice_number} (${invoice.status}) berhasil disimpan. Status order diubah ke INVOICED.`,
      )
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan invoice.')
    } finally {
      setIsSaving(false)
    }
  }

  const handlePrint = () => {
    if (!selectedOrder) {
      window.print()
      return
    }
    const previousTitle = document.title
    const docNum = existingInvoice?.invoice_number ?? nextInvoiceNumber
    document.title = `${docNum} - ${selectedOrder.customer_name}`
    window.print()
    window.setTimeout(() => {
      document.title = previousTitle
    }, 300)
  }

  return (
    <AdminLayout>
      {/* Ringkasan metrik */}
      <section className="no-print mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Total Pesanan</span>
            <Inbox className="h-4 w-4 text-slate-400" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-slate-900">{stats.total}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Perlu Ditinjau</span>
            <Clock className="h-4 w-4 text-amber-500" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-amber-600">{stats.pendingCount}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Sudah Di-invoice</span>
            <FileCheck2 className="h-4 w-4 text-sky-500" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-sky-700">{stats.invoicedCount}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Lunas (PAID)</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-500" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-emerald-700">{stats.paidCount}</p>
        </div>
      </section>

      {error && (
        <div className="no-print mb-4 flex items-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          <AlertCircle className="h-5 w-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {isLoading ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          Memuat daftar pesanan dan invoice...
        </div>
      ) : (
        <div className="print-layout-reset grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start">
          {/* Kolom kiri: daftar pesanan masuk */}
          <div className="no-print lg:col-span-4">
            <OrderListPanel
              orders={filteredOrders}
              selectedOrderId={selectedOrderId}
              searchQuery={searchQuery}
              statusFilter={statusFilter}
              onSearchChange={setSearchQuery}
              onStatusFilterChange={setStatusFilter}
              onSelectOrder={handleSelectOrder}
            />
          </div>

          {/* Kolom kanan: form pengaturan & preview cetak invoice */}
          <div className="print-layout-reset space-y-5 lg:col-span-8">
            {!selectedOrder ? (
              <div className="no-print rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
                Pilih salah satu pesanan masuk di sebelah kiri untuk membuat atau mencetak
                invoice.
              </div>
            ) : (
              <>
                <div className="no-print">
                  <InvoiceFormPanel
                    key={selectedOrder.id}
                    order={selectedOrder}
                    existingInvoice={existingInvoice}
                    editableItems={editableItems}
                    nextInvoiceNumber={nextInvoiceNumber}
                    form={form}
                    isSaving={isSaving}
                    saveMessage={saveMessage}
                    onChange={handleFormChange}
                    onItemPriceChange={handleItemPriceChange}
                    onSave={handleSaveInvoice}
                    onPrint={handlePrint}
                  />
                </div>

                <div>
                  <p className="no-print mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">
                    Pratinjau Invoice (Siap Cetak / PDF)
                  </p>
                  <InvoicePrintPreview
                    order={selectedOrder}
                    existingInvoice={existingInvoice}
                    itemsOverride={editableItems}
                    invoiceNumber={existingInvoice?.invoice_number ?? nextInvoiceNumber}
                    dueDate={form.due_date}
                    discountAmount={form.discount_amount}
                    shippingCost={form.shipping_cost}
                    dpAmount={form.dp_amount}
                    status={form.status}
                    paymentNotes={form.payment_notes}
                  />
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </AdminLayout>
  )
}
