import { useEffect, useMemo, useState, type FormEvent } from 'react'
import {
  AlertCircle,
  CheckCircle2,
  Edit3,
  Package,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react'
import { AdminLayout } from '../components/layout/AdminLayout'
import { catalogService } from '../services/catalogService'
import { categoryService } from '../services/categoryService'
import type {
  Category,
  JerseySize,
  ProductVariantInput,
  ProductWithVariants,
  SaveProductInput,
} from '../types/catalog'
import { formatRupiah } from '../utils/format'

const SIZE_OPTIONS: JerseySize[] = ['XS', 'S', 'M', 'L', 'XL', 'XXL', '3XL']

function createDefaultForm(): SaveProductInput {
  return {
    sku: '',
    name: '',
    category: 'Futsal & Sepak Bola',
    description: '',
    material: 'Milano Dry-Fit 160gsm',
    base_price: 135000,
    is_active: true,
    accent_color: '#059669',
    badge: '',
    variants: [
      { size: 'S', price_adjustment: 0, is_available: true },
      { size: 'M', price_adjustment: 0, is_available: true },
      { size: 'L', price_adjustment: 0, is_available: true },
      { size: 'XL', price_adjustment: 0, is_available: true },
      { size: 'XXL', price_adjustment: 15000, is_available: true },
    ],
  }
}

export function AdminProductsPage() {
  const [products, setProducts] = useState<ProductWithVariants[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')

  const [editingId, setEditingId] = useState<string | null>(null)
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [form, setForm] = useState<SaveProductInput>(createDefaultForm)

  const [isSaving, setIsSaving] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    const fetchProducts = async () => {
      try {
        const [productData, categoryData] = await Promise.all([
          catalogService.listAllProducts(),
          categoryService.listAllCategories().catch(() => [] as Category[]),
        ])
        if (!active) return
        setProducts(productData)
        setCategories(categoryData)
      } catch (err) {
        if (!active) return
        setError(err instanceof Error ? err.message : 'Gagal memuat daftar produk.')
      } finally {
        if (active) setIsLoading(false)
      }
    }
    fetchProducts()
    return () => {
      active = false
    }
  }, [])

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return products
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q),
    )
  }, [products, searchQuery])

  const openCreateForm = () => {
    setEditingId(null)
    setForm(createDefaultForm())
    setError(null)
    setSuccessMessage(null)
    setIsFormOpen(true)
  }

  const openEditForm = (product: ProductWithVariants) => {
    setEditingId(product.id)
    setForm({
      sku: product.sku,
      name: product.name,
      category: product.category,
      description: product.description,
      material: product.material,
      base_price: product.base_price,
      is_active: product.is_active,
      accent_color: product.accent_color,
      badge: product.badge ?? '',
      variants: product.variants.map((v) => ({
        id: v.id,
        size: v.size,
        sku: v.sku,
        price_adjustment: v.price_adjustment,
        is_available: v.is_available,
      })),
    })
    setError(null)
    setSuccessMessage(null)
    setIsFormOpen(true)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const closeForm = () => {
    setIsFormOpen(false)
    setEditingId(null)
    setError(null)
  }

  const handleAddVariant = () => {
    const usedSizes = new Set(form.variants.map((v) => v.size))
    const nextSize = SIZE_OPTIONS.find((s) => !usedSizes.has(s)) ?? 'L'
    setForm((prev) => ({
      ...prev,
      variants: [
        ...prev.variants,
        { size: nextSize, price_adjustment: 0, is_available: true },
      ],
    }))
  }

  const handleUpdateVariant = (index: number, patch: Partial<ProductVariantInput>) => {
    setForm((prev) => ({
      ...prev,
      variants: prev.variants.map((v, idx) => (idx === index ? { ...v, ...patch } : v)),
    }))
  }

  const handleRemoveVariant = (index: number) => {
    setForm((prev) => ({
      ...prev,
      variants: prev.variants.length <= 1 ? prev.variants : prev.variants.filter((_, idx) => idx !== index),
    }))
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    setSuccessMessage(null)

    if (!form.sku.trim() || !form.name.trim() || !form.category.trim()) {
      setError('SKU, nama produk, dan kategori wajib diisi.')
      return
    }
    if (form.variants.length === 0) {
      setError('Minimal harus ada 1 ukuran/varian.')
      return
    }

    try {
      setIsSaving(true)
      if (editingId) {
        const updated = await catalogService.updateProduct(editingId, form)
        setProducts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)))
        setSuccessMessage(`Produk "${updated.name}" berhasil diperbarui.`)
      } else {
        const created = await catalogService.createProduct(form)
        setProducts((prev) => [created, ...prev])
        setSuccessMessage(`Produk "${created.name}" berhasil ditambahkan.`)
      }
      setIsFormOpen(false)
      setEditingId(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan produk.')
    } finally {
      setIsSaving(false)
    }
  }

  const handleToggleActive = async (product: ProductWithVariants) => {
    setError(null)
    setSuccessMessage(null)
    try {
      const updated = await catalogService.updateProduct(product.id, {
        sku: product.sku,
        name: product.name,
        category: product.category,
        description: product.description,
        material: product.material,
        base_price: product.base_price,
        is_active: !product.is_active,
        accent_color: product.accent_color,
        badge: product.badge ?? '',
        variants: product.variants.map((v) => ({
          id: v.id,
          size: v.size,
          sku: v.sku,
          price_adjustment: v.price_adjustment,
          is_available: v.is_available,
        })),
      })
      setProducts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)))
      setSuccessMessage(
        `Status "${updated.name}" diubah menjadi ${updated.is_active ? 'Aktif' : 'Nonaktif'}.`,
      )
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengubah status produk.')
    }
  }

  const handleDelete = async (product: ProductWithVariants) => {
    const confirmed = window.confirm(
      `Hapus produk "${product.name}" (${product.sku})?\nJika produk sudah pernah dipesan, sistem akan menyarankan untuk menonaktifkannya saja.`,
    )
    if (!confirmed) return

    setError(null)
    setSuccessMessage(null)
    try {
      setDeletingId(product.id)
      await catalogService.deleteProduct(product.id)
      setProducts((prev) => prev.filter((p) => p.id !== product.id))
      setSuccessMessage(`Produk "${product.name}" berhasil dihapus.`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menghapus produk.')
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <AdminLayout>
      {/* Header aksi */}
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-lg font-extrabold text-slate-900 sm:text-xl">
            Kelola Produk Jersey
          </h1>
          <p className="text-xs text-slate-500">
            Tambah, ubah harga, atur ukuran/varian, atau nonaktifkan model jersey.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateForm}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-700 cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          Tambah Produk
        </button>
      </div>

      {error && (
        <div className="mb-4 flex items-start gap-2 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {successMessage && (
        <div className="mb-4 flex items-start gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-800">
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
          <span>{successMessage}</span>
        </div>
      )}

      {/* Form Tambah / Edit Produk */}
      {isFormOpen && (
        <form
          onSubmit={handleSubmit}
          className="mb-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6"
        >
          <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="text-base font-bold text-slate-900">
              {editingId ? 'Edit Produk Jersey' : 'Tambah Produk Jersey Baru'}
            </h2>
            <button
              type="button"
              onClick={closeForm}
              className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
              aria-label="Tutup form"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                SKU Produk <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={form.sku}
                onChange={(e) => setForm((prev) => ({ ...prev, sku: e.target.value }))}
                placeholder="JRS-FUT-NEW"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-mono uppercase outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Nama Produk <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
                placeholder="Jersey Futsal Elite"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Kategori <span className="text-rose-500">*</span>
              </label>
              {categories.length > 0 ? (
                <select
                  required
                  value={form.category}
                  onChange={(e) => setForm((prev) => ({ ...prev, category: e.target.value }))}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                >
                  {!categories.some((c) => c.name === form.category) && form.category && (
                    <option value={form.category}>{form.category}</option>
                  )}
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.name}>
                      {cat.name}
                      {cat.is_active ? '' : ' (Nonaktif)'}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type="text"
                  required
                  value={form.category}
                  onChange={(e) => setForm((prev) => ({ ...prev, category: e.target.value }))}
                  placeholder="Futsal & Sepak Bola"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                />
              )}
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Harga Dasar (Rp) <span className="text-rose-500">*</span>
              </label>
              <input
                type="number"
                required
                min={0}
                step={1000}
                value={form.base_price}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    base_price: Math.max(0, Number(e.target.value) || 0),
                  }))
                }
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-semibold outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Bahan / Material
              </label>
              <input
                type="text"
                value={form.material}
                onChange={(e) => setForm((prev) => ({ ...prev, material: e.target.value }))}
                placeholder="Milano Dry-Fit 160gsm"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Badge
                </label>
                <input
                  type="text"
                  value={form.badge ?? ''}
                  onChange={(e) => setForm((prev) => ({ ...prev, badge: e.target.value }))}
                  placeholder="Terlaris"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Warna Aksen
                </label>
                <input
                  type="color"
                  value={form.accent_color}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, accent_color: e.target.value }))
                  }
                  className="h-[38px] w-full cursor-pointer rounded-xl border border-slate-300 bg-white p-1"
                />
              </div>
            </div>

            <div className="sm:col-span-2 lg:col-span-3">
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Deskripsi Singkat
              </label>
              <textarea
                rows={2}
                value={form.description}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, description: e.target.value }))
                }
                placeholder="Detail cutting, kenyamanan bahan, atau keunggulan produk..."
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
              />
            </div>

            <div className="sm:col-span-2 lg:col-span-3">
              <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={form.is_active}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, is_active: e.target.checked }))
                  }
                  className="h-4 w-4 rounded border-slate-300 accent-emerald-600"
                />
                Produk aktif (tampil di halaman pemesanan konsumen)
              </label>
            </div>
          </div>

          {/* Daftar varian ukuran */}
          <div className="mt-5 border-t border-slate-100 pt-4">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">
                Varian Ukuran ({form.variants.length})
              </h3>
              <button
                type="button"
                onClick={handleAddVariant}
                className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-200 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                Tambah Ukuran
              </button>
            </div>

            <div className="space-y-2.5">
              {form.variants.map((variant, idx) => (
                <div
                  key={variant.id ?? `new_${idx}`}
                  className="grid grid-cols-12 items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 p-2.5"
                >
                  <div className="col-span-3 sm:col-span-2">
                    <select
                      value={variant.size}
                      onChange={(e) =>
                        handleUpdateVariant(idx, { size: e.target.value as JerseySize })
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs font-bold outline-none focus:border-emerald-500"
                    >
                      {SIZE_OPTIONS.map((sz) => (
                        <option key={sz} value={sz}>
                          {sz}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="col-span-5 sm:col-span-4">
                    <input
                      type="number"
                      step={1000}
                      value={variant.price_adjustment}
                      onChange={(e) =>
                        handleUpdateVariant(idx, {
                          price_adjustment: Math.round(Number(e.target.value) || 0),
                        })
                      }
                      placeholder="Selisih harga"
                      title="Selisih harga dari harga dasar (Rp)"
                      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-emerald-500"
                    />
                  </div>

                  <div className="col-span-3 sm:col-span-4">
                    <label className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-medium text-slate-700">
                      <input
                        type="checkbox"
                        checked={variant.is_available}
                        onChange={(e) =>
                          handleUpdateVariant(idx, { is_available: e.target.checked })
                        }
                        className="h-3.5 w-3.5 accent-emerald-600"
                      />
                      <span className="hidden sm:inline">Tersedia</span>
                      <span className="sm:hidden">Ada</span>
                    </label>
                  </div>

                  <div className="col-span-1 sm:col-span-2 flex justify-end">
                    <button
                      type="button"
                      onClick={() => handleRemoveVariant(idx)}
                      disabled={form.variants.length <= 1}
                      className="rounded-lg p-1.5 text-rose-600 transition hover:bg-rose-100 disabled:opacity-30 cursor-pointer"
                      aria-label="Hapus ukuran"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
            <p className="mt-1.5 text-[11px] text-slate-400">
              Kolom angka adalah selisih harga terhadap harga dasar (contoh: 15000 untuk XXL
              +Rp15.000).
            </p>
          </div>

          <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={closeForm}
              className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-emerald-700 disabled:opacity-60 cursor-pointer"
            >
              {isSaving
                ? 'Menyimpan...'
                : editingId
                  ? 'Simpan Perubahan'
                  : 'Simpan Produk'}
            </button>
          </div>
        </form>
      )}

      {/* Search bar */}
      <div className="mb-4 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari nama produk, SKU, atau kategori..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm outline-none transition focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-100"
          />
        </div>
      </div>

      {/* Daftar produk */}
      {isLoading ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          Memuat daftar produk...
        </div>
      ) : filteredProducts.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
          <Package className="mx-auto mb-2 h-8 w-8 text-slate-300" />
          Belum ada produk yang cocok.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filteredProducts.map((product) => (
            <article
              key={product.id}
              className={`rounded-2xl border bg-white p-4 shadow-sm transition sm:p-5 ${
                product.is_active ? 'border-slate-200' : 'border-slate-200 opacity-75'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className="h-3 w-3 shrink-0 rounded-full ring-2 ring-white shadow-sm"
                      style={{ backgroundColor: product.accent_color }}
                    />
                    <span className="font-mono text-[11px] font-bold text-slate-500">
                      {product.sku}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        product.is_active
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-slate-200 text-slate-600'
                      }`}
                    >
                      {product.is_active ? 'AKTIF' : 'NONAKTIF'}
                    </span>
                    {product.badge && (
                      <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                        {product.badge}
                      </span>
                    )}
                  </div>
                  <h3 className="mt-1.5 text-base font-bold text-slate-900">
                    {product.name}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {product.category}
                    {product.material ? ` • ${product.material}` : ''}
                  </p>
                </div>

                <p className="shrink-0 text-right text-sm font-extrabold text-emerald-700">
                  {formatRupiah(product.base_price)}
                </p>
              </div>

              {product.description && (
                <p className="mt-2.5 text-xs leading-relaxed text-slate-600">
                  {product.description}
                </p>
              )}

              {/* Chips varian ukuran */}
              <div className="mt-3 flex flex-wrap gap-1.5">
                {product.variants.map((v) => (
                  <span
                    key={v.id}
                    className={`rounded-lg px-2 py-1 text-[11px] font-semibold ${
                      v.is_available
                        ? 'bg-slate-100 text-slate-700'
                        : 'bg-rose-50 text-rose-400 line-through'
                    }`}
                  >
                    {v.size}
                    {v.price_adjustment > 0 ? ` +${v.price_adjustment / 1000}k` : ''}
                  </span>
                ))}
              </div>

              {/* Tombol aksi */}
              <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
                <button
                  type="button"
                  onClick={() => openEditForm(product)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-800 cursor-pointer"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => handleToggleActive(product)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 cursor-pointer"
                >
                  {product.is_active ? 'Nonaktifkan' : 'Aktifkan'}
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(product)}
                  disabled={deletingId === product.id}
                  className="ml-auto inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-rose-600 transition hover:bg-rose-50 disabled:opacity-50 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  {deletingId === product.id ? 'Menghapus...' : 'Hapus'}
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </AdminLayout>
  )
}
