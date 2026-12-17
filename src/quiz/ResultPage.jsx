// src/quiz/ResultPage.jsx (Member 1). Route: /quiz/result.
// Reads trait scores from router state (sent by QuizPage) and shows personality, radar
// and the top 3 available shelter pets, each linking to /pets/<id>.

import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { arrayUnion, collection, doc, getDocs, updateDoc } from 'firebase/firestore'
import { db } from '../shared/firebase'
import { useAuth } from '../shared/AuthContext'
import Radar from './Radar'
import { primaryPersonality, rankPets } from './matching'
import { SPECIES } from '../shared/speciesInfo'
import './quiz.css'

export default function ResultPage() {
  const scores = useLocation().state?.scores
  const [pets, setPets] = useState(null)
  const [error, setError] = useState('')
  const { user } = useAuth()
  const [saveStatus, setSaveStatus] = useState('') // '' | 'saving' | 'saved' | 'error'

  useEffect(() => {
    if (!scores) return
    getDocs(collection(db, 'pets'))
      .then((snap) => setPets(snap.docs.map((d) => ({ id: d.id, ...d.data() }))))
      .catch(() => setError('Could not load shelter pets. Please try again later.'))
  }, [scores])

  if (!scores) {
    return (
      <section className="quiz-page">
        <h1>Your quiz result</h1>
        <p>No result yet. Take the quiz first to discover your pet match.</p>
        <Link to="/quiz" className="btn">
          Take quiz
        </Link>
      </section>
    )
  }

  const personality = primaryPersonality(scores)
  const top3 = pets ? rankPets(scores, pets).slice(0, 3) : []
  const label = (value) => SPECIES.find((s) => s.value === value)?.label ?? value

  // Only ids and small fields: pet photos can be large data URLs (Firestore docs max 1 MB).
  async function saveResult() {
    setSaveStatus('saving')
    try {
      await updateDoc(doc(db, 'users', user.uid), {
        // serverTimestamp() is not allowed inside arrays, so the client time is used.
        quizResults: arrayUnion({
          personality: personality.name,
          scores,
          topMatches: top3.map(({ pet, match }) => ({
            petId: pet.id,
            name: pet.name ?? '',
            species: pet.species ?? '',
            match,
          })),
          savedAt: new Date(),
        }),
      })
      setSaveStatus('saved')
    } catch {
      setSaveStatus('error')
    }
  }

  return (
    <section className="quiz-page">
      <p className="quiz-progress">Your personality</p>
      <h1>{personality.name}</h1>
      <p>{personality.blurb}</p>

      <Radar scores={scores} />

      <h2>Your top matches from our shelter</h2>
      {error && <p role="alert">{error}</p>}
      {!pets && !error && <p>Finding your matches…</p>}
      {pets && top3.length === 0 && <p>No pets are available for adoption right now. Check back soon!</p>}
      <ol className="quiz-matches">
        {top3.map(({ pet, traits, match }) => {
          const photo = pet.imageUrls?.[0] ?? pet.images?.[0]
          return (
            <li key={pet.id} className="quiz-match">
              <Radar scores={scores} compare={traits} />
              <div>
                {photo && <img src={photo} alt={pet.name} className="quiz-match-photo" />}
                <h3>
                  {pet.name} · {match}% match
                </h3>
                <p className="quiz-progress">
                  {label(pet.species)}
                  {pet.breed && ` · ${pet.breed}`}
                </p>
                <Link to={`/pets/${pet.id}`} className="btn">
                  Meet {pet.name}
                </Link>
              </div>
            </li>
          )
        })}
      </ol>

      {user && pets && (
        <p>
          <button
            type="button"
            className="btn"
            onClick={saveResult}
            disabled={saveStatus === 'saving' || saveStatus === 'saved'}
          >
            {saveStatus === 'saved' ? 'Result saved' : saveStatus === 'saving' ? 'Saving…' : 'Save my result'}
          </button>
          {saveStatus === 'error' && <span role="alert"> Could not save your result. Please try again.</span>}
        </p>
      )}

      <Link to="/quiz" className="quiz-back">
        ← Retake quiz
      </Link>
    </section>
  )
}
