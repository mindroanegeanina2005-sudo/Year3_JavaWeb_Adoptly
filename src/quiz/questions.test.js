import { describe, expect, it } from 'vitest'
import { QUESTIONS, TRAITS, scoreTraits } from './questions'

const allAnswers = (value) => Object.fromEntries(QUESTIONS.map((q) => [q.id, value]))

describe('scoreTraits', () => {
  it('maps all 1s to 0 and all 5s to 10', () => {
    expect(Object.values(scoreTraits(allAnswers(1)))).toEqual(TRAITS.map(() => 0))
    expect(Object.values(scoreTraits(allAnswers(5)))).toEqual(TRAITS.map(() => 10))
  })

  it('scores each trait from its own two questions', () => {
    const answers = allAnswers(1)
    answers[1] = 5 // energy
    answers[7] = 3 // energy
    expect(scoreTraits(answers)).toMatchObject({ energy: 7.5, curiosity: 0 })
  })
})
