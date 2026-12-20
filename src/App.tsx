import { Navigate, Route, Routes } from 'react-router-dom'
import { ProtectedRoute } from './components/auth/ProtectedRoute'
import { AdminCategoriesPage } from './pages/AdminCategoriesPage'
import { AdminInvoicesPage } from './pages/AdminInvoicesPage'
import { AdminLoginPage } from './pages/AdminLoginPage'
import { AdminProductsPage } from './pages/AdminProductsPage'
import { OrderPage } from './pages/OrderPage'

export function App() {
  return (
    <Routes>
      {/* Halaman publik konsumen — tanpa login */}
      <Route path="/" element={<OrderPage />} />
      <Route path="/order" element={<OrderPage />} />

      {/* Area admin terpisah */}
      <Route path="/admin/login" element={<AdminLoginPage />} />
      <Route element={<ProtectedRoute />}>
        <Route path="/admin/invoices" element={<AdminInvoicesPage />} />
        <Route path="/admin/products" element={<AdminProductsPage />} />
        <Route path="/admin/categories" element={<AdminCategoriesPage />} />
      </Route>

      {/* Fallback rute tidak dikenal */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default App
