// src/shared/meetingRequests.js
// Handles meeting request creation and real-time subscription (Firestore with localStorage fallback).

import {
  addDoc,
  collection,
  onSnapshot,
  query,
  serverTimestamp,
  where,
} from 'firebase/firestore'
import { db } from './firebase'

const LOCAL_STORAGE_KEY = 'adoptly_meeting_requests_v1'
const LOCAL_CHANGE_EVENT = 'adoptly:meeting-requests-updated'

export function isDummyFirebaseConfig() {
  const projectId = (import.meta.env.VITE_FIREBASE_PROJECT_ID || '').trim().toLowerCase()
  return !projectId || projectId.includes('dummy') || projectId.includes('local')
}

function readLocalRequests() {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function writeLocalRequests(requests) {
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(requests))
    window.dispatchEvent(new Event(LOCAL_CHANGE_EVENT))
  } catch {
    // Ignore storage quota / private mode failures
  }
}

function saveLocalRequest(payload) {
  const existing = readLocalRequests()
  const record = {
    id: `local-req-${Date.now()}`,
    ...payload,
    createdAtIso: new Date().toISOString(),
  }
  writeLocalRequests([record, ...existing])
  return record
}

export async function createMeetingRequest({
  pet,
  user,
  profile,
  preferredDate,
  preferredTimeSlot,
  phone,
  notes,
}) {
  const cleanPayload = {
    petId: pet.id,
    petName: pet.name || 'Pet',
    petSpecies: pet.species || '',
    petBreed: pet.breed || '',
    petImage: Array.isArray(pet.images) && pet.images[0] ? pet.images[0] : '',
    petLocation: pet.location || 'Shelter',
    adopterId: user.uid,
    adopterName: (profile?.fullName || user.email || 'Adopter').trim(),
    adopterEmail: (profile?.email || user.email || '').trim(),
    adopterPhone: (phone || profile?.phone || '').trim(),
    preferredDate: preferredDate.trim(),
    preferredTimeSlot: preferredTimeSlot.trim(),
    notes: notes.trim(),
    status: 'pending',
  }

  if (isDummyFirebaseConfig()) {
    const saved = saveLocalRequest(cleanPayload)
    return { id: saved.id, source: 'local' }
  }

  try {
    const docRef = await Promise.race([
      addDoc(collection(db, 'requests'), {
        ...cleanPayload,
        createdAt: serverTimestamp(),
      }),
      new Promise((_, reject) => {
        setTimeout(() => reject(new Error('Firestore write timed out')), 1500)
      }),
    ])
    return { id: docRef.id, source: 'firestore' }
  } catch {
    const saved = saveLocalRequest(cleanPayload)
    return { id: saved.id, source: 'local' }
  }
}

function sortRequestsNewestFirst(items) {
  return [...items].sort((a, b) => {
    const aTime =
      typeof a.createdAt?.toMillis === 'function'
        ? a.createdAt.toMillis()
        : a.createdAtIso
          ? Date.parse(a.createdAtIso)
          : 0
    const bTime =
      typeof b.createdAt?.toMillis === 'function'
        ? b.createdAt.toMillis()
        : b.createdAtIso
          ? Date.parse(b.createdAtIso)
          : 0
    return bTime - aTime
  })
}

export function subscribeToAdopterRequests(adopterId, { onData, onError }) {
  if (!adopterId) {
    onData([], { source: 'none' })
    return () => {}
  }

  function emitLocal() {
    const mine = readLocalRequests().filter((item) => item.adopterId === adopterId)
    onData(sortRequestsNewestFirst(mine), { source: 'local' })
  }

  if (isDummyFirebaseConfig()) {
    emitLocal()
    window.addEventListener(LOCAL_CHANGE_EVENT, emitLocal)
    window.addEventListener('storage', emitLocal)
    return () => {
      window.removeEventListener(LOCAL_CHANGE_EVENT, emitLocal)
      window.removeEventListener('storage', emitLocal)
    }
  }

  const q = query(collection(db, 'requests'), where('adopterId', '==', adopterId))

  const unsubscribe = onSnapshot(
    q,
    (snapshot) => {
      const docs = snapshot.docs.map((docSnap) => ({
        id: docSnap.id,
        ...docSnap.data(),
      }))
      onData(sortRequestsNewestFirst(docs), { source: 'firestore' })
    },
    (err) => {
      emitLocal()
      if (onError) onError(err)
    },
  )

  return unsubscribe
}