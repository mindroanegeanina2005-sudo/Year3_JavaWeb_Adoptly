// src/quiz/ResultPage.jsx (Member 1). Route: /quiz/result.
// Reads trait scores from router state (sent by QuizPage) and shows personality, radar
// and the top 3 available shelter pets, each linking to /pets/<id>.

import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { collection, getDocs } from 'firebase/firestore'
import { db } from '../shared/firebase'
import { TRAITS } from './questions'
import { primaryPersonality, rankPets } from './matching'
import { SPECIES } from '../shared/speciesInfo'
import './quiz.css'

const SIZE = 260
const CENTER = SIZE / 2
const RADIUS = 90

function point(i, value) {
  const angle = (Math.PI / 3) * i - Math.PI / 2 // first trait at the top
  const r = (value / 10) * RADIUS
  return [CENTER + r * Math.cos(angle), CENTER + r * Math.sin(angle)]
}

const polygon = (scores) => TRAITS.map((t, i) => point(i, scores[t]).join(',')).join(' ')

function Radar({ scores, compare }) {
  return (
    <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="quiz-radar" role="img" aria-label="Your personality hexagon">
      {[2.5, 5, 7.5, 10].map((v) => (
        <polygon key={v} points={polygon(Object.fromEntries(TRAITS.map((t) => [t, v])))} className="radar-grid" />
      ))}
      {compare && <polygon points={polygon(compare)} className="radar-compare" />}
      <polygon points={polygon(scores)} className="radar-you" />
      {TRAITS.map((t, i) => {
        const [x, y] = point(i, 12.5)
        return (
          <text key={t} x={x} y={y} textAnchor="middle" dominantBaseline="middle" className="radar-label">
            {t}
          </text>
        )
      })}
    </svg>
  )
}

export default function ResultPage() {
  const scores = useLocation().state?.scores
  const [pets, setPets] = useState(null)
  const [error, setError] = useState('')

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

      <Link to="/quiz" className="quiz-back">
        ← Retake quiz
      </Link>
    </section>
  )
}
