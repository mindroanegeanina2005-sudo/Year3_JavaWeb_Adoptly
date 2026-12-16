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
//   logout()

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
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
      logout,
    }),
    [user, profile, loading, login, register, updateProfile, logout],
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
