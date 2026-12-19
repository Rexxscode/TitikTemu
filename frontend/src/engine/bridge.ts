import type { RawRow } from './pca'
import { roundTo } from './threshold'
import {
  CONSENSUS_THRESHOLD,
  type StatementConsensus,
  type VoteValue,
} from './types'

/**
 * For every statement and opinion group compute Laplace-smoothed approval:
 *   p(s,g) = (agree + 1) / (decisiveVotes + 2)
 * "Lewat" (0) counts as coverage but not as a decisive vote.
 *
 * Bridge Score  B(s) = Π_g p(s,g)
 * Divisive Score D(s) = max_g p(s,g) - min_g p(s,g)
 */
export function computeStatementScores(
  rawRows: RawRow[][],
  statementCount: number,
  labels: number[],
  clusterCount: number,
): StatementConsensus[] {
  const results: StatementConsensus[] = []

  for (let s = 0; s < statementCount; s++) {
    let agreeTotal = 0
    let decisiveTotal = 0
    const groupApprovals: number[] = []

    for (let g = 0; g < clusterCount; g++) {
      let agree = 0
      let decisive = 0
      for (let i = 0; i < rawRows.length; i++) {
        if (labels[i] !== g) continue
        const value: VoteValue | null = rawRows[i]?.[s] ?? null
        if (value === null || value === 0) continue
        decisive++
        if (value === 1) agree++
      }
      agreeTotal += agree
      decisiveTotal += decisive
      groupApprovals.push((agree + 1) / (decisive + 2))
    }

    const bridgeScore = groupApprovals.reduce((product, approval) => product * approval, 1)
    const minApproval = Math.min(...groupApprovals)
    const maxApproval = Math.max(...groupApprovals)

    results.push({
      statementId: '',
      index: s,
      agreeCount: agreeTotal,
      totalCount: decisiveTotal,
      bridgeScore: roundTo(bridgeScore),
      divisiveScore: roundTo(maxApproval - minApproval),
      minApproval: roundTo(minApproval),
      maxApproval: roundTo(maxApproval),
      groupApprovals: groupApprovals.map((approval) => roundTo(approval)),
      consensus: bridgeScore >= CONSENSUS_THRESHOLD - 1e-12,
    })
  }

  return results
}

export function sortBridges(items: StatementConsensus[]): StatementConsensus[] {
  return [...items].sort(
    (a, b) =>
      b.bridgeScore - a.bridgeScore ||
      b.minApproval - a.minApproval ||
      a.index - b.index,
  )
}

export function sortDivisive(items: StatementConsensus[]): StatementConsensus[] {
  return [...items].sort((a, b) => b.divisiveScore - a.divisiveScore || a.index - b.index)
}
