// src/admin/PetForm.jsx
// Form that adds a pet to the Firestore collection "pets".
//

// The form is a wip
// src/admin/PetForm.jsx
import { useState } from 'react'
import { collection, doc, runTransaction, serverTimestamp } from 'firebase/firestore'
import { db } from '../shared/firebase'
import {
  ACTIVITY_LEVELS,
  AFFECTION_LEVELS,
  AGGRESSION_LEVELS,
  CURIOSITY_LEVELS,
  SOCIABILITY_LEVELS,
  SPECIES,
} from '../shared/PetOptions'
import ImageUploader from './ImageUploader'

const TRAITS = [
  { name: 'activityLevel', label: 'Activity level', options: ACTIVITY_LEVELS },
  { name: 'aggressionLevel', label: 'Aggression level', options: AGGRESSION_LEVELS },
  { name: 'sociabilityLevel', label: 'Sociability', options: SOCIABILITY_LEVELS },
  { name: 'curiosityLevel', label: 'Curiosity', options: CURIOSITY_LEVELS },
  { name: 'affectionLevel', label: 'Affection', options: AFFECTION_LEVELS },
]
const defaultOf = (options) => options[1]?.value ?? options[0].value

// PetID like Pet00001 (5 digits; grows to 6 on its own after 99999)
const formatPetId = (n) => `Pet${String(n).padStart(5, '0')}`

const emptyForm = {
  name: '',
  species: SPECIES[0].value,
  breed: '',
  ageMonths: 0,
  ...Object.fromEntries(TRAITS.map((t) => [t.name, defaultOf(t.options)])),
  description: '',
  specialNeeds: '',
}

export default function PetForm() {
  const [form, setForm] = useState(emptyForm)
  const [images, setImages] = useState([]) // first one = cover
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState({ type: '', text: '' })

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setSaving(true)
    setMessage({ type: '', text: '' })
    try {
      const { name, species, breed, description, specialNeeds } = form
      const traits = Object.fromEntries(TRAITS.map((t) => [t.name, form[t.name]]))

      // Counter doc + new pet are written together, so two admins can never get the same PetID.
      const counterRef = doc(db, 'counters', 'pets')
      const petRef = doc(collection(db, 'pets'))
      await runTransaction(db, async (tx) => {
        const counter = await tx.get(counterRef)
        const next = (counter.exists() ? counter.data().last : 0) + 1
        tx.set(counterRef, { last: next })
        tx.set(petRef, {
          petId: formatPetId(next),
          name,
          species,
          breed,
          ...traits,
          description,
          specialNeeds: specialNeeds.trim() || null,
          ageMonths: Number(form.ageMonths),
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

  return (
    <form className="form admin-form" onSubmit={handleSubmit}>
      <h2>Add pet</h2>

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
        Age (months)
        <input name="ageMonths" type="number" min="0" value={form.ageMonths} onChange={handleChange} required />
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
        {saving ? 'Saving...' : 'Add pet'}
      </button>

      {message.text && (
        <p className={message.type === 'error' ? 'form-error' : 'admin-success'}>{message.text}</p>
      )}
    </form>
  )
}