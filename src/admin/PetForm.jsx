// src/admin/PetForm.jsx
// Form that adds a pet to the Firestore collection "pets".
// (Firebase console -> Firestore Database -> Data -> pets)

import { useState } from 'react'
import { addDoc, collection, serverTimestamp } from 'firebase/firestore'
import { db } from '../shared/firebase'
import { ACTIVITY_LEVELS, SPECIES } from './petOptions'

const emptyForm = {
  name: '',
  species: SPECIES[0].value,
  breed: '',
  ageMonths: 0,
  location: '',
  temperament: '',
  activityLevel: ACTIVITY_LEVELS[1]?.value ?? ACTIVITY_LEVELS[0].value,
  description: '',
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
      await addDoc(collection(db, 'pets'), {
        ...form,
        ageMonths: Number(form.ageMonths),
        status: 'available',
        imageUrls: [],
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
        <input name="breed" value={form.breed} onChange={handleChange} />
      </label>

      <label>
        Age (months)
        <input
          name="ageMonths"
          type="number"
          min="0"
          value={form.ageMonths}
          onChange={handleChange}
        />
      </label>
      
      <label>
        Temperament
        <input name="temperament" value={form.temperament} onChange={handleChange} />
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
        Description
        <textarea name="description" value={form.description} onChange={handleChange} />
      </label>

      <button type="submit" className="btn" disabled={saving}>
        {saving ? 'Saving...' : 'Add pet'}
      </button>

      {message.text && (
        <p className={message.type === 'error' ? 'form-error' : 'admin-success'}>
          {message.text}
        </p>
      )}
    </form>
  )
}