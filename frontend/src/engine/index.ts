import { computeStatementScores, sortBridges, sortDivisive } from './bridge'
import { clusterPoints } from './kmeans'
import { imputeAndCenter, principalAxes, projectPoints, type RawRow } from './pca'
import { assessThreshold, isSignalSufficient, roundTo } from './threshold'
import type {
  ClusterInfo,
  ConsensusInput,
  ConsensusResult,
  OpinionPoint,
  ViewerPosition,
  VoteValue,
} from './types'

export * from './types'
export { CONSENSUS_THRESHOLD } from './types'

function emptyResult(
  threshold: ConsensusResult['threshold'],
  voterCount: number,
  statementCount: number,
  coverage: number,
): ConsensusResult {
  return {
    status: 'INSUFFICIENT_DATA',
    threshold,
    participantCount: voterCount,
    statementCount,
    coverage: roundTo(coverage, 4),
    k: 0,
    silhouette: 0,
    clusters: [],
    points: [],
    statements: [],
    bridges: [],
    divisive: [],
    viewer: null,
  }
}

/**
 * Pure consensus engine. Given approved statements + anonymous votes, returns
 * either an honest INSUFFICIENT_DATA report or the full opinion map, clusters,
 * bridge statements and divisive statements.
 */
export function analyzeConsensus(input: ConsensusInput): ConsensusResult {
  const statements = input.statements.map((statement) => ({
    id: String(statement.id),
    text: statement.text ?? '',
  }))
  const statementCount = statements.length
  const statementIndex = new Map<string, number>()
  statements.forEach((statement, index) => statementIndex.set(statement.id, index))

  const rawByVoter = new Map<string, Map<number, VoteValue>>()
  for (const vote of input.votes) {
    const statementId = String(vote.statementId)
    const column = statementIndex.get(statementId)
    if (column === undefined) continue
    const value = Number(vote.value)
    if (value !== 1 && value !== -1 && value !== 0) continue
    const voterId = String(vote.voterId)
    let row = rawByVoter.get(voterId)
    if (!row) {
      row = new Map<number, VoteValue>()
      rawByVoter.set(voterId, row)
    }
    row.set(column, value as VoteValue)
  }

  const activeVoters: string[] = []
  const seen = new Set<string>()
  for (const voter of input.voters ?? []) {
    const voterId = String(voter)
    if (rawByVoter.has(voterId) && !seen.has(voterId)) {
      seen.add(voterId)
      activeVoters.push(voterId)
    }
  }
  for (const voterId of rawByVoter.keys()) {
    if (!seen.has(voterId)) {
      seen.add(voterId)
      activeVoters.push(voterId)
    }
  }

  const voterCount = activeVoters.length
  let filledCells = 0
  for (const row of rawByVoter.values()) filledCells += row.size
  const coverage = voterCount > 0 && statementCount > 0 ? filledCells / (voterCount * statementCount) : 0

  const threshold = assessThreshold(voterCount, statementCount, filledCells)
  if (!isSignalSufficient(threshold, coverage)) {
    return emptyResult(threshold, voterCount, statementCount, coverage)
  }

  const rawRows: RawRow[][] = activeVoters.map((voterId) => {
    const row = rawByVoter.get(voterId)!
    return Array.from({ length: statementCount }, (_, column) => row.get(column) ?? null)
  })

  const centered = imputeAndCenter(rawRows)
  const [axisX, axisY] = principalAxes(centered)
  const coordinates = projectPoints(centered, axisX, axisY)
  const clustering = clusterPoints(coordinates)

  // Relabel clusters by size (desc) then centroid x (asc) for stable naming.
  const members = new Map<number, number[]>()
  clustering.labels.forEach((label, index) => {
    const list = members.get(label) ?? []
    list.push(index)
    members.set(label, list)
  })
  const centroidX = (memberIndexes: number[]): number =>
    memberIndexes.reduce((sum, index) => sum + coordinates[index][0], 0) / Math.max(1, memberIndexes.length)
  const oldIds = [...members.keys()].sort((a, b) => {
    const sizeCompare = members.get(b)!.length - members.get(a)!.length
    if (sizeCompare !== 0) return sizeCompare
    const xCompare = centroidX(members.get(a)!) - centroidX(members.get(b)!)
    if (Math.abs(xCompare) > 1e-12) return xCompare
    return a - b
  })
  const remap = new Map<number, number>()
  oldIds.forEach((oldId, newId) => remap.set(oldId, newId))
  const labels = clustering.labels.map((label) => remap.get(label)!)
  const clusterCount = oldIds.length

  const clusters: ClusterInfo[] = oldIds.map((oldId, newId) => {
    const indexes = members.get(oldId)!
    const sumX = indexes.reduce((sum, index) => sum + coordinates[index][0], 0)
    const sumY = indexes.reduce((sum, index) => sum + coordinates[index][1], 0)
    return {
      id: newId,
      size: indexes.length,
      centroid: [roundTo(sumX / indexes.length), roundTo(sumY / indexes.length)],
    }
  })

  const points: OpinionPoint[] = activeVoters.map((voterId, index) => ({
    voterId,
    x: roundTo(coordinates[index][0]),
    y: roundTo(coordinates[index][1]),
    cluster: labels[index],
  }))

  const statementResults = computeStatementScores(rawRows, statementCount, labels, clusterCount).map(
    (item) => ({
      ...item,
      statementId: statements[item.index].id,
    }),
  )

  let viewer: ViewerPosition | null = null
  if (input.viewerId) {
    const viewerIndex = activeVoters.indexOf(String(input.viewerId))
    if (viewerIndex !== -1) {
      viewer = {
        voterId: activeVoters[viewerIndex],
        cluster: labels[viewerIndex],
        x: roundTo(coordinates[viewerIndex][0]),
        y: roundTo(coordinates[viewerIndex][1]),
      }
    }
  }

  return {
    status: 'ok',
    threshold,
    participantCount: voterCount,
    statementCount,
    coverage: roundTo(coverage, 4),
    k: clusterCount,
    silhouette: roundTo(clustering.silhouette, 4),
    clusters,
    points,
    statements: statementResults,
    bridges: sortBridges(statementResults),
    divisive: sortDivisive(statementResults),
    viewer,
  }
}
