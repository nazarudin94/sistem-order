import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Shirt } from 'lucide-react'
import { APP_CONFIG } from '../../config/env'

const CURRENT_YEAR = new Date().getFullYear()

interface PublicLayoutProps {
  children: ReactNode
}

export function PublicLayout({ children }: PublicLayoutProps) {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <header className="no-print sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/85">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5 group">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm shadow-emerald-600/20 transition group-hover:bg-emerald-700">
              <Shirt className="h-5 w-5" />
            </span>
            <div className="leading-tight">
              <p className="text-sm font-extrabold tracking-tight text-slate-900 sm:text-base">
                {APP_CONFIG.brandName}
              </p>
              <p className="text-[11px] font-medium text-slate-500">
                {APP_CONFIG.brandTagline}
              </p>
            </div>
          </Link>

          {/* <span className="inline-flex items-center rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-600/15">
            Pesan Tanpa Login
          </span> */}
        </div>
      </header>

      <main className="flex-1">{children}</main>

      <footer className="no-print mt-12 border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-6 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div>
            <p className="font-semibold text-slate-700">{APP_CONFIG.brandName}</p>
            <p>{APP_CONFIG.brandAddress}</p>
          </div>
          <div className="flex items-center gap-4">
            <span>© {CURRENT_YEAR}</span>
            <Link
              to="/admin/invoices"
              className="text-slate-400 transition hover:text-slate-600"
            >
              Portal Admin
            </Link>
          </div>
        </div>
      </footer>
    </div>
  )
}
