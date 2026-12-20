export type JerseySize = 'XS' | 'S' | 'M' | 'L' | 'XL' | 'XXL' | '3XL'

export interface Category {
  id: string
  name: string
  slug: string
  description: string
  is_active: boolean
  product_count?: number
  created_at: string
}

export interface SaveCategoryInput {
  name: string
  slug?: string
  description: string
  is_active: boolean
}

export interface Product {
  id: string
  sku: string
  name: string
  category: string
  description: string
  material: string
  base_price: number
  is_active: boolean
  accent_color: string
  badge?: string
  created_at: string
}

export interface ProductVariant {
  id: string
  product_id: string
  size: JerseySize
  sku: string
  /** Selisih harga terhadap base_price (mis. XXL +15.000, 3XL +25.000) */
  price_adjustment: number
  is_available: boolean
}

export interface ProductWithVariants extends Product {
  variants: ProductVariant[]
}

export interface ProductVariantInput {
  id?: string
  size: JerseySize
  sku?: string
  price_adjustment: number
  is_available: boolean
}

export interface SaveProductInput {
  sku: string
  name: string
  category: string
  description: string
  material: string
  base_price: number
  is_active: boolean
  accent_color: string
  badge?: string
  variants: ProductVariantInput[]
}
