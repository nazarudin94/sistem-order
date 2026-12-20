const currencyFormatter = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
})

export function formatRupiah(amount: number): string {
  return currencyFormatter.format(Number.isFinite(amount) ? amount : 0)
}

const numberInputFormatter = new Intl.NumberFormat('id-ID', {
  maximumFractionDigits: 0,
})

/** Format angka untuk input teks nominal (mis. 25000 -> "25.000"; 0 -> "") */
export function formatNumberInput(value: number): string {
  if (!Number.isFinite(value) || value <= 0) return ''
  return numberInputFormatter.format(Math.floor(value))
}

/** Ambil angka murni dari input teks nominal (mis. "25.000" -> 25000) */
export function parseNumberInput(raw: string): number {
  const digitsOnly = raw.replace(/\D/g, '')
  if (!digitsOnly) return 0
  const parsed = Number.parseInt(digitsOnly, 10)
  return Number.isFinite(parsed) ? parsed : 0
}

export function formatDateId(isoDate: string): string {
  if (!isoDate) return '-'
  const date = new Date(isoDate)
  if (Number.isNaN(date.getTime())) return isoDate
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date)
}

export function formatDateTimeId(isoDate: string): string {
  if (!isoDate) return '-'
  const date = new Date(isoDate)
  if (Number.isNaN(date.getTime())) return isoDate
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date)
}

export function toDateInputValue(date: Date = new Date()): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function addDaysToDateInput(days: number, from: Date = new Date()): string {
  const next = new Date(from)
  next.setDate(next.getDate() + days)
  return toDateInputValue(next)
}

export function getYearMonthPrefix(date: Date = new Date()): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  return `${year}${month}`
}

/** Generate kode dokumen unik berformat PREFIX-YYYYMM-XXXX */
export function generateDocumentCode(
  prefix: 'ORD' | 'INV',
  existingCodes: string[],
  date: Date = new Date(),
): string {
  const ym = getYearMonthPrefix(date)
  const pattern = new RegExp(`^${prefix}-${ym}-(\\d+)$`)
  let maxSeq = 0

  for (const code of existingCodes) {
    const match = code.match(pattern)
    if (match) {
      const seq = Number.parseInt(match[1], 10)
      if (!Number.isNaN(seq) && seq > maxSeq) {
        maxSeq = seq
      }
    }
  }

  return `${prefix}-${ym}-${String(maxSeq + 1).padStart(4, '0')}`
}

export function generateLocalId(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`
}
