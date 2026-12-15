// src/auth/LoginPage.jsx
// Real login. Redirects back to the page the user came from (location.state.from), otherwise to "/".

import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../shared/AuthContext'
import FormField from './FormField'
import { validateLoginForm } from './validation'

export default function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [busy, setBusy] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setFormError('')
    const found = validateLoginForm({ email, password })
    setErrors(found)
    if (Object.keys(found).length > 0) return

    setBusy(true)
    try {
      await login(email.trim().toLowerCase(), password)
      navigate(location.state?.from?.pathname || '/', { replace: true })
    } catch (err) {
      setFormError(err.message)
      setBusy(false)
    }
  }

  return (
    <section>
      <h1>Log in</h1>

      <form className="form" onSubmit={handleSubmit} noValidate>
        <FormField
          id="email"
          label="Email"
          type="email"
          autoComplete="email"
          value={email}
          error={errors.email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <FormField
          id="password"
          label="Password"
          type="password"
          autoComplete="current-password"
          value={password}
          error={errors.password}
          onChange={(e) => setPassword(e.target.value)}
        />
        {formError && (
          <p className="form-error" role="alert">
            {formError}
          </p>
        )}
        <button type="submit" className="btn" disabled={busy}>
          {busy ? 'Logging in…' : 'Log in'}
        </button>
      </form>

      <p>
        No account yet?{' '}
        <Link to="/register" state={location.state}>
          Register
        </Link>
      </p>
    </section>
  )
}
