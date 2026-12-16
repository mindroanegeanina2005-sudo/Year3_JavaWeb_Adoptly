// src/quiz/QuizPage.jsx (Member 1). Route: /quiz. Intro, then 12 statements one at a time.
// On finish it sends the trait scores (0-10) to /quiz/result as router state.

import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ANSWER_LABELS, QUESTIONS, scoreTraits } from './questions'
import './quiz.css'

export default function QuizPage() {
  const navigate = useNavigate()
  const [started, setStarted] = useState(false)
  const [step, setStep] = useState(0)
  const [answers, setAnswers] = useState({})

  if (!started) {
    return (
      <section className="quiz-page">
        <h1>Pet personality quiz</h1>
        <button type="button" className="btn quiz-start" onClick={() => setStarted(true)}>
          Take quiz
        </button>
        <div className="quiz-about">
          <h2>Find your non-verbal soulmate</h2>
          <p>
            Pets can't tell us what kind of home they dream of, and adopters don't always know which
            animal will fit their everyday life. A dog that needs two long walks a day can feel
            neglected with someone who loves quiet evenings, while an independent cat may be the
            perfect roommate for someone with a busy schedule.
          </p>
          <p>
            This quiz looks at six sides of your personality: energy, curiosity, independence,
            calmness, affection and sociability. We then compare your profile with the typical
            temperament of each species and show you the companions you are most likely to click
            with.
          </p>
          <p>
            A good match means a happier pet, a happier you, and fewer animals coming back to the
            shelter. It only takes about 2 minutes: 12 statements, no right or wrong answers.
          </p>
        </div>
      </section>
    )
  }

  const question = QUESTIONS[step]

  function answer(value) {
    const next = { ...answers, [question.id]: value }
    setAnswers(next)
    if (step < QUESTIONS.length - 1) setStep(step + 1)
    else navigate('/quiz/result', { state: { scores: scoreTraits(next) } })
  }

  return (
    <section className="quiz-page">
      <p className="quiz-progress">
        Question {step + 1} of {QUESTIONS.length}
      </p>
      <progress className="quiz-bar" value={step} max={QUESTIONS.length} />

      <fieldset className="quiz-question">
        <legend>{question.text}</legend>
        <div className="quiz-options">
          {ANSWER_LABELS.map((label, i) => (
            <button
              key={label}
              type="button"
              className={answers[question.id] === i + 1 ? 'btn' : 'btn btn-secondary'}
              onClick={() => answer(i + 1)}
            >
              {label}
            </button>
          ))}
        </div>
      </fieldset>

      {step > 0 && (
        <button type="button" className="quiz-back" onClick={() => setStep(step - 1)}>
          ← Back
        </button>
      )}
    </section>
  )
}
