// src/quiz/SavedQuizResults.jsx: the user's saved quiz results, newest first (shown on the profile).

import { Link } from 'react-router-dom'
import Radar from './Radar'
import { SPECIES } from '../shared/speciesInfo'

const label = (value) => SPECIES.find((s) => s.value === value)?.label ?? value

export default function SavedQuizResults({ results = [] }) {
  return (
    <section>
      <h2>Your quiz results</h2>
      {results.length === 0 ? (
        <p>
          No saved results yet. <Link to="/quiz">Take the pet quiz</Link>
        </p>
      ) : (
        <ul className="quiz-matches">
          {[...results].reverse().map((result) => (
            <li key={result.savedAt?.toMillis?.() ?? result.personality} className="quiz-match">
              <Radar scores={result.scores} />
              <div>
                <h3>{result.personality}</h3>
                <p className="quiz-progress">Saved {result.savedAt?.toDate?.().toLocaleString()}</p>
                <ol>
                  {result.topMatches.map((m) => (
                    <li key={m.petId}>
                      <Link to={`/pets/${m.petId}`}>{m.name}</Link> ({label(m.species)}) · {m.match}% match
                    </li>
                  ))}
                </ol>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
