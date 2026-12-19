import type { VoteValue } from '../engine'
import type { Commitment, CommitmentStatus, Language, MatrixPayload } from '../services/types'
import { addDaysIso } from '../utils/format'
import type { LocalizedText } from './templates'

/**
 * Offline simulation dataset. Everything here is deterministic: the same seed
 * always produces the same 120 starting voters, so tests and demos are stable.
 */

export interface DemoStatement {
  id: string
  isSeed: boolean
  text: LocalizedText
}

export const DEMO_STATEMENTS: DemoStatement[] = [
  {
    id: 's1',
    isSeed: true,
    text: {
      id: 'Jam belajar tambahan sebaiknya diumumkan minimal tiga hari sebelumnya.',
      en: 'Extra study sessions should be announced at least three days in advance.',
    },
  },
  {
    id: 's2',
    isSeed: true,
    text: {
      id: 'Kegiatan ekstrakurikuler tidak boleh mengurangi jam istirahat siswa.',
      en: 'Extracurricular activities must not cut into students’ break time.',
    },
  },
  {
    id: 's3',
    isSeed: true,
    text: {
      id: 'Sekolah perlu menyediakan ruang belajar mandiri yang tenang di luar jam pelajaran.',
      en: 'The school should provide quiet independent study spaces outside class hours.',
    },
  },
  {
    id: 's4',
    isSeed: true,
    text: {
      id: 'Evaluasi jam belajar sebaiknya melibatkan perwakilan siswa setiap semester.',
      en: 'Study-hour reviews should involve student representatives every semester.',
    },
  },
  {
    id: 's5',
    isSeed: false,
    text: {
      id: 'Kegiatan ekstrakurikuler sebaiknya dipindah ke akhir pekan agar jam belajar tidak terganggu.',
      en: 'Extracurriculars should move to weekends so study hours are not interrupted.',
    },
  },
  {
    id: 's6',
    isSeed: false,
    text: {
      id: 'Jam istirahat sebaiknya dipersingkat untuk menambah waktu pelajaran inti.',
      en: 'Break time should be shortened to add more core lesson time.',
    },
  },
  {
    id: 's7',
    isSeed: false,
    text: {
      id: 'Setiap siswa sebaiknya bebas memilih jadwal belajar mandiri.',
      en: 'Every student should be free to choose their own independent study schedule.',
    },
  },
  {
    id: 's8',
    isSeed: false,
    text: {
      id: 'Latihan tambahan menjelang ujian sebaiknya bersifat opsional, bukan wajib.',
      en: 'Extra practice before exams should be optional, not mandatory.',
    },
  },
]

export const DEMO_STATEMENT_IDS = DEMO_STATEMENTS.map((statement) => statement.id)
export const DEMO_INITIAL_VOTERS = 120
export const DEMO_TOTAL_POOL = 240
export const DEMO_VIEWER_ID = 'you'

interface BlocProfile {
  size: number
  approval: Record<string, number>
}

const BLOCS: BlocProfile[] = [
  {
    size: 48,
    approval: { s1: 0.92, s2: 0.88, s3: 0.92, s4: 0.9, s5: 0.12, s6: 0.9, s7: 0.12, s8: 0.22 },
  },
  {
    size: 44,
    approval: { s1: 0.92, s2: 0.87, s3: 0.9, s4: 0.9, s5: 0.9, s6: 0.12, s7: 0.9, s8: 0.88 },
  },
  {
    size: 28,
    approval: { s1: 0.94, s2: 0.86, s3: 0.92, s4: 0.92, s5: 0.16, s6: 0.06, s7: 0.91, s8: 0.9 },
  },
]

const SKIP_PROBABILITY = 0.035
const SEED = 0x5eed1219

