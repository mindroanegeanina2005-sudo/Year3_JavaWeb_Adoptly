// src/catalog/CatalogPage.jsx
// Route: /pets. Supports search and filtering by species, age, and level traits.

import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { collection, getDocs } from 'firebase/firestore'
import { db } from '../shared/firebase'
import { SPECIES } from '../shared/speciesInfo'
import './catalog.css'

const LEVEL_OPTIONS = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
]

function getDocsWithTimeout(timeoutMs = 5000) {
  return Promise.race([
    getDocs(collection(db, 'pets')),
    new Promise((_, reject) => {
      setTimeout(() => reject(new Error('Firestore request timed out')), timeoutMs)
    }),
  ])
}

function getPetAgeValue(pet) {
  if (pet.age !== undefined && pet.age !== null && pet.age !== '') {
    return pet.age
  }
  return pet.ageYears
}

function getPetImages(pet) {
  if (Array.isArray(pet.imageUrls) && pet.imageUrls.length > 0) {
    return pet.imageUrls
  }
  if (Array.isArray(pet.images) && pet.images.length > 0) {
    return pet.images
  }
  return []
}

function getPetPreviewText(pet) {
  const raw = (pet.description || pet.summary || '').trim()
  if (!raw) return ''
  const words = raw.split(/\s+/)
  return words.length > 28 ? `${words.slice(0, 28).join(' ')}…` : raw
}

function getAgeBucket(ageValue) {
  const num = Number(ageValue)
  if (!Number.isFinite(num)) return 'unknown'
  if (num < 1) return 'young'
  if (num <= 5) return 'adult'
  return 'senior'
}

