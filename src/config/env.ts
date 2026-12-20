/**
 * Konfigurasi environment frontend (AMAN untuk publik).
 * PENTING: Jangan pernah menaruh DATABASE_URL atau kredensial Neon PostgreSQL di folder src/.
 * Semua akses database harus melewati backend API (mis. Cloudflare Pages Functions / Workers).
 */
export const APP_CONFIG = {
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL?.trim() || '',
  brandName: 'GarudaKit Apparel',
  brandTagline: 'Custom Jersey Printing & Teamwear',
  brandAddress: 'Jl. Gelora Olahraga No. 18, Bandung, Jawa Barat',
  brandPhone: '+62 812-3456-7890',
  brandEmail: 'order@garudakit.id',
  bankInfo: {
    bankName: 'BCA',
    accountNumber: '123-456-7890',
    accountHolder: 'GarudaKit Apparel',
  },
} as const

export const USE_REMOTE_API = Boolean(APP_CONFIG.apiBaseUrl)
