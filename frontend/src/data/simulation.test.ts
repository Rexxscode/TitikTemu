import { describe, expect, it } from 'vitest'
import { analyzeMatrix } from '../services/roomApi'
import {
  DEMO_INITIAL_VOTERS,
  DEMO_TOTAL_POOL,
  addDemoVoters,
  buildDemoMatrix,
  createDemoState,
  joinDemoViewer,
  normalizeDemoCommitments,
  setDemoViewerVote,
  updateDemoCommitment,
} from './simulation'

describe('offline demo simulation', () => {
  it('starts with 120 synthetic voters, three opinion groups and strong bridges', () => {
    const state = createDemoState()
    const matrix = buildDemoMatrix(state, 'id')
    expect(matrix.voters).toHaveLength(DEMO_INITIAL_VOTERS)

    const result = analyzeMatrix(matrix)
    expect(result.status).toBe('ok')
    expect(result.k).toBe(3)
    expect(result.participantCount).toBe(DEMO_INITIAL_VOTERS)
    expect(result.silhouette).toBeGreaterThanOrEqual(0.2)

    const strongBridges = result.bridges.filter((item) => item.consensus)
    expect(strongBridges.length).toBeGreaterThanOrEqual(2)
    expect(['1', '2', '3', '4']).toContain(result.bridges[0].statementId)
    expect(result.divisive[0].divisiveScore).toBeGreaterThan(0.5)
  })

  it('is deterministic across repeated builds', () => {
    const first = buildDemoMatrix(createDemoState(), 'id')
    const second = buildDemoMatrix(createDemoState(), 'id')
    expect(first.votes).toEqual(second.votes)
    expect(analyzeMatrix(first)).toEqual(analyzeMatrix(second))
  })

  it('adds voters up to the pool limit and keeps the clustering intact', () => {
    let state = createDemoState()
    state = addDemoVoters(state, 1000)
    expect(state.activeCount).toBe(DEMO_TOTAL_POOL)
    const result = analyzeMatrix(buildDemoMatrix(state, 'en'))
    expect(result.status).toBe('ok')
    expect(result.k).toBe(3)
    expect(addDemoVoters(state, 10)).toBe(state)
  })

  it('places the viewer once they have rated statements', () => {
    let state = joinDemoViewer(createDemoState())
    const emptyViewer = analyzeMatrix(buildDemoMatrix(state, 'id'))
    expect(emptyViewer.viewer).toBeNull()

    // A voter whose pattern matches the first bloc.
    state = setDemoViewerVote(state, 's1', 1)
    state = setDemoViewerVote(state, 's2', 1)
    state = setDemoViewerVote(state, 's3', 1)
    state = setDemoViewerVote(state, 's4', 1)
    state = setDemoViewerVote(state, 's5', -1)
    const result = analyzeMatrix(buildDemoMatrix(state, 'id'))
    expect(result.viewer).not.toBeNull()
    expect(result.viewer?.voterId).toBe('you')
    expect(result.viewer?.cluster).toBeGreaterThanOrEqual(0)
    expect(result.participantCount).toBe(DEMO_INITIAL_VOTERS + 1)
  })

  it('updates promise progress locally and localises titles', () => {
    let state = createDemoState()
    const before = normalizeDemoCommitments(state.commitments, 'en')
    expect(before[0].title).toContain('Announce extra study sessions')

    state = updateDemoCommitment(state, 2, { status: 'in_progress', note: 'Roster is ready.' })
    const after = normalizeDemoCommitments(state.commitments, 'id')
    expect(after[1].status).toBe('in_progress')
    expect(after[1].updateNote).toBe('Roster is ready.')
    expect(after[1].updates).toHaveLength(2)

    const unchanged = updateDemoCommitment(state, 2, { status: 'in_progress', note: '' })
    expect(unchanged).toBe(state)
  })
})
