// src/admin/AdminPage.jsx
// Route in App.jsx: admin/* -> everything under /admin is handled here.
// Rule: <NavLink>/<Link> and navigate() use ABSOLUTE paths (/admin/...).
//       <Route path="..."> inside <Routes> stays RELATIVE.

import { Link, Navigate, NavLink, Route, Routes } from 'react-router-dom'
import { useAuth } from '../shared/AuthContext'
import PetForm from './PetForm'
import PetList from './PetList'
import RequestList from './RequestList'
import './Admin.css'

const navClass = ({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')

export default function AdminPage() {
  const { user, role, loading } = useAuth()

  if (loading) return <p>Loading...</p>

  if (!user) return <Navigate to="/login" replace />
  if (role !== 'admin') return <Navigate to="/" replace />


  return (
    <section>
      <nav className="admin-nav" aria-label="Admin navigation">
        <div className="admin-nav-left">
          <NavLink to="/admin" end className={navClass}>
            Dashboard
          </NavLink>
          <NavLink to="/admin/pets" end className={navClass}>
            Listings
          </NavLink>
          <NavLink to="/admin/requests" className={navClass}>
            Requests
          </NavLink>
        </div>

        <Link to="/admin/pets/new" className="admin-add-btn">
          Add pet
        </Link>
      </nav>

      <Routes>
        <Route index element={<p>Dashboard (coming later)</p>} />
        <Route path="pets" element={<PetList />} />
        <Route path="pets/new" element={<PetForm />} />
        <Route path="pets/:id/edit" element={<PetForm />} />
        <Route path="requests" element={<RequestList />} />
      </Routes>
    </section>
  )
}