export type VoteValue = 1 | -1 | 0

export const MIN_VOTERS = 7
export const MIN_STATEMENTS = 4
export const MIN_COVERAGE = 0.6
export const SILHOUETTE_MIN = 0.2
export const CONSENSUS_THRESHOLD = 0.6

export interface EngineStatement {
  id: string | number
  text?: string
}

export interface EngineVote {
  voterId: string
  statementId: string | number
  value: number
}

export interface ConsensusThreshold {
  minVoters: number
  minStatements: number
  minCoverage: number
  voters: number
  statements: number
  coverage: number
  votersNeeded: number
  statementsNeeded: number
  coverageNeeded: number
}

export interface ClusterInfo {
  id: number
  size: number
  centroid: [number, number]
}

export interface OpinionPoint {
  voterId: string
  x: number
  y: number
  cluster: number
}

export interface StatementConsensus {
  statementId: string
  index: number
  agreeCount: number
  totalCount: number
  bridgeScore: number
  divisiveScore: number
  minApproval: number
  maxApproval: number
  groupApprovals: number[]
  consensus: boolean
}

export interface ViewerPosition {
  voterId: string
  cluster: number
  x: number
  y: number
}

export interface ConsensusResult {
  status: 'ok' | 'INSUFFICIENT_DATA'
  threshold: ConsensusThreshold
  participantCount: number
  statementCount: number
  coverage: number
  k: number
  silhouette: number
  clusters: ClusterInfo[]
  points: OpinionPoint[]
  statements: StatementConsensus[]
  bridges: StatementConsensus[]
  divisive: StatementConsensus[]
  viewer: ViewerPosition | null
}

export interface ConsensusInput {
  statements: EngineStatement[]
  voters?: string[]
  votes: EngineVote[]
  viewerId?: string | null
}
