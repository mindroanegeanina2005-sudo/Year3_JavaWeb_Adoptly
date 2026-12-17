// src/quiz/Radar.jsx: hexagon chart of the 6 trait scores (0-10), optionally overlaid with a pet's.

import { TRAITS } from './questions'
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

export default function Radar({ scores, compare }) {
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
