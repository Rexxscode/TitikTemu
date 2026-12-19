import { analyzeConsensus, type ConsensusInput, type ConsensusResult, type EngineVote } from '../engine'
import { apiRequest } from './http'
import type {
  ArchiveDetail,
  ArchiveSearchResponse,
  CommitmentInput,
  CommitmentResponse,
  CreatedRoomResponse,
  MatrixPayload,
  ModerationOverview,
  ModerationStatement,
  RejectionReason,
  RegisterRequest,
  RoomState,
  SubmitStatementResponse,
  VoteResponse,
} from './types'

export function createRoom(payload: RegisterRequest): Promise<CreatedRoomResponse> {
  return apiRequest<CreatedRoomResponse>('/api/rooms', { method: 'POST', body: payload })
}

export function getRoom(code: string, voterToken?: string | null, signal?: AbortSignal): Promise<RoomState> {
  return apiRequest<RoomState>(`/api/rooms/${encodeURIComponent(code)}`, { voterToken, signal })
}

export function getMatrix(code: string, voterToken?: string | null, signal?: AbortSignal): Promise<MatrixPayload> {
  return apiRequest<MatrixPayload>(`/api/rooms/${encodeURIComponent(code)}/matrix`, { voterToken, signal })
}

export function castVote(
  code: string,
  payload: { statement_id: number; value: number },
  voterToken: string,
): Promise<VoteResponse> {
  return apiRequest<VoteResponse>(`/api/rooms/${encodeURIComponent(code)}/votes`, {
    method: 'POST',
    body: payload,
    voterToken,
  })
}

export function submitStatement(
  code: string,
  payload: { text: string; lang?: string },
  voterToken: string,
): Promise<SubmitStatementResponse> {
  return apiRequest<SubmitStatementResponse>(`/api/rooms/${encodeURIComponent(code)}/statements`, {
    method: 'POST',
    body: payload,
    voterToken,
  })
}

export function getModeration(code: string, moderatorToken: string): Promise<ModerationOverview> {
  return apiRequest<ModerationOverview>(`/api/rooms/${encodeURIComponent(code)}/moderation`, {
    moderatorToken,
  })
}

export function moderateStatement(
  code: string,
  statementId: number,
  payload: { status: 'approved' | 'rejected'; rejection_reason?: RejectionReason },
  moderatorToken: string,
): Promise<ModerationStatement> {
  return apiRequest<ModerationStatement>(
    `/api/rooms/${encodeURIComponent(code)}/statements/${statementId}`,
    { method: 'PATCH', body: payload, moderatorToken },
  )
}

export function updateSettings(
  code: string,
  moderationEnabled: boolean,
  moderatorToken: string,
): Promise<ModerationOverview> {
  return apiRequest<ModerationOverview>(`/api/rooms/${encodeURIComponent(code)}/settings`, {
    method: 'PATCH',
    body: { moderation_enabled: moderationEnabled },
    moderatorToken,
  })
}

export function closeRoom(code: string, moderatorToken: string): Promise<ArchiveDetail> {
  return apiRequest<ArchiveDetail>(`/api/rooms/${encodeURIComponent(code)}/close`, {
    method: 'POST',
    body: {},
    moderatorToken,
  })
}

export function createCommitment(
  code: string,
  payload: CommitmentInput,
  moderatorToken: string,
): Promise<CommitmentResponse> {
  return apiRequest<CommitmentResponse>(`/api/rooms/${encodeURIComponent(code)}/commitments`, {
    method: 'POST',
    body: payload,
    moderatorToken,
  })
}

export function updateCommitment(
  code: string,
  commitmentId: number,
  payload: CommitmentInput,
  moderatorToken: string,
): Promise<CommitmentResponse> {
  return apiRequest<CommitmentResponse>(
    `/api/rooms/${encodeURIComponent(code)}/commitments/${commitmentId}`,
    { method: 'PATCH', body: payload, moderatorToken },
  )
}

export function searchArchive(filters: Record<string, string>, signal?: AbortSignal): Promise<ArchiveSearchResponse> {
  return apiRequest<ArchiveSearchResponse>('/api/archive', { query: filters, signal })
}

export function getArchive(code: string, signal?: AbortSignal): Promise<ArchiveDetail> {
  return apiRequest<ArchiveDetail>(`/api/archive/${encodeURIComponent(code)}`, { signal })
}

/** Convert the anonymised matrix payload into the shared engine input. */
export function matrixToEngineInput(matrix: MatrixPayload): ConsensusInput {
  const votes: EngineVote[] = []
  for (const vote of matrix.votes) {
    const voterId = matrix.voters[vote.v]
    const statement = matrix.statements[vote.s]
    if (voterId === undefined || statement === undefined) continue
    votes.push({ voterId, statementId: String(statement.id), value: vote.value })
  }
  return {
    statements: matrix.statements.map((statement) => ({ id: String(statement.id), text: statement.text })),
    voters: matrix.voters,
    votes,
    viewerId: matrix.viewerId,
  }
}

export function analyzeMatrix(matrix: MatrixPayload): ConsensusResult {
  return analyzeConsensus(matrixToEngineInput(matrix))
}
