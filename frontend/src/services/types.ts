import type { ConsensusResult } from '../engine'

export type Language = 'id' | 'en'

export type RoomStatus = 'open' | 'closed'
export type StatementModerationStatus = 'pending' | 'approved' | 'rejected'
export type RejectionReason = 'duplicate' | 'rude' | 'off_topic' | 'other'
export type CommitmentStatus = 'planned' | 'in_progress' | 'done' | 'deferred'

export interface Room {
  code: string
  title: string
  question: string
  description: string | null
  language: Language
  category: string | null
  academicYear: string | null
  status: RoomStatus
  moderationEnabled: boolean
  createdAt: string | null
  closedAt: string | null
}

export interface PublicStatement {
  id: number
  text: string
  lang: string
  isSeed: boolean
  createdAt: string | null
}

export interface OwnStatement {
  id: number
  text: string
  lang: string
  status: StatementModerationStatus
  rejectionReason: RejectionReason | null
  createdAt: string | null
}

export interface StatementCounts {
  agree: number
  disagree: number
  skip: number
}

export interface ModerationStatement {
  id: number
  text: string
  lang: string
  status: StatementModerationStatus
  isSeed: boolean
  rejectionReason: RejectionReason | null
  createdAt: string | null
  counts: StatementCounts
}

export interface CommitmentUpdateEntry {
  id: number
  status: CommitmentStatus
  note: string | null
  createdAt: string | null
}

export interface Commitment {
  id: number
  statementId: number | null
  title: string
  ownerName: string
  dueDate: string | null
  status: CommitmentStatus
  updateNote: string | null
  updatedAt: string | null
  updates: CommitmentUpdateEntry[]
}

export interface RoomStats {
  participants: number
  votesCast: number
  approvedStatements: number
}

export interface RoomState {
  room: Room
  statements: PublicStatement[]
  myVotes: Record<string, number>
  myStatements: OwnStatement[]
  commitments: Commitment[]
  stats: RoomStats
}

export interface MatrixStatement {
  id: number
  text: string
  lang: string
}

export interface MatrixVote {
  v: number
  s: number
  value: number
}

export interface MatrixPayload {
  room: {
    code: string
    status: RoomStatus
  }
  statements: MatrixStatement[]
  voters: string[]
  votes: MatrixVote[]
  viewerId: string | null
}

export interface RegisterRequest {
  title: string
  question: string
  description?: string | null
  language: Language
  category?: string | null
  academic_year?: string | null
  moderation_enabled?: boolean
  seeds: string[]
}

export interface CreatedRoomResponse {
  room: Room
  moderatorToken: string
}

export interface SubmitStatementResponse {
  statement: OwnStatement
  moderationEnabled: boolean
}

export interface VoteResponse {
  statementId: number
  value: number
}

export interface ModerationStats {
  participants: number
  votesCast: number
  approvedStatements: number
  pendingStatements: number
  rejectedStatements: number
}

export interface ModerationOverview {
  room: {
    code: string
    title: string
    question: string
    status: RoomStatus
    moderationEnabled: boolean
    closedAt: string | null
  }
  pending: ModerationStatement[]
  statements: ModerationStatement[]
  commitments: Commitment[]
  stats: ModerationStats
}

export interface CommitmentResponse {
  commitment: Commitment
}

export interface CommitmentInput {
  statement_id?: number | null
  title?: string
  owner_name?: string
  due_date?: string | null
  status?: CommitmentStatus
  update_note?: string | null
}

export interface ArchiveListItem {
  code: string
  title: string
  question: string
  category: string | null
  academicYear: string | null
  language: Language
  closedAt: string | null
  participantCount: number
  status: 'ok' | 'INSUFFICIENT_DATA'
  clusterCount: number
  bridgeCount: number
  divisiveCount: number
  commitmentsCount: number
  doneCommitmentsCount: number
}

export interface ArchiveSearchResponse {
  items: ArchiveListItem[]
  filters: {
    categories: string[]
    years: string[]
  }
}

export interface ArchiveDetail {
  code: string
  archivedAt: string | null
  participantCount: number
  room: Room
  statements: MatrixStatement[]
  result: ConsensusResult
  commitments: Commitment[]
}
