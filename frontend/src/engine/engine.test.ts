import { describe, expect, it } from 'vitest'
import { analyzeConsensus, type EngineStatement, type EngineVote } from './index'
import { clusterPoints, runKMeans, silhouetteScore } from './kmeans'
import { dot, imputeAndCenter, principalAxes } from './pca'

function statements(ids: string[]): EngineStatement[] {
  return ids.map((id) => ({ id, text: `Statement ${id}` }))
}

function grid(ids: string[], rows: (number | null)[][]): EngineVote[] {
  const votes: EngineVote[] = []
  rows.forEach((row, rowIndex) => {
    row.forEach((value, columnIndex) => {
      if (value === null || value === undefined) return
      votes.push({
        voterId: `voter-${rowIndex + 1}`,
        statementId: ids[columnIndex],
        value,
      })
    })
  })
  return votes
}

function voters(count: number): string[] {
  return Array.from({ length: count }, (_, index) => `voter-${index + 1}`)
}

describe('consensus engine thresholds', () => {
  it('returns INSUFFICIENT_DATA when fewer than 7 voters are active', () => {
    const ids = ['s1', 's2', 's3', 's4']
    const result = analyzeConsensus({
      statements: statements(ids),
      voters: voters(6),
      votes: grid(ids, Array.from({ length: 6 }, () => [1, 1, 1, 1])),
    })

    expect(result.status).toBe('INSUFFICIENT_DATA')
    expect(result.threshold.voters).toBe(6)
    expect(result.threshold.votersNeeded).toBe(1)
    expect(result.k).toBe(0)
    expect(result.clusters).toEqual([])
    expect(result.points).toEqual([])
    expect(result.bridges).toEqual([])
  })

  it('returns INSUFFICIENT_DATA when approved statements are fewer than 4', () => {
    const ids = ['s1', 's2', 's3']
    const result = analyzeConsensus({
      statements: statements(ids),
      voters: voters(8),
      votes: grid(ids, Array.from({ length: 8 }, () => [1, 1, 1])),
    })

    expect(result.status).toBe('INSUFFICIENT_DATA')
    expect(result.threshold.statementsNeeded).toBe(1)
  })

  it('returns INSUFFICIENT_DATA when matrix coverage is below 60%', () => {
    const ids = ['s1', 's2', 's3', 's4', 's5']
    const rows = Array.from({ length: 8 }, () => [1, 1, null, null, null])
    const result = analyzeConsensus({
      statements: statements(ids),
      voters: voters(8),
      votes: grid(ids, rows),
    })

    expect(result.status).toBe('INSUFFICIENT_DATA')
    expect(result.coverage).toBeCloseTo(0.4, 4)
    expect(result.threshold.coverageNeeded).toBeCloseTo(0.2, 4)
  })

  it('activates clusters exactly at the 60% coverage boundary', () => {
    const ids = ['s1', 's2', 's3', 's4', 's5']
    const rows = Array.from({ length: 7 }, (_, voter) =>
      [1, voter < 4 ? 1 : -1, voter < 4 ? -1 : 1, 1, voter === 0 ? null : 1],
    )
    // 7 voters × 5 statements = 35 cells, 1 missing = 34/35 filled.
    const result = analyzeConsensus({
      statements: statements(ids),
      voters: voters(7),
      votes: grid(ids, rows),
    })

    expect(result.status).toBe('ok')
    expect(result.coverage).toBeGreaterThan(0.6)
  })
})

