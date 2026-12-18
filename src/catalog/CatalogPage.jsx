// src/catalog/CatalogPage.jsx
// Route: /pets. Supports search and filtering by species, age, and level traits.

import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { collection, getDocs } from 'firebase/firestore'
import { db } from '../shared/firebase'
import { useAuth } from '../shared/AuthContext'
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

function mapEnergyScoreToActivity(energyScore) {
  const num = Number(energyScore)
  if (!Number.isFinite(num)) return ''
  if (num <= 2) return 'low'
  if (num === 3) return 'medium'
  return 'high'
}

function normalizeQuizResult(raw) {
  if (!raw || typeof raw !== 'object') return null

  const fromTopMatches = Array.isArray(raw.topMatches)
    ? [...new Set(raw.topMatches.map((m) => (m.species || '').toLowerCase()).filter(Boolean))]
    : []

  const speciesList = Array.isArray(raw.species)
    ? raw.species.map((s) => String(s).toLowerCase()).filter(Boolean)
    : raw.species
      ? [String(raw.species).toLowerCase()]
      : fromTopMatches

  const activityLevel = raw.activityLevel
    ? String(raw.activityLevel).toLowerCase()
    : raw.scores?.energy !== undefined
      ? mapEnergyScoreToActivity(raw.scores.energy)
      : ''

  if (speciesList.length === 0 && !activityLevel) return null
  return { species: speciesList, activityLevel }
}

export default function CatalogPage() {
  const location = useLocation()
  const { profile } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()

  const urlSpecies = searchParams.get('species') || 'all'
  const urlActivity = searchParams.get('activityLevel') || 'all'
  const fromQuizParam = searchParams.get('fromQuiz') === '1'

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

  const [quizBanner, setQuizBanner] = useState(null)
  const [quizSpeciesList, setQuizSpeciesList] = useState([])
  const appliedQuizKeyRef = useRef('')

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
    const stateQuiz = location.state?.quizResult
    const profileQuiz = profile?.quizResult
    const shouldApplyQuiz = Boolean(stateQuiz) || fromQuizParam

    if (!shouldApplyQuiz) return

  const latestSavedQuiz =
    Array.isArray(profile?.quizResults) && profile.quizResults.length > 0
      ? profile.quizResults[profile.quizResults.length - 1]
      : null
  const rawQuiz = stateQuiz ?? profileQuiz ?? latestSavedQuiz
    const normalized = normalizeQuizResult(rawQuiz)
    if (!normalized) return

    const source = stateQuiz ? 'state' : 'profile'
    const applyKey = `${location.key || 'default'}:${source}:${normalized.species.join(',')}:${normalized.activityLevel}`
    if (appliedQuizKeyRef.current === applyKey) return
    appliedQuizKeyRef.current = applyKey

    const nextParams = new URLSearchParams(searchParams)

    if (normalized.species.length > 0) {
      setQuizSpeciesList(normalized.species)
      if (urlSpecies === 'all') {
        const primarySpecies = normalized.species[0]
        setSelectedSpecies(primarySpecies)
        nextParams.set('species', primarySpecies)
      }
    }

    if (normalized.activityLevel && urlActivity === 'all') {
      setSelectedActivity(normalized.activityLevel)
      nextParams.set('activityLevel', normalized.activityLevel)
    }

    if (
      (nextParams.toString() !== searchParams.toString())
    ) {
      setSearchParams(nextParams, { replace: true })
    }

    setQuizBanner({
      species: normalized.species,
      activityLevel: normalized.activityLevel,
    })
  }, [
    location.key,
    location.state,
    profile?.quizResult,
    fromQuizParam,
    urlSpecies,
    urlActivity,
    searchParams,
    setSearchParams,
  ])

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

      if (selectedSpecies !== 'all') {
        const usingMultiQuizSpecies =
          quizSpeciesList.length > 1 &&
          selectedSpecies.toLowerCase() === quizSpeciesList[0]

        if (usingMultiQuizSpecies) {
          if (!quizSpeciesList.includes(petSpecies)) return false
        } else if (petSpecies !== selectedSpecies.toLowerCase()) {
          return false
        }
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
    quizSpeciesList,
    selectedAge,
    selectedActivity,
    selectedAffection,
    selectedAggression,
    selectedCuriosity,
    selectedSociability,
  ])

  function handleSpeciesChange(value) {
    setSelectedSpecies(value)
    setQuizSpeciesList([])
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

  function clearQuizFilters() {
    setQuizBanner(null)
    setQuizSpeciesList([])
    appliedQuizKeyRef.current = ''
    setSelectedSpecies('all')
    setSelectedActivity('all')
    const next = new URLSearchParams(searchParams)
    next.delete('fromQuiz')
    next.delete('species')
    next.delete('activityLevel')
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
    setQuizSpeciesList([])
    setQuizBanner(null)
    appliedQuizKeyRef.current = ''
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

      {quizBanner && (
        <div className="catalog-notice catalog-quiz-banner" role="status">
          <span>
            Showing matches from your quiz
            {quizBanner.species.length > 0
              ? ` · species: ${quizBanner.species.join(', ')}`
              : ''}
            {quizBanner.activityLevel
              ? ` · activity: ${quizBanner.activityLevel}`
              : ''}
          </span>
          <div className="catalog-quiz-actions">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={clearQuizFilters}
            >
              Clear quiz filters
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setQuizBanner(null)}
            >
              Dismiss
            </button>
          </div>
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
  <option key={item.value} value={item.value}>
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
          <div className="catalog-empty-actions">
            {selectedActivity !== 'all' && selectedSpecies !== 'all' && (
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => handleActivityChange('all')}
              >
                Show all matching species
              </button>
            )}
            <button type="button" className="btn" onClick={clearAllFilters}>
              Show all pets
            </button>
          </div>
        </div>
      ) : (
        <div className="catalog-grid">
          {filteredPets.map((pet) => {
            const speciesMeta = SPECIES.find(
  (s) => s.value === (pet.species || '').toLowerCase(),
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