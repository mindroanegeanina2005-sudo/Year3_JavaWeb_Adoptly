// src/auth/guards.jsx
// Route guards. Use as layout routes in App.jsx (<Route element={<RequireAuth />}>...)
// or as wrappers (<RequireAuth><Page /></RequireAuth>).

import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../shared/AuthContext'

const Loading = () => <p className="loading">Loading…</p>

// Guests go to /login and come back here after logging in.
export function RequireAuth({ children }) {
  const { user, loading } = useAuth()
  const location = useLocation()

  if (loading) return <Loading />
  if (!user) return <Navigate to="/login" state={{ from: location }} replace />
  return children ?? <Outlet />
}

// Guests and adopters get the same /404 as any unknown address, so the admin area stays hidden.
export function RequireAdmin({ children }) {
  const { role, loading } = useAuth()

  if (loading) return <Loading />
  if (role !== 'admin') return <Navigate to="/404" replace />
  return children ?? <Outlet />
}

// For /login and /register. Sends logged-in users to where they were headed (or /).
// This runs before the page's own navigate() after login/register, so it owns the redirect.
export function RedirectIfLoggedIn({ children }) {
  const { user, loading } = useAuth()
  const location = useLocation()

  if (loading) return <Loading />
  if (user) return <Navigate to={location.state?.from?.pathname || '/'} replace />
  return children ?? <Outlet />
}
