export interface AdminUser {
  id: string
  email: string
  name: string
  role: 'ADMIN'
}

export interface AdminSession {
  user: AdminUser
  token: string
  logged_in_at: string
}

export interface LoginCredentials {
  email: string
  password: string
}
