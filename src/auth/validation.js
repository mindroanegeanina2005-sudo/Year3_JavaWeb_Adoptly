// Form validation for register/login (and profile edit later).
// Each validateX returns '' when valid, or a user-facing message.

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
// Letters (any language, e.g. ș, é), spaces, "-" and "."; must contain a letter.
const NAME_RE = /^[\p{L} .-]+$/u
const HAS_LETTER_RE = /\p{L}/u
const PHONE_RE = /^\d{7,20}$/

const clean = (v) => String(v ?? '').trim()

export function validateFullName(v) {
  const s = clean(v)
  const ok = s.length >= 2 && s.length <= 80 && NAME_RE.test(s) && HAS_LETTER_RE.test(s)
  return ok ? '' : 'Please enter your full name (letters, spaces, "-" and "." only).'
}

export function validateEmail(v) {
  return EMAIL_RE.test(clean(v)) ? '' : 'Please enter a valid email address.'
}

export function validatePassword(v) {
  return String(v ?? '').length >= 6 ? '' : 'Password must be at least 6 characters.'
}

export function validateAddress(v) {
  const s = clean(v)
  const ok = s.length >= 5 && s.length <= 200 && HAS_LETTER_RE.test(s)
  return ok ? '' : 'Please enter your address.'
}

export function validatePhone(v) {
  return PHONE_RE.test(clean(v)) ? '' : 'Please enter a valid phone number (digits only).'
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

// Profile edit: the fields a user may change on their own document (not email, not role).
export function validateProfileForm(form) {
  return collect({
    fullName: validateFullName(form.fullName),
    address: validateAddress(form.address),
    phone: validatePhone(form.phone),
  })
}

export function normalizeProfileForm(form) {
  return { fullName: clean(form.fullName), address: clean(form.address), phone: clean(form.phone) }
}

export function validateEmailChangeForm({ newEmail }, currentEmail) {
  const sameEmail = clean(newEmail).toLowerCase() === clean(currentEmail).toLowerCase()
  return collect({
    newEmail: validateEmail(newEmail) || (sameEmail ? 'This is already your email.' : ''),
  })
}

export function validatePasswordChangeForm({ oldPassword, newPassword }) {
  return collect({
    oldPassword: oldPassword ? '' : 'Please enter your old password.',
    newPassword:
      validatePassword(newPassword) || (newPassword === oldPassword ? 'The new password must be different.' : ''),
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
    phone: clean(form.phone),
  }
}
