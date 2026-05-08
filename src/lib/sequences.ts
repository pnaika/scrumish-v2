import type { PointingType } from '../types'

const FIBONACCI = [1, 2, 3, 5, 8, 13, 21, 34, 55, 89]
const SEMI_FIBONACCI = [0, 0.5, 1, 2, 3, 5, 8, 13, 20, 40, 100]

export function getCardValues(type: PointingType, totalCards: number): (string | number)[] {
  let base: (string | number)[]

  switch (type) {
    case 'fibonacci':
      base = FIBONACCI.slice(0, totalCards)
      break
    case 'semi-fibonacci':
      base = SEMI_FIBONACCI.slice(0, totalCards)
      break
    case 'sequence':
      base = Array.from({ length: totalCards }, (_, i) => i + 1)
      break
    case 'sequence-multiple':
      base = Array.from({ length: totalCards }, (_, i) => (i + 1) * 2)
      break
    default:
      base = FIBONACCI.slice(0, totalCards)
  }

  return [...base, '?', '☕']
}

export function calculateStats(scores: (string | number)[]): {
  average: number | null
  min: number | null
  max: number | null
} {
  const numeric = scores
    .map((s) => (typeof s === 'number' ? s : parseFloat(String(s))))
    .filter((n) => !isNaN(n))

  if (numeric.length === 0) return { average: null, min: null, max: null }

  const sum = numeric.reduce((a, b) => a + b, 0)
  return {
    average: Math.round((sum / numeric.length) * 10) / 10,
    min: Math.min(...numeric),
    max: Math.max(...numeric),
  }
}
