import { MapPin, MessageSquareText, Phone, User } from 'lucide-react'
import type { CustomerFormInput } from '../../types/order'

interface CustomerFormProps {
  value: CustomerFormInput
  errors: Partial<Record<keyof CustomerFormInput, string>>
  onChange: <K extends keyof CustomerFormInput>(field: K, value: CustomerFormInput[K]) => void
}

export function CustomerForm({ value, errors, onChange }: CustomerFormProps) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
      <div className="mb-4 flex items-center gap-2.5">
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700 font-bold text-sm">
          1
        </span>
        <div>
          <h2 className="text-base font-bold text-slate-900 sm:text-lg">Data Pemesan</h2>
          <p className="text-xs text-slate-500">
            Tidak perlu membuat akun. Kami gunakan data ini untuk konfirmasi pesanan.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="customer_name"
            className="mb-1.5 flex items-center gap-1.5 text-sm font-semibold text-slate-700"
          >
            <User className="h-4 w-4 text-slate-400" />
            Nama Lengkap <span className="text-rose-500">*</span>
          </label>
          <input
            id="customer_name"
            type="text"
            value={value.customer_name}
            onChange={(e) => onChange('customer_name', e.target.value)}
            placeholder="Contoh: Budi Santoso"
            className={`w-full rounded-xl border px-3.5 py-3 text-sm outline-none transition focus:ring-2 ${
              errors.customer_name
                ? 'border-rose-400 bg-rose-50/40 focus:border-rose-500 focus:ring-rose-200'
                : 'border-slate-300 bg-white focus:border-emerald-500 focus:ring-emerald-100'
            }`}
          />
          {errors.customer_name && (
            <p className="mt-1 text-xs font-medium text-rose-600">{errors.customer_name}</p>
          )}
        </div>

        <div>
          <label
            htmlFor="customer_phone"
            className="mb-1.5 flex items-center gap-1.5 text-sm font-semibold text-slate-700"
          >
            <Phone className="h-4 w-4 text-slate-400" />
            Nomor WhatsApp / Kontak <span className="text-rose-500">*</span>
          </label>
          <input
            id="customer_phone"
            type="tel"
            inputMode="tel"
            value={value.customer_phone}
            onChange={(e) => onChange('customer_phone', e.target.value)}
            placeholder="Contoh: 081234567890"
            className={`w-full rounded-xl border px-3.5 py-3 text-sm outline-none transition focus:ring-2 ${
              errors.customer_phone
                ? 'border-rose-400 bg-rose-50/40 focus:border-rose-500 focus:ring-rose-200'
                : 'border-slate-300 bg-white focus:border-emerald-500 focus:ring-emerald-100'
            }`}
          />
          {errors.customer_phone && (
            <p className="mt-1 text-xs font-medium text-rose-600">{errors.customer_phone}</p>
          )}
        </div>

        <div className="sm:col-span-2">
          <label
            htmlFor="shipping_address"
            className="mb-1.5 flex items-center gap-1.5 text-sm font-semibold text-slate-700"
          >
            <MapPin className="h-4 w-4 text-slate-400" />
            Alamat Pengiriman Lengkap <span className="text-rose-500">*</span>
          </label>
          <textarea
            id="shipping_address"
            rows={2}
            value={value.shipping_address}
            onChange={(e) => onChange('shipping_address', e.target.value)}
            placeholder="Jalan, nomor rumah, kelurahan, kecamatan, kota, kode pos"
            className={`w-full rounded-xl border px-3.5 py-3 text-sm outline-none transition focus:ring-2 ${
              errors.shipping_address
                ? 'border-rose-400 bg-rose-50/40 focus:border-rose-500 focus:ring-rose-200'
                : 'border-slate-300 bg-white focus:border-emerald-500 focus:ring-emerald-100'
            }`}
          />
          {errors.shipping_address && (
            <p className="mt-1 text-xs font-medium text-rose-600">{errors.shipping_address}</p>
          )}
        </div>

        <div className="sm:col-span-2">
          <label
            htmlFor="order_notes"
            className="mb-1.5 flex items-center gap-1.5 text-sm font-semibold text-slate-700"
          >
            <MessageSquareText className="h-4 w-4 text-slate-400" />
            Catatan Tambahan <span className="text-xs font-normal text-slate-400">(opsional)</span>
          </label>
          <textarea
            id="order_notes"
            rows={2}
            value={value.notes}
            onChange={(e) => onChange('notes', e.target.value)}
            placeholder="Contoh: Warna dominan hitam-emas, deadline pertandingan tanggal 30"
            className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-3 text-sm outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
          />
        </div>
      </div>
    </section>
  )
}