function mulberry32(seed: number): () => number {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export interface DemoVoter {
  id: string
  bloc: number
  votes: Partial<Record<string, VoteValue>>
}

function buildVoterPool(): DemoVoter[] {
  const random = mulberry32(SEED)
  const blocOrder: number[] = []
  BLOCS.forEach((bloc, index) => {
    for (let i = 0; i < bloc.size; i++) blocOrder.push(index)
  })
  // Extra voters keep the same three-way balance when the presenter adds more.
  for (let i = 0; i < DEMO_TOTAL_POOL - DEMO_INITIAL_VOTERS; i++) {
    blocOrder.push(i % BLOCS.length)
  }

  return blocOrder.map((blocIndex, voterIndex) => {
    const votes: Partial<Record<string, VoteValue>> = {}
    for (const statementId of DEMO_STATEMENT_IDS) {
      if (random() < SKIP_PROBABILITY) continue
      const approval = BLOCS[blocIndex].approval[statementId]
      votes[statementId] = random() < approval ? 1 : -1
    }
    return { id: `v${voterIndex + 1}`, bloc: blocIndex, votes }
  })
}

const VOTER_POOL: DemoVoter[] = buildVoterPool()

export function demoVoterPool(): DemoVoter[] {
  return VOTER_POOL
}

export type LocalizedOrText = LocalizedText | string

export interface DemoCommitmentUpdate {
  id: number
  status: CommitmentStatus
  note: LocalizedOrText | null
  createdAt: string
}

export interface DemoCommitment {
  id: number
  statementId: string | null
  title: LocalizedText
  ownerName: LocalizedText
  dueDate: string
  status: CommitmentStatus
  updateNote: LocalizedOrText | null
  updates: DemoCommitmentUpdate[]
}

export interface DemoState {
  activeCount: number
  viewerJoined: boolean
  viewerVotes: Record<string, number>
  commitments: DemoCommitment[]
  nextUpdateId: number
}

function localize(value: LocalizedOrText | null | undefined, language: Language): string | null {
  if (value === null || value === undefined) return null
  if (typeof value === 'string') return value
  return value[language] ?? value.id
}

export function createDemoState(): DemoState {
  const now = new Date()
  const ago = (minutes: number) => new Date(now.getTime() - minutes * 60_000).toISOString()

  const commitments: DemoCommitment[] = [
    {
      id: 1,
      statementId: 's1',
      title: {
        id: 'Mengumumkan jadwal belajar tambahan minimal H-3 lewat grup kelas dan papan pengumuman',
        en: 'Announce extra study sessions at least three days ahead via class groups and notice boards',
      },
      ownerName: { id: 'Wakasek Kurikulum', en: 'Vice Principal for Curriculum' },
      dueDate: addDaysIso(14),
      status: 'in_progress',
      updateNote: {
        id: 'Format pengumuman sudah disetujui; sosilisasi ke wali kelas dimulai pekan depan.',
        en: 'The announcement template is approved; rollout to homeroom teachers starts next week.',
      },
      updates: [
        {
          id: 1,
          status: 'planned',
          note: { id: 'Disepakati dalam rapat OSIS awal bulan.', en: 'Agreed in the student council meeting earlier this month.' },
          createdAt: ago(60 * 24 * 6),
        },
        {
          id: 2,
          status: 'in_progress',
          note: {
            id: 'Format pengumuman sudah disetujui; sosilisasi ke wali kelas dimulai pekan depan.',
            en: 'The announcement template is approved; rollout to homeroom teachers starts next week.',
          },
          createdAt: ago(60 * 20),
        },
      ],
    },
    {
      id: 2,
      statementId: 's3',
      title: {
        id: 'Membuka ruang belajar mandiri di perpustakaan setiap istirahat kedua',
        en: 'Open a quiet independent study room in the library during the second break',
      },
      ownerName: { id: 'Pengurus Perpustakaan', en: 'Library Prefects' },
      dueDate: addDaysIso(9),
      status: 'planned',
      updateNote: {
        id: 'Menunggu jadwal petugas perpustakaan dari pembina.',
        en: 'Waiting for the librarian supervisor to assign duty rosters.',
      },
      updates: [
        {
          id: 3,
          status: 'planned',
          note: {
            id: 'Menunggu jadwal petugas perpustakaan dari pembina.',
            en: 'Waiting for the librarian supervisor to assign duty rosters.',
          },
          createdAt: ago(60 * 30),
        },
      ],
    },
    {
      id: 3,
      statementId: 's4',
      title: {
        id: 'Membentuk forum evaluasi jam belajar bersama perwakilan siswa tiap akhir semester',
        en: 'Set up a study-hours review forum with student representatives each semester',
      },
      ownerName: { id: 'OSIS Bidang Pendidikan', en: 'Student Council Education Team' },
      dueDate: addDaysIso(-4),
      status: 'done',
      updateNote: {
        id: 'Forum pertama sudah dilaksanakan dan rekomendasinya diserahkan ke sekolah.',
        en: 'The first forum took place and its recommendations were handed to the school.',
      },
      updates: [
        {
          id: 4,
          status: 'planned',
          note: { id: 'Dibentuk setelah musyawarah kelas.', en: 'Formed after the class deliberations.' },
          createdAt: ago(60 * 24 * 12),
        },
        {
          id: 5,
          status: 'in_progress',
          note: { id: 'Undangan dan agenda forum sudah beredar.', en: 'Invitations and the forum agenda are out.' },
          createdAt: ago(60 * 24 * 5),
        },
        {
          id: 6,
          status: 'done',
          note: {
            id: 'Forum pertama sudah dilaksanakan dan rekomendasinya diserahkan ke sekolah.',
            en: 'The first forum took place and its recommendations were handed to the school.',
          },
          createdAt: ago(60 * 8),
        },
      ],
    },
  ]

  return {
    activeCount: DEMO_INITIAL_VOTERS,
    viewerJoined: false,
    viewerVotes: {},
    commitments,
    nextUpdateId: 7,
  }
}

export function addDemoVoters(state: DemoState, count: number): DemoState {
  const activeCount = Math.min(DEMO_TOTAL_POOL, state.activeCount + count)
  if (activeCount === state.activeCount) return state
  return { ...state, activeCount }
}

export function joinDemoViewer(state: DemoState): DemoState {
  if (state.viewerJoined) return state
  return { ...state, viewerJoined: true, viewerVotes: {} }
}

export function setDemoViewerVote(state: DemoState, statementId: string, value: VoteValue): DemoState {
  if (!state.viewerJoined) return state
  return { ...state, viewerVotes: { ...state.viewerVotes, [statementId]: value } }
}

export function buildDemoMatrix(state: DemoState, language: Language): MatrixPayload {
  const statementIndex = new Map(DEMO_STATEMENT_IDS.map((id, index) => [id, index]))
  const voters: string[] = []
  const votes: MatrixPayload['votes'] = []
  const pool = VOTER_POOL.slice(0, state.activeCount)

  pool.forEach((voter, voterIndex) => {
    voters.push(voter.id)
    for (const [statementId, value] of Object.entries(voter.votes)) {
      const s = statementIndex.get(statementId)
      if (s === undefined || value === undefined) continue
      votes.push({ v: voterIndex, s, value })
    }
  })

  if (state.viewerJoined) {
    const viewerIndex = voters.length
    voters.push(DEMO_VIEWER_ID)
    for (const [statementId, value] of Object.entries(state.viewerVotes)) {
      const s = statementIndex.get(statementId)
      if (s === undefined || ![1, -1, 0].includes(value)) continue
      votes.push({ v: viewerIndex, s, value })
    }
  }

  return {
    room: { code: 'DEMO', status: 'open' },
    statements: DEMO_STATEMENTS.map((statement) => ({
      id: Number(statement.id.replace(/\D/g, '')) || 0,
      text: statement.text[language] ?? statement.text.id,
      lang: language,
    })),
    voters,
    votes,
    viewerId: state.viewerJoined ? DEMO_VIEWER_ID : null,
  }
}

export function normalizeDemoCommitments(list: DemoCommitment[], language: Language): Commitment[] {
  return list.map((item) => ({
    id: item.id,
    statementId: null,
    title: localize(item.title, language) ?? '',
    ownerName: localize(item.ownerName, language) ?? '',
    dueDate: item.dueDate,
    status: item.status,
    updateNote: localize(item.updateNote, language),
    updatedAt: item.updates[item.updates.length - 1]?.createdAt ?? null,
    updates: item.updates.map((update) => ({
      id: update.id,
      status: update.status,
      note: localize(update.note, language),
      createdAt: update.createdAt,
    })),
  }))
}

export interface DemoCommitmentUpdateInput {
  status: CommitmentStatus
  note: string
}

export function updateDemoCommitment(
  state: DemoState,
  commitmentId: number,
  input: DemoCommitmentUpdateInput,
): DemoState {
  const target = state.commitments.find((item) => item.id === commitmentId)
  if (!target) return state
  const trimmed = input.note.trim()
  const statusChanged = target.status !== input.status
  const noteChanged = trimmed !== '' && trimmed !== target.updateNote
  if (!statusChanged && !noteChanged) return state

  const nextUpdate: DemoCommitmentUpdate = {
    id: state.nextUpdateId,
    status: input.status,
    note: trimmed !== '' ? trimmed : target.updateNote,
    createdAt: new Date().toISOString(),
  }

  return {
    ...state,
    nextUpdateId: state.nextUpdateId + 1,
    commitments: state.commitments.map((item) =>
      item.id === commitmentId
        ? {
            ...item,
            status: input.status,
            updateNote: nextUpdate.note,
            updates: [...item.updates, nextUpdate],
          }
        : item,
    ),
  }
}

/**
 * Deterministic statement ids used by the matrix are numeric ("1".."8") so the
 * same ConsensusEngine path works for online rooms and the offline simulation.
 */
export const DEMO_STATEMENT_NUMERIC_IDS = DEMO_STATEMENTS.map((statement) => statement.id.replace(/\D/g, ''))
