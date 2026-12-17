// src/quiz/questions.js: the 12 quiz statements, 2 per trait, answered 1-5.

// Fixed hexagon order: neighbouring traits form the 6 personalities.
export const TRAITS = ['energy', 'curiosity', 'independence', 'calmness', 'affection', 'sociability']

export const ANSWER_LABELS = ['Strongly disagree', 'Disagree', 'Neutral', 'Agree', 'Strongly agree']

// Shuffled so the same trait never appears twice in a row.
export const QUESTIONS = [
  { id: 1, trait: 'energy', text: 'I like to start my day with a run, a long walk or some exercise.' },
  { id: 2, trait: 'affection', text: 'I love cuddles and physical closeness with the ones I care about.' },
  { id: 3, trait: 'curiosity', text: 'I enjoy trying new places, foods and hobbies.' },
  { id: 4, trait: 'calmness', text: 'A quiet evening at home sounds perfect to me.' },
  { id: 5, trait: 'sociability', text: 'I often have friends or family over at my place.' },
  { id: 6, trait: 'independence', text: 'I am happy spending a whole day on my own.' },
  { id: 7, trait: 'energy', text: 'I would rather spend my weekend outdoors than on the couch.' },
  { id: 8, trait: 'curiosity', text: 'I like figuring out how things work and solving puzzles.' },
  { id: 9, trait: 'affection', text: 'I want a pet that follows me around and wants my attention.' },
  { id: 10, trait: 'independence', text: 'My schedule is busy and I am often away from home for many hours.' },
  { id: 11, trait: 'sociability', text: 'I feel energised after spending time in a big group of people.' },
  { id: 12, trait: 'calmness', text: 'I prefer a predictable routine over surprises.' },
]

// answers: { [questionId]: 1..5 } -> { [trait]: 0..10 }. Two answers per trait sum to 2..10.
export function scoreTraits(answers) {
  const sums = Object.fromEntries(TRAITS.map((t) => [t, 0]))
  for (const q of QUESTIONS) sums[q.trait] += answers[q.id]
  return Object.fromEntries(TRAITS.map((t) => [t, (sums[t] - 2) * 1.25]))
}
