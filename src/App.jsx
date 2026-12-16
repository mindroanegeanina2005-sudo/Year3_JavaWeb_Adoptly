// src/App.jsx: route table. Anyone can add or change routes here
// (admin sub-pages can also be nested routes inside AdminPage).

import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './shared/AuthContext'
import Layout from './shared/Layout'
import HomePage from './shared/HomePage'
import NotFoundPage from './shared/NotFoundPage'

import LoginPage from './auth/LoginPage'
import RegisterPage from './auth/RegisterPage'
import ProfilePage from './auth/ProfilePage'
import ConfirmEmailChangePage from './auth/ConfirmEmailChangePage'
import ChangePasswordPage from './auth/ChangePasswordPage'
import { RedirectIfLoggedIn, RequireAdmin, RequireAuth } from './auth/guards'

import QuizPage from './quiz/QuizPage'
import ResultPage from './quiz/ResultPage'

import CatalogPage from './catalog/CatalogPage'
import PetPage from './catalog/PetPage'
import MyRequestsPage from './catalog/MyRequestsPage'
import SpeciesPage from './catalog/SpeciesPage'

import AdminPage from './admin/AdminPage'

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<HomePage />} />

            {/* Member 2: catalog */}
            <Route path="pets" element={<CatalogPage />} />
            <Route path="pets/:petId" element={<PetPage />} />
            <Route path="species" element={<SpeciesPage />} />

            {/* Member 1: quiz + auth */}
            <Route path="quiz" element={<QuizPage />} />
            <Route path="quiz/result" element={<ResultPage />} />
            {/* Opened from links in emails, possibly in another browser, so no guard */}
            <Route path="confirm-email-change" element={<ConfirmEmailChangePage />} />
            <Route path="change-password" element={<ChangePasswordPage />} />

            {/* Logged-in users only */}
            <Route element={<RequireAuth />}>
              <Route path="profile" element={<ProfilePage />} />
              <Route path="my-requests" element={<MyRequestsPage />} />
            </Route>

            {/* Admins only (Member 3: nested routes live inside AdminPage) */}
            <Route element={<RequireAdmin />}>
              <Route path="admin/*" element={<AdminPage />} />
            </Route>

            {/* Guests only */}
            <Route element={<RedirectIfLoggedIn />}>
              <Route path="login" element={<LoginPage />} />
              <Route path="register" element={<RegisterPage />} />
            </Route>

            {/* Unknown addresses (and /admin for non-admins) all end up on /404 */}
            <Route path="404" element={<NotFoundPage />} />
            <Route path="*" element={<Navigate to="/404" replace />} />
          </Route>
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  )
}
