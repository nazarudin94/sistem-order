import { USE_REMOTE_API } from '../config/env'
import { SEED_PRODUCTS } from '../data/seed'
import type { ProductWithVariants, SaveProductInput } from '../types/catalog'
import { generateLocalId } from '../utils/format'
import { apiFetch } from './apiClient'
import { readStorage, STORAGE_KEYS, writeStorage } from './storage'

function loadLocalProducts(): ProductWithVariants[] {
  const existing = readStorage<ProductWithVariants[] | null>(STORAGE_KEYS.products, null)
  if (existing && Array.isArray(existing)) {
    return existing
  }
  writeStorage(STORAGE_KEYS.products, SEED_PRODUCTS)
  return [...SEED_PRODUCTS]
}

function saveLocalProducts(products: ProductWithVariants[]): void {
  writeStorage(STORAGE_KEYS.products, products)
}

/**
 * Layer repository katalog produk jersey.
 * Saat VITE_API_BASE_URL diisi (mis. /api), service ini memanggil endpoint
 * Cloudflare Pages Functions yang terhubung ke Neon PostgreSQL.
 */
export const catalogService = {
  /** Publik: hanya mengembalikan produk aktif */
  async listProducts(): Promise<ProductWithVariants[]> {
    if (USE_REMOTE_API) {
      return apiFetch<ProductWithVariants[]>('/products')
    }
    return loadLocalProducts().filter((product) => product.is_active)
  },

  /** Admin: mengembalikan semua produk (termasuk yang nonaktif) */
  async listAllProducts(): Promise<ProductWithVariants[]> {
    if (USE_REMOTE_API) {
      return apiFetch<ProductWithVariants[]>('/products?include_inactive=true', {
        auth: true,
      })
    }
    return loadLocalProducts()
  },

  async createProduct(input: SaveProductInput): Promise<ProductWithVariants> {
    if (USE_REMOTE_API) {
      return apiFetch<ProductWithVariants>('/products', {
        method: 'POST',
        auth: true,
        body: JSON.stringify(input),
      })
    }

    const products = loadLocalProducts()
    const sku = input.sku.trim().toUpperCase()
    if (products.some((p) => p.sku.toUpperCase() === sku)) {
      throw new Error('SKU produk sudah digunakan.')
    }

    const productId = generateLocalId('prod')
    const newProduct: ProductWithVariants = {
      id: productId,
      sku,
      name: input.name.trim(),
      category: input.category.trim(),
      description: input.description.trim(),
      material: input.material.trim(),
      base_price: Math.max(0, Math.round(input.base_price)),
      is_active: input.is_active,
      accent_color: input.accent_color || '#059669',
      badge: input.badge?.trim() || undefined,
      created_at: new Date().toISOString(),
      variants: input.variants.map((v) => ({
        id: generateLocalId('var'),
        product_id: productId,
        size: v.size,
        sku: (v.sku?.trim() || `${sku}-${v.size}`).toUpperCase(),
        price_adjustment: Math.round(v.price_adjustment || 0),
        is_available: v.is_available,
      })),
    }

    saveLocalProducts([newProduct, ...products])
    return newProduct
  },

  async updateProduct(
    productId: string,
    input: SaveProductInput,
  ): Promise<ProductWithVariants> {
    if (USE_REMOTE_API) {
      return apiFetch<ProductWithVariants>(`/products/${productId}`, {
        method: 'PUT',
        auth: true,
        body: JSON.stringify(input),
      })
    }

    const products = loadLocalProducts()
    const index = products.findIndex((p) => p.id === productId)
    if (index === -1) {
      throw new Error('Produk tidak ditemukan.')
    }

    const sku = input.sku.trim().toUpperCase()
    if (products.some((p) => p.id !== productId && p.sku.toUpperCase() === sku)) {
      throw new Error('SKU produk sudah digunakan oleh produk lain.')
    }

    const updated: ProductWithVariants = {
      ...products[index],
      sku,
      name: input.name.trim(),
      category: input.category.trim(),
      description: input.description.trim(),
      material: input.material.trim(),
      base_price: Math.max(0, Math.round(input.base_price)),
      is_active: input.is_active,
      accent_color: input.accent_color || '#059669',
      badge: input.badge?.trim() || undefined,
      variants: input.variants.map((v) => ({
        id: v.id || generateLocalId('var'),
        product_id: productId,
        size: v.size,
        sku: (v.sku?.trim() || `${sku}-${v.size}`).toUpperCase(),
        price_adjustment: Math.round(v.price_adjustment || 0),
        is_available: v.is_available,
      })),
    }

    products[index] = updated
    saveLocalProducts(products)
    return updated
  },

  async deleteProduct(productId: string): Promise<void> {
    if (USE_REMOTE_API) {
      await apiFetch<{ deleted: boolean }>(`/products/${productId}`, {
        method: 'DELETE',
        auth: true,
      })
      return
    }

    const products = loadLocalProducts()
    saveLocalProducts(products.filter((p) => p.id !== productId))
  },
}