describe('consensus engine clustering and bridge scores', () => {
  it('collapses unanimous voters into one consensus cluster', () => {
    const ids = ['s1', 's2', 's3', 's4']
    const result = analyzeConsensus({
      statements: statements(ids),
      voters: voters(8),
      votes: grid(ids, Array.from({ length: 8 }, () => [1, 1, 1, 1])),
    })

    expect(result.status).toBe('ok')
    expect(result.k).toBe(1)
    expect(result.clusters).toHaveLength(1)
    expect(result.clusters[0].size).toBe(8)
    expect(result.bridges[0].bridgeScore).toBeCloseTo(0.9, 4)
    expect(result.bridges[0].divisiveScore).toBe(0)
    expect(result.bridges[0].consensus).toBe(true)
  })

  it('detects two sharply split blocs and ranks bridge vs divisive statements', () => {
    const ids = ['common-a', 'common-b', 'split-a', 'split-b']
    const rows = [
      ...Array.from({ length: 4 }, () => [1, 1, 1, -1]),
      ...Array.from({ length: 4 }, () => [1, 1, -1, 1]),
    ]
    const result = analyzeConsensus({
      statements: statements(ids),
      voters: voters(8),
      votes: grid(ids, rows),
      viewerId: 'voter-6',
    })

    expect(result.status).toBe('ok')
    expect(result.k).toBe(2)
    expect(result.clusters.map((cluster) => cluster.size)).toEqual([4, 4])

    const topBridge = result.bridges[0]
    expect(['common-a', 'common-b']).toContain(topBridge.statementId)
    expect(topBridge.bridgeScore).toBeCloseTo((5 / 6) ** 2, 3)
    expect(topBridge.consensus).toBe(true)

    const topDivisive = result.divisive[0]
    expect(['split-a', 'split-b']).toContain(topDivisive.statementId)
    expect(topDivisive.divisiveScore).toBeCloseTo(4 / 6, 3)
    expect(topDivisive.bridgeScore).toBeCloseTo((5 / 6) * (1 / 6), 3)
    expect(topDivisive.groupApprovals).toHaveLength(2)
    expect(topDivisive.consensus).toBe(false)

    expect(result.viewer).not.toBeNull()
    expect(result.viewer?.voterId).toBe('voter-6')
    const viewerPoint = result.points.find((point) => point.voterId === 'voter-6')
    expect(viewerPoint?.cluster).toBe(result.viewer?.cluster)
  })

  it('finds a strong bridge across three opinion groups', () => {
    const ids = ['common', 'c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7']
    const signatures = [
      [1, 1, 1, -1, -1, -1],
      [1, -1, -1, 1, 1, -1],
      [-1, 1, -1, 1, -1, 1],
    ]
    const rows = signatures.flatMap((signature) =>
      Array.from({ length: 8 }, () => [1, 1, ...signature]),
    )
    const result = analyzeConsensus({
      statements: statements(ids),
      voters: voters(24),
      votes: grid(ids, rows),
    })

    expect(result.status).toBe('ok')
    expect(result.k).toBe(3)
    expect(result.participantCount).toBe(24)
    const common = result.statements.find((item) => item.statementId === 'common')
    expect(common?.groupApprovals[0]).toBeCloseTo(0.9, 3)
    expect(common?.bridgeScore).toBeCloseTo(0.9 ** 3, 3)
    expect(common?.consensus).toBe(true)
  })

  it('counts "Lewat" as coverage but never as agreement', () => {
    const ids = ['s1', 's2', 's3', 's4']
    const result = analyzeConsensus({
      statements: statements(ids),
      voters: voters(8),
      votes: grid(ids, Array.from({ length: 8 }, () => [1, 1, 0, 1])),
    })

    expect(result.coverage).toBe(1)
    const skipped = result.statements.find((item) => item.statementId === 's3')
    expect(skipped?.totalCount).toBe(0)
    expect(skipped?.minApproval).toBeCloseTo(0.5, 3)
    expect(skipped?.bridgeScore).toBeCloseTo(0.5, 3)
    expect(skipped?.consensus).toBe(false)
  })

  it('mean-imputes sparse cells without producing NaN coordinates', () => {
    const ids = ['s1', 's2', 's3', 's4', 's5']
    const rows: (number | null)[][] = Array.from({ length: 10 }, (_, index) => [
      1,
      index < 5 ? 1 : -1,
      index < 5 ? 1 : -1,
      index < 5 ? -1 : 1,
      1,
    ])
    rows[0][1] = null
    rows[1][2] = null
    rows[8][3] = null
    rows[9][4] = null

    const result = analyzeConsensus({
      statements: statements(ids),
      voters: voters(10),
      votes: grid(ids, rows as number[][]),
    })

    expect(result.status).toBe('ok')
    expect(result.participantCount).toBe(10)
    expect(result.coverage).toBeCloseTo(0.92, 2)
    for (const point of result.points) {
      expect(Number.isFinite(point.x)).toBe(true)
      expect(Number.isFinite(point.y)).toBe(true)
    }
    for (const item of result.statements) {
      expect(Number.isFinite(item.bridgeScore)).toBe(true)
    }
  })

  it('is deterministic for identical input', () => {
    const ids = ['s1', 's2', 's3', 's4']
    const rows = [
      [1, 1, -1, 0],
      [1, -1, 1, 0],
      [1, 1, 1, -1],
      [-1, 1, 1, 1],
      [-1, -1, 1, 1],
      [-1, 1, -1, 0],
      [1, -1, -1, 1],
      [-1, -1, -1, 0],
    ]
    const input = { statements: statements(ids), voters: voters(8), votes: grid(ids, rows) }
    expect(analyzeConsensus(input)).toEqual(analyzeConsensus(input))
  })

  it('ignores votes for unknown statements and invalid values', () => {
    const ids = ['s1', 's2', 's3', 's4']
    const votes = grid(ids, Array.from({ length: 8 }, () => [1, 1, 1, 1]))
    votes.push({ voterId: 'voter-1', statementId: 'ghost', value: 1 })
    votes.push({ voterId: 'voter-2', statementId: 's1', value: 9 })

    const result = analyzeConsensus({ statements: statements(ids), voters: voters(8), votes })
    expect(result.status).toBe('ok')
    expect(result.participantCount).toBe(8)
    expect(result.coverage).toBe(1)
  })

  it('returns null viewer when the requested voter has not voted', () => {
    const ids = ['s1', 's2', 's3', 's4']
    const result = analyzeConsensus({
      statements: statements(ids),
      voters: voters(8),
      votes: grid(ids, Array.from({ length: 8 }, () => [1, 1, 1, 1])),
      viewerId: 'voter-99',
    })
    expect(result.viewer).toBeNull()
  })
})

