import { USE_REMOTE_API } from '../config/env'
import { SEED_CATEGORIES } from '../data/seed'
import type { Category, ProductWithVariants, SaveCategoryInput } from '../types/catalog'
import { generateLocalId } from '../utils/format'
import { apiFetch } from './apiClient'
import { readStorage, STORAGE_KEYS, writeStorage } from './storage'

function toSlug(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

function loadLocalCategories(): Category[] {
  const existing = readStorage<Category[] | null>(STORAGE_KEYS.categories, null)
  if (existing && Array.isArray(existing)) {
    return existing
  }
  writeStorage(STORAGE_KEYS.categories, SEED_CATEGORIES)
  return [...SEED_CATEGORIES]
}

function saveLocalCategories(categories: Category[]): void {
  writeStorage(STORAGE_KEYS.categories, categories)
}

function countLocalProductsByCategory(categoryName: string): number {
  const products = readStorage<ProductWithVariants[]>(STORAGE_KEYS.products, [])
  return products.filter((p) => p.category === categoryName).length
}

/**
 * Layer repository kategori jersey.
 * Terhubung ke /api/categories (Neon PostgreSQL) saat VITE_API_BASE_URL aktif.
 */
export const categoryService = {
  async listCategories(): Promise<Category[]> {
    if (USE_REMOTE_API) {
      return apiFetch<Category[]>('/categories')
    }
    return loadLocalCategories().filter((c) => c.is_active)
  },

  async listAllCategories(): Promise<Category[]> {
    if (USE_REMOTE_API) {
      return apiFetch<Category[]>('/categories?include_inactive=true', {
        auth: true,
      })
    }
    return loadLocalCategories().map((c) => ({
      ...c,
      product_count: countLocalProductsByCategory(c.name),
    }))
  },

  async createCategory(input: SaveCategoryInput): Promise<Category> {
    if (USE_REMOTE_API) {
      return apiFetch<Category>('/categories', {
        method: 'POST',
        auth: true,
        body: JSON.stringify(input),
      })
    }

    const categories = loadLocalCategories()
    const name = input.name.trim()
    const slug = toSlug(input.slug?.trim() || name)

    if (
      categories.some(
        (c) => c.name.toLowerCase() === name.toLowerCase() || c.slug === slug,
      )
    ) {
      throw new Error('Nama atau slug kategori sudah digunakan.')
    }

    const newCategory: Category = {
      id: generateLocalId('cat'),
      name,
      slug,
      description: input.description.trim(),
      is_active: input.is_active,
      product_count: 0,
      created_at: new Date().toISOString(),
    }

    saveLocalCategories([newCategory, ...categories])
    return newCategory
  },

  async updateCategory(categoryId: string, input: SaveCategoryInput): Promise<Category> {
    if (USE_REMOTE_API) {
      return apiFetch<Category>(`/categories/${categoryId}`, {
        method: 'PUT',
        auth: true,
        body: JSON.stringify(input),
      })
    }

    const categories = loadLocalCategories()
    const index = categories.findIndex((c) => c.id === categoryId)
    if (index === -1) {
      throw new Error('Kategori tidak ditemukan.')
    }

    const name = input.name.trim()
    const slug = toSlug(input.slug?.trim() || name)
    if (
      categories.some(
        (c) =>
          c.id !== categoryId &&
          (c.name.toLowerCase() === name.toLowerCase() || c.slug === slug),
      )
    ) {
      throw new Error('Nama atau slug kategori sudah digunakan.')
    }

    const oldName = categories[index].name
    const updated: Category = {
      ...categories[index],
      name,
      slug,
      description: input.description.trim(),
      is_active: input.is_active,
    }
    categories[index] = updated
    saveLocalCategories(categories)

    // Sinkronisasi nama kategori pada produk lokal jika berubah
    if (oldName !== name) {
      const products = readStorage<ProductWithVariants[] | null>(STORAGE_KEYS.products, null)
      if (products) {
        writeStorage(
          STORAGE_KEYS.products,
          products.map((p) => (p.category === oldName ? { ...p, category: name } : p)),
        )
      }
    }

    return {
      ...updated,
      product_count: countLocalProductsByCategory(name),
    }
  },

  async deleteCategory(categoryId: string): Promise<void> {
    if (USE_REMOTE_API) {
      await apiFetch<{ deleted: boolean }>(`/categories/${categoryId}`, {
        method: 'DELETE',
        auth: true,
      })
      return
    }

    const categories = loadLocalCategories()
    const target = categories.find((c) => c.id === categoryId)
    if (!target) {
      throw new Error('Kategori tidak ditemukan.')
    }
    const usedCount = countLocalProductsByCategory(target.name)
    if (usedCount > 0) {
      throw new Error(
        `Kategori masih digunakan oleh ${usedCount} produk. Ubah kategori produk terlebih dahulu atau nonaktifkan.`,
      )
    }
    saveLocalCategories(categories.filter((c) => c.id !== categoryId))
  },
}
