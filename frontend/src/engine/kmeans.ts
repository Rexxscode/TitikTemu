import { SILHOUETTE_MIN } from './types'

const MAX_ITERATIONS = 100
const EPSILON = 1e-12

export type Point2D = [number, number]

export interface ClusteringResult {
  labels: number[]
  k: number
  silhouette: number
}

function squaredDistance(a: Point2D, b: Point2D): number {
  return (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2
}

/**
 * Deterministic farthest-first k-means. Returns null when a cluster empties.
 */
export function runKMeans(points: Point2D[], k: number): number[] | null {
  const n = points.length
  if (n < k || k < 1) return null

  let first = 0
  let maxDistance = -1
  for (let i = 0; i < n; i++) {
    const distance = points[i][0] ** 2 + points[i][1] ** 2
    if (distance > maxDistance + EPSILON) {
      maxDistance = distance
      first = i
    }
  }

  const centroids: Point2D[] = [[...points[first]] as Point2D]
  while (centroids.length < k) {
    let farthest = 0
    let bestDistance = -1
    for (let i = 0; i < n; i++) {
      let minDistance = Infinity
      for (const centroid of centroids) {
        minDistance = Math.min(minDistance, squaredDistance(points[i], centroid))
      }
      if (minDistance > bestDistance + EPSILON) {
        bestDistance = minDistance
        farthest = i
      }
    }
    centroids.push([...points[farthest]] as Point2D)
  }

  let labels = new Array<number>(n).fill(0)
  for (let iteration = 0; iteration < MAX_ITERATIONS; iteration++) {
    const nextLabels = new Array<number>(n).fill(0)
    const sumX = new Array<number>(k).fill(0)
    const sumY = new Array<number>(k).fill(0)
    const counts = new Array<number>(k).fill(0)

    for (let i = 0; i < n; i++) {
      let nearest = 0
      let bestDistance = Infinity
      for (let c = 0; c < k; c++) {
        const distance = squaredDistance(points[i], centroids[c])
        if (distance < bestDistance - EPSILON) {
          bestDistance = distance
          nearest = c
        }
      }
      nextLabels[i] = nearest
      sumX[nearest] += points[i][0]
      sumY[nearest] += points[i][1]
      counts[nearest]++
    }

    for (let c = 0; c < k; c++) {
      if (counts[c] === 0) return null
      centroids[c] = [sumX[c] / counts[c], sumY[c] / counts[c]]
    }

    const unchanged = iteration > 0 && nextLabels.every((label, i) => label === labels[i])
    labels = nextLabels
    if (unchanged) break
  }

  return labels
}

export function silhouetteScore(points: Point2D[], labels: number[], k: number): number {
  const n = points.length
  const distances: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0))
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const distance = Math.sqrt(squaredDistance(points[i], points[j]))
      distances[i][j] = distance
      distances[j][i] = distance
    }
  }

  let total = 0
  for (let i = 0; i < n; i++) {
    const ownCluster = labels[i]
    let ownSum = 0
    let ownCount = 0
    for (let j = 0; j < n; j++) {
      if (j !== i && labels[j] === ownCluster) {
        ownSum += distances[i][j]
        ownCount++
      }
    }
    if (ownCount === 0) continue

    const a = ownSum / ownCount
    let b = Infinity
    for (let c = 0; c < k; c++) {
      if (c === ownCluster) continue
      let sum = 0
      let count = 0
      for (let j = 0; j < n; j++) {
        if (labels[j] === c) {
          sum += distances[i][j]
          count++
        }
      }
      if (count > 0) b = Math.min(b, sum / count)
    }
    if (!Number.isFinite(b)) continue
    const denominator = Math.max(a, b)
    total += denominator > EPSILON ? (b - a) / denominator : 0
  }

  return total / n
}

/**
 * Tries k ∈ {2, 3} and keeps the best silhouette. When even the best
 * silhouette is below 0.2, everyone collapses into one consensus cluster.
 */
export function clusterPoints(points: Point2D[]): ClusteringResult {
  const n = points.length
  let best: { labels: number[]; k: number; silhouette: number } | null = null

  for (const k of [2, 3]) {
    if (n < k) continue
    const labels = runKMeans(points, k)
    if (labels === null) continue
    const silhouette = silhouetteScore(points, labels, k)
    if (best === null || silhouette > best.silhouette + EPSILON) {
      best = { labels, k, silhouette }
    }
  }

  if (best === null || best.silhouette < SILHOUETTE_MIN) {
    return { labels: new Array<number>(n).fill(0), k: 1, silhouette: best?.silhouette ?? 0 }
  }

  return best
}
