// src/auth/RegisterPage.jsx
// Creates a real account (always an "adopter"), then sends the user back where they came from.

import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../shared/AuthContext'
import FormField from './FormField'
import { normalizeRegisterForm, validateRegisterForm } from './validation'

const EMPTY_FORM = { fullName: '', email: '', password: '', address: '', phone: '' }

export default function RegisterPage() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const [form, setForm] = useState(EMPTY_FORM)
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [busy, setBusy] = useState(false)

  function field(name) {
    return {
      id: name,
      value: form[name],
      error: errors[name],
      onChange: (event) => {
        const { value } = event.target
        setForm((current) => ({ ...current, [name]: value }))
        setErrors((current) => ({ ...current, [name]: '' }))
      },
    }
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setFormError('')
    const found = validateRegisterForm(form)
    setErrors(found)
    if (Object.keys(found).length > 0) return

    setBusy(true)
    try {
      await register(normalizeRegisterForm(form))
      navigate(location.state?.from?.pathname || '/', { replace: true })
    } catch (err) {
      setFormError(err.message)
      setBusy(false)
    }
  }

  return (
    <section>
      <h1>Create your account</h1>

      <form className="form" onSubmit={handleSubmit} noValidate>
        <FormField label="Full name" autoComplete="name" {...field('fullName')} />
        <FormField label="Email" type="email" autoComplete="email" {...field('email')} />
        <FormField
          label="Password"
          type="password"
          autoComplete="new-password"
          hint="At least 6 characters"
          {...field('password')}
        />
        <FormField label="Address" autoComplete="street-address" {...field('address')} />
        <FormField label="Phone" type="tel" inputMode="numeric" autoComplete="tel" {...field('phone')} />
        {formError && (
          <p className="form-error" role="alert">
            {formError}
          </p>
        )}
        <button type="submit" className="btn" disabled={busy}>
          {busy ? 'Creating account…' : 'Register'}
        </button>
      </form>

      <p>
        Already have an account?{' '}
        <Link to="/login" state={location.state}>
          Log in
        </Link>
      </p>
    </section>
  )
}
