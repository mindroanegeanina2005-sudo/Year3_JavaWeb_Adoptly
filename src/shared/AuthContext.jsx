// src/shared/AuthContext.jsx
// Real Firebase Auth + the users/{uid} profile document. Use it everywhere via useAuth():
//
//   const { user, profile, role, loading, login, register, logout } = useAuth()
//
//   user     { uid, email } | null       (null = guest)
//   profile  users/{uid} document | null (live: updates when the document changes)
//   role     "adopter" | "admin" | null  (null = guest)
//   loading  boolean                     (true until auth AND the first profile read are done)
//
//   login(email, password)                              throws Error with a friendly message
//   register({ email, password, fullName, address, phone })   always creates an "adopter"
//   updateProfile({ fullName, address, phone })        throws Error with a friendly message
//   Email change, approved from the CURRENT inbox:
//   requestEmailChange(newEmail, password)   checks the password, then emails an approval link to the current email
//   confirmEmailChange(newEmail)   run after the link is opened (same browser, within ~5 min): changes the email
//   logout()

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import {
  createUserWithEmailAndPassword,
  EmailAuthProvider,
  onAuthStateChanged,
  reauthenticateWithCredential,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signOut,
  updateEmail,
} from 'firebase/auth'
import { doc, onSnapshot, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore'
import { auth, db } from './firebase'
import { friendlyAuthError } from '../auth/authErrors'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let stopProfile = () => {}

    const stopAuth = onAuthStateChanged(auth, (firebaseUser) => {
      stopProfile()
      stopProfile = () => {}

      if (!firebaseUser) {
        setUser(null)
        setProfile(null)
        setLoading(false)
        return
      }

      setUser({ uid: firebaseUser.uid, email: firebaseUser.email })
      // Wait for the profile, otherwise an admin is briefly seen as "adopter".
      setLoading(true)
      stopProfile = onSnapshot(
        doc(db, 'users', firebaseUser.uid),
        (snap) => {
          // Right after register() the document doesn't exist yet; the next snapshot brings it.
          setProfile(snap.exists() ? snap.data() : null)
          // The email changes outside the app (confirmation link), so copy it into the profile here.
          const authEmail = firebaseUser.email?.toLowerCase()
          if (snap.exists() && authEmail && snap.data().email !== authEmail) {
            updateDoc(snap.ref, { email: authEmail }).catch((err) =>
              console.error('[auth] email sync failed', err),
            )
          }
          setLoading(false)
        },
        (error) => {
          console.error('[auth] profile listener failed', error)
          setProfile(null)
          setLoading(false)
        },
      )
    })

    return () => {
      stopProfile()
      stopAuth()
    }
  }, [])

  const login = useCallback(async (email, password) => {
    try {
      await signInWithEmailAndPassword(auth, email, password)
    } catch (err) {
      throw new Error(friendlyAuthError(err))
    }
  }, [])

  const register = useCallback(async ({ email, password, fullName, address, phone }) => {
    let cred
    try {
      cred = await createUserWithEmailAndPassword(auth, email, password)
      await setDoc(doc(db, 'users', cred.user.uid), {
        fullName,
        address,
        phone,
        email,
        role: 'adopter', // never from the form: admins are made by hand in the console
        createdAt: serverTimestamp(),
      })
    } catch (err) {
      // Account created but profile not saved: remove the account so the same email works next try.
      if (cred) {
        await cred.user.delete().catch((deleteErr) => console.error('[auth] rollback failed', deleteErr))
      }
      throw new Error(friendlyAuthError(err))
    }
  }, [])

  // Only these three fields: role and email are never written from the client here.
  const updateProfile = useCallback(
    async ({ fullName, address, phone }) => {
      try {
        await updateDoc(doc(db, 'users', user.uid), { fullName, address, phone })
      } catch (err) {
        throw new Error(friendlyAuthError(err))
      }
    },
    [user],
  )

  const requestEmailChange = useCallback(async (newEmail, password) => {
    const current = auth.currentUser
    try {
      await reauthenticateWithCredential(current, EmailAuthProvider.credential(current.email, password))
    } catch (err) {
      if (err?.code === 'auth/invalid-credential' || err?.code === 'auth/wrong-password') {
        throw new Error('Password is incorrect.')
      }
      throw new Error(friendlyAuthError(err))
    }
    try {
      // Firebase's built-in verification email, used only as a one-time code sent to the current inbox.
      // Firebase's page applies it, then its "Continue" button opens url (ConfirmEmailChangePage).
      const url = `${window.location.origin}/confirm-email-change?${new URLSearchParams({ newEmail })}`
      await sendEmailVerification(current, { url })
    } catch (err) {
      throw new Error(friendlyAuthError(err))
    }
  }, [])

  // Runs on the page Firebase's "Continue" button opens, in the browser where the user is logged in,
  // soon after requestEmailChange (Firebase wants a recent login to change the email).
  const confirmEmailChange = useCallback(async (newEmail) => {
    const current = auth.currentUser
    if (!current) {
      throw new Error('Log in in this browser, then request a new link from your profile.')
    }
    try {
      await current.reload()
      // Proof the link was opened: Firebase's page marked the current email as verified.
      // shortcut: an account whose email was already verified passes without opening the link;
      // upgrade to a custom action URL (needs a deployed domain) to check the link's own code.
      if (!current.emailVerified) {
        throw new Error('Open the link from the email first and click "Complete verification".')
      }
      // shortcut: the new address is not verified (owner's choice); needs email enumeration protection off.
      await updateEmail(current, newEmail)
      await current.getIdToken(true) // so the Firestore rule sees the new email
      await updateDoc(doc(db, 'users', current.uid), { email: newEmail })
    } catch (err) {
      if (!err?.code) throw err
      if (err.code === 'auth/requires-recent-login') {
        throw new Error('The link was opened too late. Request a new one and open it within 5 minutes.')
      }
      throw new Error(
        err.code === 'auth/email-already-in-use' ? 'Another account already uses this email.' : friendlyAuthError(err),
      )
    }
  }, [])

  const logout = useCallback(() => signOut(auth), [])

  const value = useMemo(
    () => ({
      user,
      profile,
      role: user ? (profile?.role ?? 'adopter') : null,
      loading,
      login,
      register,
      updateProfile,
      requestEmailChange,
      confirmEmailChange,
      logout,
    }),
    [user, profile, loading, login, register, updateProfile, requestEmailChange, confirmEmailChange, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth() must be used inside <AuthProvider>.')
  }
  return context
}
