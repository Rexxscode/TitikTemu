import { analyzeConsensus, type ConsensusResult } from '../engine'
import { getArchive, searchArchive } from './roomApi'
import type { ArchiveDetail, ArchiveSearchResponse, MatrixPayload } from './types'

export type { ArchiveDetail, ArchiveSearchResponse }

export function fetchArchiveList(filters: Record<string, string>, signal?: AbortSignal): Promise<ArchiveSearchResponse> {
  return searchArchive(filters, signal)
}

export function fetchArchiveDetail(code: string, signal?: AbortSignal): Promise<ArchiveDetail> {
  return getArchive(code, signal)
}

/** Archive detail already stores the frozen engine result; recompute only if it is missing. */
export function resolveArchiveResult(detail: ArchiveDetail, matrix?: MatrixPayload): ConsensusResult | null {
  if (detail.result && Array.isArray(detail.result.bridges)) return detail.result
  if (!matrix) return null
  return analyzeConsensus({
    statements: matrix.statements.map((statement) => ({ id: String(statement.id), text: statement.text })),
    voters: matrix.voters,
    votes: matrix.votes.flatMap((vote) => {
      const voterId = matrix.voters[vote.v]
      const statement = matrix.statements[vote.s]
      return voterId !== undefined && statement !== undefined
        ? [{ voterId, statementId: String(statement.id), value: vote.value }]
        : []
    }),
  })
}
