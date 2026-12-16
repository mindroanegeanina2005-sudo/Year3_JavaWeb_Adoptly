// Turns Firebase Auth / Firestore errors into short messages for the user.

const WRONG_LOGIN = 'Email or password is incorrect.'

const MESSAGES = {
  'auth/email-already-in-use': 'An account with this email already exists. Try logging in.',
  'auth/invalid-credential': WRONG_LOGIN,
  'auth/wrong-password': WRONG_LOGIN,
  'auth/user-not-found': WRONG_LOGIN,
  'auth/invalid-email': 'Please enter a valid email address.',
  'auth/weak-password': 'Password must be at least 6 characters.',
  'auth/too-many-requests': 'Too many attempts. Please wait a minute and try again.',
  'auth/network-request-failed': 'Network error. Check your connection.',
  'auth/operation-not-allowed': 'This action is turned off on the server. Please contact the site admin.',
  'permission-denied': 'The server refused to save your data. Please try again later.',
}

export function friendlyAuthError(error) {
  console.error(error) // keep the real cause visible in DevTools
  return MESSAGES[error?.code] ?? 'Something went wrong. Please try again.'
}
