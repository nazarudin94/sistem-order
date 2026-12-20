import { useEffect, useMemo, useState, type FormEvent } from 'react'
import {
  AlertCircle,
  CheckCircle2,
  Edit3,
  Plus,
  Search,
  Tags,
  Trash2,
  X,
} from 'lucide-react'
import { AdminLayout } from '../components/layout/AdminLayout'
import { categoryService } from '../services/categoryService'
import type { Category, SaveCategoryInput } from '../types/catalog'

function toSlugPreview(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

const EMPTY_FORM: SaveCategoryInput = {
  name: '',
  slug: '',
  description: '',
  is_active: true,
}

export function AdminCategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')

  const [isFormOpen, setIsFormOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState<SaveCategoryInput>(EMPTY_FORM)

  const [isSaving, setIsSaving] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    const fetchCategories = async () => {
      try {
        const data = await categoryService.listAllCategories()
        if (!active) return
        setCategories(data)
      } catch (err) {
        if (!active) return
        setError(err instanceof Error ? err.message : 'Gagal memuat daftar kategori.')
      } finally {
        if (active) setIsLoading(false)
      }
    }
    fetchCategories()
    return () => {
      active = false
    }
  }, [])

  const filteredCategories = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return categories
    return categories.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.slug.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q),
    )
  }, [categories, searchQuery])

  const openCreateForm = () => {
    setEditingId(null)
    setForm(EMPTY_FORM)
    setError(null)
    setSuccessMessage(null)
    setIsFormOpen(true)
  }

  const openEditForm = (category: Category) => {
    setEditingId(category.id)
    setForm({
      name: category.name,
      slug: category.slug,
      description: category.description,
      is_active: category.is_active,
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

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    setSuccessMessage(null)

    if (!form.name.trim()) {
      setError('Nama kategori wajib diisi.')
      return
    }

    try {
      setIsSaving(true)
      const payload: SaveCategoryInput = {
        ...form,
        slug: toSlugPreview(form.slug?.trim() || form.name),
      }
      if (editingId) {
        const updated = await categoryService.updateCategory(editingId, payload)
        setCategories((prev) => prev.map((c) => (c.id === updated.id ? updated : c)))
        setSuccessMessage(
          `Kategori "${updated.name}" berhasil diperbarui (produk terkait ikut tersinkron).`,
        )
      } else {
        const created = await categoryService.createCategory(payload)
        setCategories((prev) => [created, ...prev])
        setSuccessMessage(`Kategori "${created.name}" berhasil ditambahkan.`)
      }
      setIsFormOpen(false)
      setEditingId(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan kategori.')
    } finally {
      setIsSaving(false)
    }
  }

  const handleToggleActive = async (category: Category) => {
    setError(null)
    setSuccessMessage(null)
    try {
      const updated = await categoryService.updateCategory(category.id, {
        name: category.name,
        slug: category.slug,
        description: category.description,
        is_active: !category.is_active,
      })
      setCategories((prev) => prev.map((c) => (c.id === updated.id ? updated : c)))
      setSuccessMessage(
        `Status "${updated.name}" diubah menjadi ${updated.is_active ? 'Aktif' : 'Nonaktif'}.`,
      )
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengubah status kategori.')
    }
  }

  const handleDelete = async (category: Category) => {
    const confirmed = window.confirm(
      `Hapus kategori "${category.name}"?\nJika masih dipakai oleh produk, sistem akan menolak penghapusan.`,
    )
    if (!confirmed) return

    setError(null)
    setSuccessMessage(null)
    try {
      setDeletingId(category.id)
      await categoryService.deleteCategory(category.id)
      setCategories((prev) => prev.filter((c) => c.id !== category.id))
      setSuccessMessage(`Kategori "${category.name}" berhasil dihapus.`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menghapus kategori.')
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <AdminLayout>
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-lg font-extrabold text-slate-900 sm:text-xl">
            Kelola Kategori Jersey
          </h1>
          <p className="text-xs text-slate-500">
            Atur kategori untuk pengelompokan produk. Mengubah nama kategori otomatis
            memperbarui produk terkait.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateForm}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-700 cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          Tambah Kategori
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

      {isFormOpen && (
        <form
          onSubmit={handleSubmit}
          className="mb-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6"
        >
          <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="text-base font-bold text-slate-900">
              {editingId ? 'Edit Kategori' : 'Tambah Kategori Baru'}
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

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Nama Kategori <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => {
                  const nextName = e.target.value
                  setForm((prev) => ({
                    ...prev,
                    name: nextName,
                    slug: editingId ? prev.slug : toSlugPreview(nextName),
                  }))
                }}
                placeholder="Mis. Badminton & Voli"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Slug (otomatis)
              </label>
              <input
                type="text"
                value={form.slug ?? ''}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, slug: toSlugPreview(e.target.value) }))
                }
                placeholder="badminton-voli"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Deskripsi Singkat
              </label>
              <textarea
                rows={2}
                value={form.description}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, description: e.target.value }))
                }
                placeholder="Keterangan singkat kategori jersey..."
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={form.is_active}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, is_active: e.target.checked }))
                  }
                  className="h-4 w-4 rounded border-slate-300 accent-emerald-600"
                />
                Kategori aktif
              </label>
            </div>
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
                  : 'Simpan Kategori'}
            </button>
          </div>
        </form>
      )}

      <div className="mb-4 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari nama atau slug kategori..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm outline-none transition focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-100"
          />
        </div>
      </div>

      {isLoading ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          Memuat daftar kategori...
        </div>
      ) : filteredCategories.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
          <Tags className="mx-auto mb-2 h-8 w-8 text-slate-300" />
          Belum ada kategori yang cocok.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredCategories.map((category) => (
            <article
              key={category.id}
              className={`rounded-2xl border bg-white p-4 shadow-sm transition ${
                category.is_active ? 'border-slate-200' : 'border-slate-200 opacity-75'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        category.is_active
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-slate-200 text-slate-600'
                      }`}
                    >
                      {category.is_active ? 'AKTIF' : 'NONAKTIF'}
                    </span>
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">
                      {category.product_count ?? 0} produk
                    </span>
                  </div>
                  <h3 className="mt-2 text-base font-bold text-slate-900">
                    {category.name}
                  </h3>
                  <p className="font-mono text-[11px] text-slate-400">/{category.slug}</p>
                </div>
              </div>

              {category.description && (
                <p className="mt-2 text-xs leading-relaxed text-slate-600">
                  {category.description}
                </p>
              )}

              <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
                <button
                  type="button"
                  onClick={() => openEditForm(category)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-800 cursor-pointer"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => handleToggleActive(category)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 cursor-pointer"
                >
                  {category.is_active ? 'Nonaktifkan' : 'Aktifkan'}
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(category)}
                  disabled={deletingId === category.id}
                  className="ml-auto inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-rose-600 transition hover:bg-rose-50 disabled:opacity-50 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  {deletingId === category.id ? 'Menghapus...' : 'Hapus'}
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </AdminLayout>
  )
}
