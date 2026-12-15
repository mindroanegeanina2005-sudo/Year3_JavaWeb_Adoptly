// Form validation for register/login (and profile edit later).
// Each validateX returns '' when valid, or a user-facing message.

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const PHONE_CHARS_RE = /^[\d+\s-]+$/

const clean = (v) => String(v ?? '').trim()

export function validateFullName(v) {
  const s = clean(v)
  return s.length >= 2 && s.length <= 80 ? '' : 'Please enter your full name.'
}

export function validateEmail(v) {
  return EMAIL_RE.test(clean(v)) ? '' : 'Please enter a valid email address.'
}

export function validatePassword(v) {
  return String(v ?? '').length >= 6 ? '' : 'Password must be at least 6 characters.'
}

export function validateAddress(v) {
  const s = clean(v)
  return s.length >= 5 && s.length <= 200 ? '' : 'Please enter your address.'
}

export function validatePhone(v) {
  const s = clean(v)
  const digits = s.replace(/\D/g, '').length
  const ok = PHONE_CHARS_RE.test(s) && s.length >= 7 && s.length <= 20 && digits >= 7
  return ok ? '' : 'Please enter a valid phone number.'
}

// Keeps only fields that have an error; {} means the form is valid.
function collect(checks) {
  const errors = {}
  for (const [field, message] of Object.entries(checks)) {
    if (message) errors[field] = message
  }
  return errors
}

export function validateRegisterForm(form) {
  return collect({
    fullName: validateFullName(form.fullName),
    email: validateEmail(form.email),
    password: validatePassword(form.password),
    address: validateAddress(form.address),
    phone: validatePhone(form.phone),
  })
}

export function validateLoginForm({ email, password }) {
  return collect({
    email: validateEmail(email),
    password: password ? '' : 'Please enter your password.',
  })
}

// Run right before register(). The password is left as typed: trimming it here
// but not at login would lock out anyone whose password starts or ends with a space.
export function normalizeRegisterForm(form) {
  return {
    fullName: clean(form.fullName),
    email: clean(form.email).toLowerCase(),
    password: form.password,
    address: clean(form.address),
    phone: clean(form.phone).replace(/\s+/g, ' '),
  }
}
