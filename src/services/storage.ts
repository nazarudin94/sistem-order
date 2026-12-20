export const STORAGE_KEYS = {
  categories: 'garudakit_categories_v1',
  products: 'garudakit_products_v1',
  orders: 'garudakit_orders_v1',
  invoices: 'garudakit_invoices_v1',
  adminSession: 'garudakit_admin_session_v1',
} as const

export function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key)
    if (!raw) return fallback
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

export function writeStorage<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Abaikan error quota / mode privat
  }
}

export function removeStorage(key: string): void {
  try {
    window.localStorage.removeItem(key)
  } catch {
    // Abaikan error
  }
}
