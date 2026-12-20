import { USE_REMOTE_API } from '../config/env'
import { SEED_PRODUCTS } from '../data/seed'
import type { ProductWithVariants } from '../types/catalog'
import { apiFetch } from './apiClient'

/**
 * Layer repository katalog produk jersey.
 * Saat VITE_API_BASE_URL diisi (mis. /api), service ini memanggil endpoint
 * Cloudflare Pages Functions yang terhubung ke Neon PostgreSQL.
 */
export const catalogService = {
  async listProducts(): Promise<ProductWithVariants[]> {
    if (USE_REMOTE_API) {
      return apiFetch<ProductWithVariants[]>('/products')
    }

    // Fallback MVP: gunakan data seed katalog lokal
    return SEED_PRODUCTS.filter((product) => product.is_active)
  },
}
