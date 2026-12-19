import {
  MIN_COVERAGE,
  MIN_STATEMENTS,
  MIN_VOTERS,
  type ConsensusThreshold,
} from './types'

const COVERAGE_EPSILON = 1e-12

export function roundTo(value: number, digits = 6): number {
  const factor = 10 ** digits
  return Math.round((value + Number.EPSILON) * factor) / factor
}

/**
 * Honest-signal threshold: the engine refuses to draw clusters until there
 * are enough active voters, enough approved statements and dense enough votes.
 */
export function assessThreshold(
  voters: number,
  statements: number,
  filledCells: number,
): ConsensusThreshold {
  const coverage = voters > 0 && statements > 0 ? filledCells / (voters * statements) : 0

  return {
    minVoters: MIN_VOTERS,
    minStatements: MIN_STATEMENTS,
    minCoverage: MIN_COVERAGE,
    voters,
    statements,
    coverage: roundTo(coverage, 4),
    votersNeeded: Math.max(0, MIN_VOTERS - voters),
    statementsNeeded: Math.max(0, MIN_STATEMENTS - statements),
    coverageNeeded: roundTo(Math.max(0, MIN_COVERAGE - coverage), 4),
  }
}

export function isSignalSufficient(threshold: ConsensusThreshold, rawCoverage: number): boolean {
  return (
    threshold.voters >= threshold.minVoters &&
    threshold.statements >= threshold.minStatements &&
    rawCoverage >= threshold.minCoverage - COVERAGE_EPSILON
  )
}
