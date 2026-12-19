import type { VoteValue } from './types'

const POWER_ITERATIONS = 200
const POWER_TOLERANCE = 1e-9

export type RawRow = (VoteValue | null)[]

export function dot(a: number[], b: number[]): number {
  let sum = 0
  for (let i = 0; i < a.length; i++) {
    sum += a[i] * b[i]
  }
  return sum
}

export function norm(vector: number[]): number {
  return Math.sqrt(dot(vector, vector))
}

function normalize(vector: number[]): number[] | null {
  const length = norm(vector)
  if (length < 1e-12) return null
  return vector.map((value) => value / length)
}

function orthogonalize(vector: number[], axis: number[]): number[] | null {
  const factor = dot(vector, axis)
  return normalize(vector.map((value, index) => value - factor * axis[index]))
}

function canonicalSign(vector: number[]): number[] {
  let largest = 0
  let sign = 1
  for (const value of vector) {
    if (Math.abs(value) > largest + 1e-12) {
      largest = Math.abs(value)
      sign = value >= 0 ? 1 : -1
    }
  }
  return vector.map((value) => value * sign)
}

function basisVector(length: number, index: number): number[] {
  const vector = new Array<number>(length).fill(0)
  vector[Math.min(index, length - 1)] = 1
  return vector
}

/**
 * Mean-impute empty cells with each column's mean, then center every column.
 */
export function imputeAndCenter(rawRows: RawRow[][]): number[][] {
  const rowCount = rawRows.length
  const columnCount = rowCount > 0 ? rawRows[0].length : 0

  const columnMean: number[] = []
  for (let s = 0; s < columnCount; s++) {
    let sum = 0
    let count = 0
    for (let i = 0; i < rowCount; i++) {
      const value = rawRows[i][s]
      if (value !== null) {
        sum += value
        count++
      }
    }
    columnMean.push(count > 0 ? sum / count : 0)
  }

  const matrix: number[][] = []
  const columnSums = new Array<number>(columnCount).fill(0)
  for (let i = 0; i < rowCount; i++) {
    const row: number[] = []
    for (let s = 0; s < columnCount; s++) {
      const raw = rawRows[i][s]
      const value = raw !== null ? raw : columnMean[s]
      row.push(value)
      columnSums[s] += value
    }
    matrix.push(row)
  }

  const centered: number[][] = []
  for (let i = 0; i < rowCount; i++) {
    const row: number[] = []
    for (let s = 0; s < columnCount; s++) {
      row.push(matrix[i][s] - columnSums[s] / rowCount)
    }
    centered.push(row)
  }
  return centered
}

/**
 * Top-2 principal axes via power iteration on Xc^T Xc (no covariance matrix).
 * The second axis is deflated against the first and orthogonalised each step.
 */
export function principalAxes(centered: number[][]): [number[], number[]] {
  const n = centered.length
  const s = n > 0 ? centered[0].length : 0
  if (s === 0) return [[], []]

  const apply = (vector: number[]): number[] => {
    const u = new Array<number>(s).fill(0)
    for (let i = 0; i < n; i++) {
      const row = centered[i]
      const projection = dot(row, vector)
      for (let j = 0; j < s; j++) {
        u[j] += row[j] * projection
      }
    }
    return u
  }

  const seedX = Array.from({ length: s }, (_, j) => Math.sin(j + 1))
  let axisX = normalize(seedX) ?? basisVector(s, 0)
  for (let iteration = 0; iteration < POWER_ITERATIONS; iteration++) {
    const next = normalize(apply(axisX))
    if (next === null) break
    const converged =
      norm(next.map((value, i) => value - axisX[i])) < POWER_TOLERANCE ||
      norm(next.map((value, i) => value + axisX[i])) < POWER_TOLERANCE
    axisX = next
    if (converged) break
  }
  axisX = canonicalSign(axisX)

  const seedY = Array.from({ length: s }, (_, j) => Math.cos(j + 1))
  let axisY = orthogonalize(normalize(seedY) ?? basisVector(s, s > 1 ? 1 : 0), axisX)
  if (axisY === null) {
    axisY = orthogonalize(basisVector(s, s > 1 ? 1 : 0), axisX) ?? new Array<number>(s).fill(0)
  }
  for (let iteration = 0; iteration < POWER_ITERATIONS; iteration++) {
    const next = orthogonalize(apply(axisY), axisX)
    if (next === null) {
      axisY = new Array<number>(s).fill(0)
      break
    }
    const converged =
      norm(next.map((value, i) => value - axisY[i])) < POWER_TOLERANCE ||
      norm(next.map((value, i) => value + axisY[i])) < POWER_TOLERANCE
    axisY = next
    if (converged) break
  }
  axisY = canonicalSign(axisY)

  return [axisX, axisY]
}

export function projectPoints(centered: number[][], axisX: number[], axisY: number[]): [number, number][] {
  return centered.map((row) => [dot(row, axisX), dot(row, axisY)])
}
