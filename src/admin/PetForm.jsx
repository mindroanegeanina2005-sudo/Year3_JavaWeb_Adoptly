// src/admin/PetForm.jsx
// Form that adds a pet to the Firestore collection "pets".
// (Firebase console -> Firestore Database -> Data -> pets)

// The form is a wip
// src/admin/PetForm.jsx
import { useState } from 'react'
import { addDoc, collection, serverTimestamp } from 'firebase/firestore'
import { db } from '../shared/firebase'
import { ACTIVITY_LEVELS, SPECIES } from './PetOptions'

const emptyForm = {
  name: '',
  species: SPECIES[0].value,
  breed: '',
  ageMonths: 0,
  temperament: '',
  activityLevel: ACTIVITY_LEVELS[1]?.value ?? ACTIVITY_LEVELS[0].value,
  description: '',
  specialNeeds: '',
}

export default function PetForm() {
  const [form, setForm] = useState(emptyForm)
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
      const { name, species, breed, temperament, activityLevel, description, specialNeeds } = form

      await addDoc(collection(db, 'pets'), {
        name,
        species,
        breed,
        temperament,
        activityLevel,
        description,
        specialNeeds: specialNeeds.trim() || null,
        ageMonths: Number(form.ageMonths),
        imageUrls: [],
        status: 'available',
        createdAt: serverTimestamp(),
      })
      setForm(emptyForm)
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

      <label>
        Temperament
        <input name="temperament" value={form.temperament} onChange={handleChange} required />
      </label>

      <label>
        Activity level
        <select name="activityLevel" value={form.activityLevel} onChange={handleChange}>
          {ACTIVITY_LEVELS.map((a) => (
            <option key={a.value} value={a.value}>
              {a.label}
            </option>
          ))}
        </select>
      </label>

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