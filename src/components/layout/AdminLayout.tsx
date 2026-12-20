import type { ReactNode } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { ExternalLink, FileText, LogOut, Package, ShieldCheck, Tags } from 'lucide-react'
import { APP_CONFIG } from '../../config/env'
import { useAuth } from '../../context/useAuth'

interface AdminLayoutProps {
  children: ReactNode
}

export function AdminLayout({ children }: AdminLayoutProps) {
  const { session, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/admin/login', { replace: true })
  }

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
      isActive
        ? 'bg-emerald-500/20 text-emerald-300 ring-1 ring-inset ring-emerald-400/30'
        : 'text-slate-300 hover:bg-slate-800 hover:text-white'
    }`

  return (
    <div className="print-layout-reset min-h-screen flex flex-col bg-slate-100 text-slate-900">
      <header className="no-print sticky top-0 z-30 border-b border-slate-800 bg-slate-900 text-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-400 ring-1 ring-inset ring-emerald-400/30">
              <ShieldCheck className="h-5 w-5" />
            </span>
            <div className="min-w-0 leading-tight">
              <p className="truncate text-sm font-bold sm:text-base">
                Panel Admin
              </p>
              <p className="truncate text-[11px] text-slate-400">
                {APP_CONFIG.brandName} • {session?.user.email}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <Link
              to="/"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:bg-slate-800"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Halaman Order
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-100 transition hover:bg-rose-600 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Keluar</span>
            </button>
          </div>
        </div>

        {/* Navigasi tab admin */}
        <div className="border-t border-slate-800/80 bg-slate-900/95">
          <nav className="mx-auto flex max-w-7xl items-center gap-2 px-4 py-2 sm:px-6">
            <NavLink to="/admin/invoices" className={navLinkClass}>
              <FileText className="h-3.5 w-3.5" />
              Invoice & Pesanan
            </NavLink>
            <NavLink to="/admin/products" className={navLinkClass}>
              <Package className="h-3.5 w-3.5" />
              Produk Jersey
            </NavLink>
            <NavLink to="/admin/categories" className={navLinkClass}>
              <Tags className="h-3.5 w-3.5" />
              Kategori
            </NavLink>
          </nav>
        </div>
      </header>

      <main className="print-layout-reset flex-1 mx-auto w-full max-w-7xl px-4 py-5 sm:px-6 sm:py-6">
        {children}
      </main>
    </div>
  )
}
