// src/shared/meetingRequests.js
// Handles meeting request creation in Firestore (`meetingRequests`), admin email notifications,
// and real-time / one-time adopter request queries.

import {
  addDoc,
  collection,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  where,
} from 'firebase/firestore'
import { db } from './firebase'

export const MEETING_REQUESTS_COLLECTION = 'meetingRequests'

function getPetFirstImage(pet) {
  if (!pet) return ''
  if (Array.isArray(pet.imageUrls) && pet.imageUrls.length > 0) {
    return pet.imageUrls[0]
  }
  if (Array.isArray(pet.images) && pet.images.length > 0) {
    return pet.images[0]
  }
  return ''
}

async function notifyAdminByEmail(payload) {
  const serviceId = (import.meta.env.VITE_EMAILJS_SERVICE_ID || '').trim()
  const templateId = (import.meta.env.VITE_EMAILJS_TEMPLATE_ID || '').trim()
  const publicKey = (import.meta.env.VITE_EMAILJS_PUBLIC_KEY || '').trim()
  const adminEmail = (import.meta.env.VITE_ADMIN_NOTIFICATION_EMAIL || '').trim()

  if (!serviceId || !templateId || !publicKey) {
    return
  }

  const response = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      service_id: serviceId,
      template_id: templateId,
      user_id: publicKey,
      template_params: {
        to_email: adminEmail,
        pet_name: payload.petName,
        pet_id: payload.petId,
        adopter_name: payload.adopterName,
        adopter_email: payload.adopterEmail,
        phone: payload.phone,
        preferred_date: payload.preferredDate,
        preferred_time_slot: payload.preferredTimeSlot,
        notes: payload.notes || 'None',
      },
    }),
  })

  if (!response.ok) {
    throw new Error(`Email notification failed with status ${response.status}`)
  }
}

function sortRequestsNewestFirst(items) {
  return [...items].sort((a, b) => {
    const aTime = typeof a.createdAt?.toMillis === 'function' ? a.createdAt.toMillis() : 0
    const bTime = typeof b.createdAt?.toMillis === 'function' ? b.createdAt.toMillis() : 0
    return bTime - aTime
  })
}

export async function createMeetingRequest({
  pet,
  user,
  profile,
  preferredDate,
  preferredTimeSlot,
  phone,
  notes = '',
}) {
  if (!pet?.id) {
    throw new Error('Missing pet information for meeting request.')
  }
  if (!user?.uid) {
    throw new Error('User must be signed in to submit a meeting request.')
  }

  const adopterName = (profile?.fullName || user.displayName || user.email || 'Adopter').trim()
  const adopterEmail = (user.email || profile?.email || '').trim()
  const cleanPhone = (phone || profile?.phone || '').trim()
  const cleanNotes = (notes || '').trim()

  const requestData = {
    petId: String(pet.id),
    petName: String(pet.name || 'Pet'),
    petSpecies: String(pet.species || ''),
    petBreed: String(pet.breed || ''),
    petImage: getPetFirstImage(pet),
    adopterId: String(user.uid),
    adopterName,
    adopterEmail,
    preferredDate: String(preferredDate).trim(),
    preferredTimeSlot: String(preferredTimeSlot).trim(),
    phone: cleanPhone,
    notes: cleanNotes,
    status: 'pending',
  }

  const docRef = await addDoc(collection(db, MEETING_REQUESTS_COLLECTION), {
    ...requestData,
    createdAt: serverTimestamp(),
  })

  try {
    await notifyAdminByEmail({ ...requestData, id: docRef.id })
  } catch (err) {
    console.warn('Meeting request saved, but admin email could not be sent:', err)
  }

  return { id: docRef.id, source: 'firestore' }
}

export function subscribeToAdopterRequests(adopterId, { onData, onError }) {
  if (!adopterId) {
    onData([], { source: 'none' })
    return () => {}
  }

  const q = query(
    collection(db, MEETING_REQUESTS_COLLECTION),
    where('adopterId', '==', String(adopterId)),
  )

  return onSnapshot(
    q,
    (snapshot) => {
      const docs = snapshot.docs.map((docSnap) => ({
        id: docSnap.id,
        ...docSnap.data(),
      }))
      onData(sortRequestsNewestFirst(docs), { source: 'firestore' })
    },
    (err) => {
      if (onError) onError(err)
    },
  )
}

export async function fetchAdopterMeetingRequests(adopterId) {
  if (!adopterId) return []

  const q = query(
    collection(db, MEETING_REQUESTS_COLLECTION),
    where('adopterId', '==', String(adopterId)),
  )

  const snapshot = await getDocs(q)
  const docs = snapshot.docs.map((docSnap) => ({
    id: docSnap.id,
    ...docSnap.data(),
  }))
  return sortRequestsNewestFirst(docs)
}