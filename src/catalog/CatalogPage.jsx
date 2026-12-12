// src/catalog/CatalogPage.jsx
// Route: /pets. Supports search and filtering by species, activityLevel, age, and location.

import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { collection, getDocs } from 'firebase/firestore'
import { db } from '../shared/firebase'
import { SPECIES } from '../shared/speciesInfo'
import { SAMPLE_PETS } from '../shared/samplePets'
import './catalog.css'

const ACTIVITY_LABELS = {
  low: 'Low energy',
  medium: 'Moderate energy',
  high: 'High energy',
}

function isDummyFirebaseConfig() {
  const projectId = (import.meta.env.VITE_FIREBASE_PROJECT_ID || '').trim().toLowerCase()
  return !projectId || projectId.includes('dummy') || projectId.includes('local')
}

function getDocsWithTimeout(timeoutMs = 1200) {
  return Promise.race([
    getDocs(collection(db, 'pets')),
    new Promise((_, reject) => {
      setTimeout(() => reject(new Error('Firestore request timed out')), timeoutMs)
    }),
  ])
}

function getAgeBucket(ageYears) {
  const num = Number(ageYears)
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
  const [usingFallback, setUsingFallback] = useState(false)

  const [query, setQuery] = useState('')
  const [selectedSpecies, setSelectedSpecies] = useState(urlSpecies)
  const [selectedActivity, setSelectedActivity] = useState(urlActivity)
  const [selectedAge, setSelectedAge] = useState('all')
  const [selectedLocation, setSelectedLocation] = useState('all')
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

  // Load pets from Firestore, falling back immediately to SAMPLE_PETS for dummy/local config or timeout
  useEffect(() => {
    let active = true

    async function loadPets() {
      if (isDummyFirebaseConfig()) {
        if (!active) return
        setPets(SAMPLE_PETS)
        setUsingFallback(true)
        setLoading(false)
        return
      }

      setLoading(true)
      try {
        const snapshot = await getDocsWithTimeout(1200)
        if (!active) return

        const docs = snapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        }))

        if (docs.length > 0) {
          setPets(docs)
          setUsingFallback(false)
        } else {
          setPets(SAMPLE_PETS)
          setUsingFallback(true)
        }
      } catch {
        if (!active) return
        setPets(SAMPLE_PETS)
        setUsingFallback(true)
      } finally {
        if (active) setLoading(false)
      }
    }

    loadPets()
    return () => {
      active = false
    }
  }, [])

  const locations = useMemo(() => {
    const unique = new Set(
      pets
        .map((pet) => (pet.location || '').trim())
        .filter(Boolean),
    )
    return Array.from(unique).sort()
  }, [pets])

  const filteredPets = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase()

    return pets.filter((pet) => {
      const petSpecies = (pet.species || '').toLowerCase()
      const petActivity = (pet.activityLevel || '').toLowerCase()
      const petLocation = (pet.location || '').trim()
      const petAgeBucket = getAgeBucket(pet.ageYears)

      if (selectedSpecies !== 'all' && petSpecies !== selectedSpecies.toLowerCase()) {
        return false
      }

      if (selectedActivity !== 'all' && petActivity !== selectedActivity.toLowerCase()) {
        return false
      }

      if (selectedAge !== 'all' && petAgeBucket !== selectedAge) {
        return false
      }

      if (selectedLocation !== 'all' && petLocation !== selectedLocation) {
        return false
      }

      if (normalizedQuery) {
        const searchableText = [
          pet.name,
          pet.breed,
          pet.species,
          pet.location,
          pet.summary,
          ...(Array.isArray(pet.temperament) ? pet.temperament : []),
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
  }, [pets, query, selectedSpecies, selectedActivity, selectedAge, selectedLocation])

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
    setSelectedActivity('all')
    setSelectedAge('all')
    setSelectedLocation('all')
    setSearchParams({}, { replace: true })
  }

  const hasActiveFilters =
    Boolean(query.trim()) ||
    selectedSpecies !== 'all' ||
    selectedActivity !== 'all' ||
    selectedAge !== 'all' ||
    selectedLocation !== 'all'

  return (
    <section className="catalog-page">
      <div className="catalog-header">
        <div>
          <h1>Pets for adoption</h1>
          <p className="catalog-subtitle">
            Search by name, breed, or location, and filter companions by species, age, or energy
            level.
          </p>
        </div>
        <Link to="/species" className="btn btn-secondary">
          Species guide
        </Link>
      </div>

      {usingFallback && (
        <div className="catalog-notice" role="status">
          Showing local sample pets while Firestore is unconfigured or empty. Any pets added to
          the Firestore <code>pets</code> collection will appear automatically.
        </div>
      )}

      <div className="catalog-filters" aria-label="Filter pets">
        <label className="filter-field filter-search">
          <span>Search</span>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Name, breed, or trait..."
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
          <span>Location</span>
          <select
            value={selectedLocation}
            onChange={(e) => setSelectedLocation(e.target.value)}
          >
            <option value="all">All locations</option>
            {locations.map((loc) => (
              <option key={loc} value={loc}>
                {loc}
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
          <p>Fetching available animals...</p>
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
            const activityLabel =
              ACTIVITY_LABELS[(pet.activityLevel || '').toLowerCase()] || pet.activityLevel

            return (
              <article key={pet.id} className="pet-card">
                {Array.isArray(pet.images) && pet.images[0] && (
  <Link
    to={`/pets/${pet.id}`}
    className="pet-card-image-link"
    aria-label={`Open profile for ${pet.name}`}
  >
    <img
      src={pet.images[0]}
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

                {pet.summary && <p className="pet-summary">{pet.summary}</p>}

                <dl className="pet-details">
                  {pet.ageYears !== undefined && pet.ageYears !== null && (
                    <div>
                      <dt>Age</dt>
                      <dd>
                        {pet.ageYears < 1
                          ? `${Math.round(Number(pet.ageYears) * 12)} mos`
                          : `${pet.ageYears} ${Number(pet.ageYears) === 1 ? 'yr' : 'yrs'}`}
                      </dd>
                    </div>
                  )}
                  {activityLabel && (
                    <div>
                      <dt>Activity</dt>
                      <dd>{activityLabel}</dd>
                    </div>
                  )}
                  {pet.location && (
                    <div>
                      <dt>Location</dt>
                      <dd>{pet.location}</dd>
                    </div>
                  )}
                </dl>

                {Array.isArray(pet.temperament) && pet.temperament.length > 0 && (
                  <div className="pet-traits">
                    {pet.temperament.map((trait) => (
                      <span key={trait} className="pet-trait">
                        {trait}
                      </span>
                    ))}
                  </div>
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