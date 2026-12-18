// src/admin/PetList.jsx
// Route: /admin/pets. 
// List of pets -> status and edit delete buttons


import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { collection, deleteDoc, doc, getDocs } from 'firebase/firestore'
import { db } from '../shared/firebase'
import { STATUSES } from '../shared/PetOptions'
import { SPECIES } from '../shared/speciesInfo'
import { petStatusOf } from './requestUtils'

const labelOf = (list, value) => list.find((o) => o.value === value)?.label ?? value

export default function PetList() {
  const [pets, setPets] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    getDocs(collection(db, 'pets'))
      .then((snapshot) => {
        const list = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }))
        // newest first
        list.sort((a, b) => (b.createdAt?.seconds ?? 0) - (a.createdAt?.seconds ?? 0))
        setPets(list)
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }, [])

  async function handleDelete(pet) {
    if (!window.confirm(`Delete ${pet.name}? This cannot be undone.`)) return
    try {
      await deleteDoc(doc(db, 'pets', pet.id))
      setPets((current) => current.filter((p) => p.id !== pet.id))
    } catch (err) {
      alert(`Could not delete: ${err.message}`)
    }
  }


  if (loading) return <p>Loading listings...</p>
  if (error) return <p className="form-error">Could not load listings: {error}</p>
  if (pets.length === 0) return <p>No pets yet. Use "Add pet" to create one.</p>

  return (
    <ul className="pet-list">
      {pets.map((pet) => {
        const cover = pet.imageUrls?.[0] ?? pet.imageUrl
        const status = petStatusOf(pet)
        return (
          <li key={pet.id} className="pet-row">
            {cover ? (
              <img className="pet-row-img" src={cover} alt={pet.name} />
            ) : (
              <div className="pet-row-img pet-row-noimg">No photo</div>
            )}

            <div className="pet-row-info">
              <strong>{pet.name}</strong>
              {pet.petId && <span>{pet.petId}</span>}
              <span>{labelOf(SPECIES, pet.species)}</span>
            </div>

            <span className={`status-badge status-${status}`}>{labelOf(STATUSES, status)}</span>

            <div className="pet-row-actions">
              <Link to={`/admin/pets/${pet.id}/edit`} className="row-btn">
                Edit
              </Link>
              <button
                type="button"
                className="row-btn row-btn-danger"
                onClick={() => handleDelete(pet)}
              >
                Delete
              </button>
            </div>
          </li>
        )
      })}
    </ul>
  )
}