describe('pca and kmeans building blocks', () => {
  it('produces orthonormal principal axes with descending variance', () => {
    const raw = [
      [1, 1, -1],
      [-1, -1, 1],
      [1, 0, -1],
      [-1, 0, 1],
      [1, -1, -1],
      [-1, 1, 1],
    ] as (1 | -1 | 0 | null)[][]
    const centered = imputeAndCenter(raw)
    const [axisX, axisY] = principalAxes(centered)

    expect(Math.abs(dot(axisX, axisX) - 1)).toBeLessThan(1e-6)
    expect(Math.abs(dot(axisY, axisY) - 1)).toBeLessThan(1e-6)
    expect(Math.abs(dot(axisX, axisY))).toBeLessThan(1e-6)

    const variance = (axis: number[]) =>
      centered.reduce((sum, row) => sum + dot(row, axis) ** 2, 0)
    expect(variance(axisX)).toBeGreaterThanOrEqual(variance(axisY) - 1e-9)
  })

  it('separates two obvious point clouds and collapses identical points', () => {
    const points: [number, number][] = [
      [0, 0],
      [0.1, 0.2],
      [-0.1, 0.1],
      [5, 5],
      [5.2, 4.8],
      [4.9, 5.1],
    ]
    const labels = runKMeans(points, 2)
    expect(labels).not.toBeNull()
    const firstCluster = labels![0]
    expect(labels!.slice(0, 3).every((label) => label === firstCluster)).toBe(true)
    expect(labels!.slice(3).every((label) => label !== firstCluster)).toBe(true)
    expect(silhouetteScore(points, labels!, 2)).toBeGreaterThan(0.8)

    const collapsed = clusterPoints([
      [0, 0],
      [0, 0],
      [0, 0],
    ])
    expect(collapsed.k).toBe(1)
    expect(collapsed.labels).toEqual([0, 0, 0])
  })
})