export default function CatalogPage() {
  const [searchParams, setSearchParams] = useSearchParams()

  const urlSpecies = searchParams.get('species') || 'all'
  const urlActivity = searchParams.get('activityLevel') || 'all'

  const [pets, setPets] = useState([])
  const [loading, setLoading] = useState(true)
  const [firestoreError, setFirestoreError] = useState('')

  const [query, setQuery] = useState('')
  const [selectedSpecies, setSelectedSpecies] = useState(urlSpecies)
  const [selectedAge, setSelectedAge] = useState('all')
  const [selectedActivity, setSelectedActivity] = useState(urlActivity)
  const [selectedAffection, setSelectedAffection] = useState('all')
  const [selectedAggression, setSelectedAggression] = useState('all')
  const [selectedCuriosity, setSelectedCuriosity] = useState('all')
  const [selectedSociability, setSelectedSociability] = useState('all')

  const [prevUrlFilters, setPrevUrlFilters] = useState({
    species: urlSpecies,
    activityLevel: urlActivity,
  })

  if (
    prevUrlFilters.species !== urlSpecies ||
    prevUrlFilters.activityLevel !== urlActivity
  ) {
    setPrevUrlFilters({ species: urlSpecies, activityLevel: urlActivity })
    setSelectedSpecies(urlSpecies)
    setSelectedActivity(urlActivity)
  }

  useEffect(() => {
    let active = true

    async function loadPets() {
      setLoading(true)
      setFirestoreError('')

      try {
        const snapshot = await getDocsWithTimeout(5000)
        if (!active) return

        const docs = snapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        }))

        setPets(docs)
      } catch (err) {
        if (!active) return
        setPets([])
        setFirestoreError(err?.message || 'Unable to load pets from Firestore.')
      } finally {
        if (active) setLoading(false)
      }
    }

    loadPets()
    return () => {
      active = false
    }
  }, [])

  const filteredPets = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase()

    return pets.filter((pet) => {
      const petSpecies = (pet.species || '').toLowerCase()
      const petAgeBucket = getAgeBucket(getPetAgeValue(pet))
      const petActivity = (pet.activityLevel || '').toLowerCase()
      const petAffection = (pet.affectionLevel || '').toLowerCase()
      const petAggression = (pet.aggressionLevel || '').toLowerCase()
      const petCuriosity = (pet.curiosityLevel || '').toLowerCase()
      const petSociability = (pet.sociabilityLevel || '').toLowerCase()

      if (selectedSpecies !== 'all' && petSpecies !== selectedSpecies.toLowerCase()) {
        return false
      }

      if (selectedAge !== 'all' && petAgeBucket !== selectedAge) {
        return false
      }

      if (selectedActivity !== 'all' && petActivity !== selectedActivity.toLowerCase()) {
        return false
      }

      if (selectedAffection !== 'all' && petAffection !== selectedAffection.toLowerCase()) {
        return false
      }

      if (selectedAggression !== 'all' && petAggression !== selectedAggression.toLowerCase()) {
        return false
      }

      if (selectedCuriosity !== 'all' && petCuriosity !== selectedCuriosity.toLowerCase()) {
        return false
      }

      if (selectedSociability !== 'all' && petSociability !== selectedSociability.toLowerCase()) {
        return false
      }

      if (normalizedQuery) {
        const searchableText = [
          pet.name,
          pet.breed,
          pet.species,
          pet.summary,
          pet.description,
          pet.specialNeeds,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase()

        if (!searchableText.includes(normalizedQuery)) {
          return false
        }
      }

      return true
    })
  }, [
    pets,
    query,
    selectedSpecies,
    selectedAge,
    selectedActivity,
    selectedAffection,
    selectedAggression,
    selectedCuriosity,
    selectedSociability,
  ])

  function handleSpeciesChange(value) {
    setSelectedSpecies(value)
    const next = new URLSearchParams(searchParams)
    if (value === 'all') {
      next.delete('species')
    } else {
      next.set('species', value)
    }
    setSearchParams(next, { replace: true })
  }

  function handleActivityChange(value) {
    setSelectedActivity(value)
    const next = new URLSearchParams(searchParams)
    if (value === 'all') {
      next.delete('activityLevel')
    } else {
      next.set('activityLevel', value)
    }
    setSearchParams(next, { replace: true })
  }

  function clearAllFilters() {
    setQuery('')
    setSelectedSpecies('all')
    setSelectedAge('all')
    setSelectedActivity('all')
    setSelectedAffection('all')
    setSelectedAggression('all')
    setSelectedCuriosity('all')
    setSelectedSociability('all')
    setSearchParams({}, { replace: true })
  }

  const hasActiveFilters =
    Boolean(query.trim()) ||
    selectedSpecies !== 'all' ||
    selectedAge !== 'all' ||
    selectedActivity !== 'all' ||
    selectedAffection !== 'all' ||
    selectedAggression !== 'all' ||
    selectedCuriosity !== 'all' ||
    selectedSociability !== 'all'

  return (
    <section className="catalog-page">
      <div className="catalog-header">
        <div>
          <h1>Pets for adoption</h1>
          <p className="catalog-subtitle">
            Search by name or breed, and filter companions by species, age, or personality levels.
          </p>
        </div>
        <Link to="/species" className="btn btn-secondary">
          Species guide
        </Link>
      </div>

      {firestoreError && (
        <div className="catalog-notice" role="alert">
          Could not load pets from Firestore: {firestoreError}
        </div>
      )}

      <div className="catalog-filters" aria-label="Filter pets">
        <label className="filter-field filter-search">
          <span>Search</span>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Name, breed, or keyword..."
          />
        </label>

        <label className="filter-field">
          <span>Species</span>
          <select
            value={selectedSpecies}
            onChange={(e) => handleSpeciesChange(e.target.value)}
          >
            <option value="all">All species</option>
            {SPECIES.map((item) => (
              <option key={item.id} value={item.id}>
                {item.label}
              </option>
            ))}
          </select>
        </label>

        <label className="filter-field">
          <span>Age</span>
          <select
            value={selectedAge}
            onChange={(e) => setSelectedAge(e.target.value)}
          >
            <option value="all">Any age</option>
            <option value="young">Under 1 year</option>
            <option value="adult">1–5 years</option>
            <option value="senior">6+ years</option>
          </select>
        </label>

        <label className="filter-field">
          <span>Activity level</span>
          <select
            value={selectedActivity}
            onChange={(e) => handleActivityChange(e.target.value)}
          >
            <option value="all">Any activity</option>
            <option value="low">Low energy</option>
            <option value="medium">Moderate energy</option>
            <option value="high">High energy</option>
          </select>
        </label>

        <label className="filter-field">
          <span>Affection level</span>
          <select
            value={selectedAffection}
            onChange={(e) => setSelectedAffection(e.target.value)}
          >
            <option value="all">Any affection</option>
            {LEVEL_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </label>

        <label className="filter-field">
          <span>Aggression level</span>
          <select
            value={selectedAggression}
            onChange={(e) => setSelectedAggression(e.target.value)}
          >
            <option value="all">Any aggression</option>
            {LEVEL_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </label>

        <label className="filter-field">
          <span>Curiosity level</span>
          <select
            value={selectedCuriosity}
            onChange={(e) => setSelectedCuriosity(e.target.value)}
          >
            <option value="all">Any curiosity</option>
            {LEVEL_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </label>

        <label className="filter-field">
          <span>Sociability level</span>
          <select
            value={selectedSociability}
            onChange={(e) => setSelectedSociability(e.target.value)}
          >
            <option value="all">Any sociability</option>
            {LEVEL_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="catalog-toolbar">
        <p className="catalog-count">
          {loading
            ? 'Loading pets...'
            : `${filteredPets.length} ${filteredPets.length === 1 ? 'pet' : 'pets'} found`}
        </p>

        {hasActiveFilters && (
          <button
            type="button"
            className="btn btn-secondary catalog-reset-btn"
            onClick={clearAllFilters}
          >
            Reset filters
          </button>
        )}
      </div>

      {loading ? (
        <div className="catalog-empty">
          <p>Fetching available animals from Firestore...</p>
        </div>
      ) : pets.length === 0 ? (
        <div className="catalog-empty">
          <h2>No pets found in Firestore</h2>
          <p>
            {firestoreError
              ? 'Check your Firestore connection, project configuration, or security rules.'
              : 'Add documents to the Firestore pets collection to display animals here.'}
          </p>
        </div>
      ) : filteredPets.length === 0 ? (
        <div className="catalog-empty">
          <h2>No pets match those filters</h2>
          <p>Try clearing a filter or searching with a broader keyword.</p>
          <button type="button" className="btn" onClick={clearAllFilters}>
            Show all pets
          </button>
        </div>
      ) : (
        <div className="catalog-grid">
          {filteredPets.map((pet) => {
            const speciesMeta = SPECIES.find(
              (s) => s.id === (pet.species || '').toLowerCase(),
            )
            const speciesLabel = speciesMeta ? speciesMeta.label : pet.species || 'Pet'
            const ageValue = getPetAgeValue(pet)
            const petImages = getPetImages(pet)
            const previewDescription = getPetPreviewText(pet)

            return (
              <article key={pet.id} className="pet-card">
                {petImages[0] && (
                  <Link
                    to={`/pets/${pet.id}`}
                    className="pet-card-image-link"
                    aria-label={`Open profile for ${pet.name}`}
                  >
                    <img
                      src={petImages[0]}
                      alt={pet.name}
                      className="pet-card-image"
                      loading="lazy"
                    />
                  </Link>
                )}

                <div className="pet-card-top">
                  <div>
                    <h2 className="pet-name">{pet.name}</h2>
                    <p className="pet-meta">
                      {speciesLabel}
                      {pet.breed ? ` · ${pet.breed}` : ''}
                    </p>
                  </div>
                  <span className="pet-badge">
                    {pet.status || 'available'}
                  </span>
                </div>

                {previewDescription && (
                  <p className="pet-summary pet-card-description">{previewDescription}</p>
                )}

                {ageValue !== undefined && ageValue !== null && ageValue !== '' && (
                  <dl className="pet-details">
                    <div>
                      <dt>Age</dt>
                      <dd>
                        {Number(ageValue) < 1
                          ? `${Math.round(Number(ageValue) * 12)} mos`
                          : `${ageValue} ${Number(ageValue) === 1 ? 'yr' : 'yrs'}`}
                      </dd>
                    </div>
                  </dl>
                )}

                <div className="pet-card-actions">
                  <Link to={`/pets/${pet.id}`} className="btn">
                    View profile
                  </Link>
                </div>
              </article>
            )
          })}
        </div>
      )}
    </section>
  )
}