// src/admin/PetForm.jsx
// Form that adds OR edits a pet in the Firestore collection "pets".
// Routes (admin only, guarded in AdminPage):
//   /admin/pets/new       -> add mode
//   /admin/pets/:id/edit  -> edit mode (loads the existing pet, updates it in place)
import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { doc, getDoc, runTransaction, serverTimestamp, updateDoc } from 'firebase/firestore'
import { db } from '../shared/firebase'
import {
  ACTIVITY_LEVELS,
  AFFECTION_LEVELS,
  AGGRESSION_LEVELS,
  CURIOSITY_LEVELS,
  SOCIABILITY_LEVELS,
} from '../shared/PetOptions'
import { SPECIES } from '../shared/speciesInfo'
import ImageUploader from './ImageUploader'

const TRAITS = [
  { name: 'activityLevel', label: 'Activity level', options: ACTIVITY_LEVELS },
  { name: 'aggressionLevel', label: 'Aggression level', options: AGGRESSION_LEVELS },
  { name: 'sociabilityLevel', label: 'Sociability', options: SOCIABILITY_LEVELS },
  { name: 'curiosityLevel', label: 'Curiosity', options: CURIOSITY_LEVELS },
  { name: 'affectionLevel', label: 'Affection', options: AFFECTION_LEVELS },
]

const GENDERS = [
  { value: 'female', label: 'Female' },
  { value: 'femaleNeutered', label: 'Female (neutered)' },
  { value: 'male', label: 'Male' },
  { value: 'maleNeutered', label: 'Male (neutered)' },
  { value: 'undefined', label: 'Undefined / both' }, // clear sex
  { value: 'unknown', label: 'Unknown' },
]

const defaultOf = (options) => options[1]?.value ?? options[0].value

// PetID like Pet00001 (5 digits; grows to 6 on its own after 99999)
const formatPetId = (n) => `Pet${String(n).padStart(5, '0')}`

const emptyForm = {
  name: '',
  species: 'other',
  breed: '',
  age: 0,
  gender: 'unknown',
  kidsFriendly: false,
  ...Object.fromEntries(TRAITS.map((t) => [t.name, defaultOf(t.options)])),
  description: '',
  specialNeeds: '',
}

export default function PetForm() {
  const { id } = useParams() // present only on /admin/pets/:id/edit
  const isEdit = Boolean(id)
  const navigate = useNavigate()

  const [form, setForm] = useState(emptyForm)
  const [images, setImages] = useState([]) // first one = cover
  const [saving, setSaving] = useState(false)
  const [loading, setLoading] = useState(isEdit)
  const [message, setMessage] = useState({ type: '', text: '' })

  // Edit mode: load the existing pet into the form, easier than redoing everything.
  useEffect(() => {
    if (!isEdit) {
      setForm(emptyForm)
      setImages([])
      setLoading(false)
      return
    }
    let cancelled = false
    setLoading(true)
    getDoc(doc(db, 'pets', id))
      .then((snap) => {
        if (cancelled) return
        if (!snap.exists()) {
          setMessage({ type: 'error', text: 'This pet no longer exists.' })
          return
        }
        const data = snap.data()
        setForm({
          ...emptyForm,
          ...Object.fromEntries(Object.keys(emptyForm).map((k) => [k, data[k] ?? emptyForm[k]])),
          specialNeeds: data.specialNeeds ?? '', // stored as null when empty
        })
        setImages(data.imageUrls ?? [])
      })
      .catch((err) => !cancelled && setMessage({ type: 'error', text: `Could not load the pet: ${err.message}` }))
      .finally(() => !cancelled && setLoading(false))
    return () => {
      cancelled = true
    }
  }, [id, isEdit])

  function handleChange(e) {
    const { name, type, value, checked } = e.target
    setForm({ ...form, [name]: type === 'checkbox' ? checked : value })
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setSaving(true)
    setMessage({ type: '', text: '' })
    try {
      const { name, species, breed, gender, kidsFriendly, description, specialNeeds } = form
      const traits = Object.fromEntries(TRAITS.map((t) => [t.name, form[t.name]]))

      if (isEdit) {
        // Only the editable fields are written; petId, status and createdAt stay untouched.
        await updateDoc(doc(db, 'pets', id), {
          name,
          species,
          breed,
          gender,
          kidsFriendly,
          ...traits,
          description,
          specialNeeds: specialNeeds.trim() || null,
          age: Number(form.age),
          imageUrls: images,
          updatedAt: serverTimestamp(),
        })
        navigate('/admin/pets')
        return
      }

      // Counter doc + new pet are written together, so two admins can never get the same PetID.
      const counterRef = doc(db, 'counters', 'pets')
      await runTransaction(db, async (tx) => {
        const counter = await tx.get(counterRef)
        const next = (counter.exists() ? counter.data().last : 0) + 1
        const petId = formatPetId(next)
        const petRef = doc(db, 'pets', petId)

        tx.set(counterRef, { last: next })
        tx.set(petRef, {
          name,
          species,
          breed,
          gender,
          kidsFriendly, // already a real boolean (checkbox)
          ...traits,
          description,
          specialNeeds: specialNeeds.trim() || null,
          age: Number(form.age),
          imageUrls: images,
          status: 'available',
          createdAt: serverTimestamp(),
        })
      })
      setForm(emptyForm)
      setImages([])
      setMessage({ type: 'ok', text: 'Pet saved.' })
    } catch (err) {
      setMessage({ type: 'error', text: `Could not save the pet: ${err.message}` })
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <p>Loading pet...</p>
  if (isEdit && message.type === 'error' && !form.name) {
    return <p className="form-error">{message.text}</p>
  }

  return (
    <form className="form admin-form" onSubmit={handleSubmit}>
      <h2>{isEdit ? `Edit pet (${id})` : 'Add pet'}</h2>

      <label>
        Name
        <input name="name" value={form.name} onChange={handleChange} required />
      </label>

      <label>
        Species
        <select name="species" value={form.species} onChange={handleChange}>
          {SPECIES.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </select>
      </label>

      <label>
        Breed
        <input name="breed" value={form.breed} onChange={handleChange} required />
      </label>

      <label>
        Age (years)
        <input name="age" type="number" min="0" step="any" value={form.age} onChange={handleChange} required />
      </label>

      <label>
        Gender
        <select name="gender" value={form.gender} onChange={handleChange}>
          {GENDERS.map((g) => (
            <option key={g.value} value={g.value}>
              {g.label}
            </option>
          ))}
        </select>
      </label>

      <label className="checkbox-label">
        <input
          name="kidsFriendly"
          type="checkbox"
          checked={form.kidsFriendly}
          onChange={handleChange}
        />
        Kids friendly
      </label>

      {TRAITS.map((t) => (
        <label key={t.name}>
          {t.label}
          <select name={t.name} value={form[t.name]} onChange={handleChange}>
            {t.options.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </label>
      ))}

      <ImageUploader value={images} onChange={setImages} />

      <label>
        Special needs
        <input name="specialNeeds" value={form.specialNeeds} onChange={handleChange} />
      </label>

      <label>
        Description
        <textarea name="description" value={form.description} onChange={handleChange} required />
      </label>

      <button type="submit" className="btn" disabled={saving}>
        {saving ? 'Saving...' : isEdit ? 'Save changes' : 'Add pet'}
      </button>

      {message.text && (
        <p className={message.type === 'error' ? 'form-error' : 'admin-success'}>{message.text}</p>
      )}
    </form>
  )
}