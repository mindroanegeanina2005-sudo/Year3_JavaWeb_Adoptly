// src/shared/DevAccountSwitcher.jsx: TEMPORARY. Quick account switching for testing.
// Rendered only in `npm run dev` (see Layout), so these test passwords stay out of production builds.
// Delete this file and its usage in Layout.jsx before the final release.

import { useNavigate } from 'react-router-dom'
import { useAuth } from './AuthContext'

const ACCOUNTS = [
  { label: 'admin', email: 'admin@wtv.ro', password: '123456' },
  { label: 'robert', email: 'mrobertmolcomis@gmail.com', password: '123456' },
  { label: 'user_test', email: 'a@a.com', password: '123456' },
  { label: 'guest (logged out)', email: null },
]

export default function DevAccountSwitcher() {
  const { login, logout } = useAuth()
  const navigate = useNavigate()

  async function handleChange(event) {
    const account = ACCOUNTS[event.target.value]
    event.target.value = '' // back to the "Change account" label
    try {
      await logout()
      if (account.email) await login(account.email, account.password)
      navigate('/')
    } catch (err) {
      window.alert(`Could not switch to ${account.label}: ${err.message}`)
    }
  }

  return (
    <select className="nav-button" defaultValue="" onChange={handleChange} aria-label="Change account">
      <option value="" disabled>
        Change account
      </option>
      {ACCOUNTS.map((account, i) => (
        <option key={account.label} value={i}>
          {account.label}
        </option>
      ))}
    </select>
  )
}
