import { useCallback, useEffect, useMemo, useState, type KeyboardEvent } from 'react'
import { CommitmentsPanel, type CommitmentUpdatePayload } from '../components/domain/CommitmentsPanel'
import { ConsensusSummary } from '../components/domain/ConsensusSummary'
import { OpinionMap } from '../components/domain/OpinionMap'
import { PositionExplainer } from '../components/domain/PositionExplainer'
import { ScreenBoard } from '../components/domain/ScreenBoard'
import { VotingPanel } from '../components/domain/VotingPanel'
import { Icon, type IconName } from '../components/ui/Icon'
import {
  DEMO_STATEMENTS,
  DEMO_TOTAL_POOL,
  addDemoVoters,
  buildDemoMatrix,
  createDemoState,
  joinDemoViewer,
  normalizeDemoCommitments,
  setDemoViewerVote,
  updateDemoCommitment,
} from '../data/simulation'
import type { VoteValue } from '../engine'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { useI18n, type TranslationKey } from '../i18n'
import { analyzeMatrix } from '../services/roomApi'
import { absoluteUrl } from '../utils/format'

type DemoTab = 'map' | 'promises'

const TAB_ORDER: DemoTab[] = ['map', 'promises']
const AUTOPLAY_INTERVAL_MS = 900
const AUTOPLAY_BATCH = 10

const TABS: { key: DemoTab; label: TranslationKey; icon: IconName }[] = [
  { key: 'map', label: 'demo.tabMap', icon: 'map' },
  { key: 'promises', label: 'demo.tabPromises', icon: 'flag' },
]

export function DemoPage() {
  const { t, language } = useI18n()
  useDocumentTitle(t('demo.title'))

  const [state, setState] = useState(createDemoState)
  const [tab, setTab] = useState<DemoTab>('map')
  const [autoplay, setAutoplay] = useState(false)
  const [previewOpen, setPreviewOpen] = useState(false)
  const [viewerNumber, setViewerNumber] = useState<number | null>(null)

  const matrix = useMemo(() => buildDemoMatrix(state, language), [language, state])
  const result = useMemo(() => analyzeMatrix(matrix), [matrix])
  const engineStatements = useMemo(
    () => matrix.statements.map((statement) => ({ id: String(statement.id), text: statement.text })),
    [matrix],
  )
  const commitments = useMemo(
    () => normalizeDemoCommitments(state.commitments, language),
    [language, state.commitments],
  )

  const votingStatements = useMemo(
    () =>
      DEMO_STATEMENTS.map((statement, index) => ({
        id: index + 1,
        text: statement.text[language] ?? statement.text.id,
        isSeed: statement.isSeed,
      })),
    [language],
  )

  const myVotes = useMemo(() => {
    const votes: Record<string, number> = {}
    DEMO_STATEMENTS.forEach((statement, index) => {
      const value = state.viewerVotes[statement.id]
      if (value !== undefined) votes[String(index + 1)] = value
    })
    return votes
  }, [state.viewerVotes])

  const participantCount = state.activeCount + (state.viewerJoined ? 1 : 0)
  const voteCount = matrix.votes.length
  const atPoolMax = state.activeCount >= DEMO_TOTAL_POOL
  const poolPercent = Math.min(100, Math.round((state.activeCount / DEMO_TOTAL_POOL) * 100))
  const joinedNumber = viewerNumber ?? state.activeCount + 1

  useEffect(() => {
    if (!autoplay) return
    const timer = window.setInterval(() => {
      setState((previous) => addDemoVoters(previous, AUTOPLAY_BATCH))
    }, AUTOPLAY_INTERVAL_MS)
    return () => window.clearInterval(timer)
  }, [autoplay])

  useEffect(() => {
    if (autoplay && state.activeCount >= DEMO_TOTAL_POOL) setAutoplay(false)
  }, [autoplay, state.activeCount])

  useEffect(() => {
    if (state.viewerJoined) document.getElementById('demo-voting')?.focus({ preventScroll: true })
  }, [state.viewerJoined])

  useEffect(() => {
    if (!previewOpen) return
    const handleKey = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        setPreviewOpen(false)
      }
    }
    window.addEventListener('keydown', handleKey)
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', handleKey)
      document.body.style.overflow = previousOverflow
    }
  }, [previewOpen])

  const handleAddVoters = () => {
    setState((previous) => addDemoVoters(previous, AUTOPLAY_BATCH))
  }

  const handleReset = () => {
    setAutoplay(false)
    setViewerNumber(null)
    setTab('map')
    setState(createDemoState())
  }

  const handleJoin = () => {
    setViewerNumber(state.activeCount + 1)
    setState((previous) => joinDemoViewer(previous))
  }

  const handleVote = useCallback((statementId: string | number, value: VoteValue) => {
    const demoStatement = DEMO_STATEMENTS[Number(statementId) - 1]
    if (!demoStatement) return
    setState((previous) => setDemoViewerVote(previous, demoStatement.id, value))
  }, [])

  const handleUpdateCommitment = useCallback(
    async (commitmentId: number, payload: CommitmentUpdatePayload) => {
      setState((previous) => updateDemoCommitment(previous, commitmentId, payload))
    },
    [],
  )

  const handleTabKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const currentIndex = TAB_ORDER.indexOf(tab)
    let nextIndex: number | null = null
    if (event.key === 'ArrowRight') nextIndex = (currentIndex + 1) % TAB_ORDER.length
    else if (event.key === 'ArrowLeft') nextIndex = (currentIndex - 1 + TAB_ORDER.length) % TAB_ORDER.length
    else if (event.key === 'Home') nextIndex = 0
    else if (event.key === 'End') nextIndex = TAB_ORDER.length - 1
    if (nextIndex === null) return
    event.preventDefault()
    const nextTab = TAB_ORDER[nextIndex]
    setTab(nextTab)
    document.getElementById(`demo-tab-${nextTab}`)?.focus()
  }

  const closePreview = () => setPreviewOpen(false)

  return (
    <div className="page demo-page">
      <header className="page-hero page-hero--compact demo-hero">
        <div className="container">
          <span className="badge badge--pine demo-hero__badge">
            <Icon name="sparkles" size={14} />
            {t('demo.offlineBadge')}
          </span>
          <p className="eyebrow">{t('demo.eyebrow')}</p>
          <h1>{t('demo.title')}</h1>
          <p className="page-lead">{t('demo.lead')}</p>
        </div>
      </header>

      <section className="section section--tight demo-section">
        <div className="container">
          <section className="demo-console card" aria-labelledby="demo-console-title">
            <div className="demo-console__head">
              <div>
                <p className="eyebrow">{t('screen.modeLabel')}</p>
                <h2 id="demo-console-title">{t('demo.roomTitle')}</h2>
              </div>
              <div className="demo-console__actions">
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={handleAddVoters}
                  disabled={atPoolMax}
                >
                  <Icon name="users" size={16} />
                  {t('demo.addTen')}
                </button>
                <button
                  type="button"
                  className={`btn btn-secondary btn-sm${autoplay ? ' is-active' : ''}`}
                  onClick={() => setAutoplay((playing) => !playing)}
                  disabled={atPoolMax}
                  aria-pressed={autoplay}
                >
                  <Icon name={autoplay ? 'pause' : 'play'} size={15} />
                  {autoplay ? t('demo.pause') : t('demo.play')}
                </button>
                <button type="button" className="btn btn-ghost btn-sm" onClick={handleReset}>
                  <Icon name="refresh" size={15} />
                  {t('demo.reset')}
                </button>
                <button
                  type="button"
                  className="btn btn-accent btn-sm"
                  onClick={() => setPreviewOpen(true)}
                >
                  <Icon name="projector" size={16} />
                  {t('demo.previewScreen')}
                </button>
              </div>
            </div>

            <div className="demo-console__body">
              <dl className="demo-stats">
                <div className="demo-stat">
                  <dt>{t('demo.voters')}</dt>
                  <dd>{participantCount}</dd>
                </div>
                <div className="demo-stat">
                  <dt>{t('demo.votes')}</dt>
                  <dd>{voteCount}</dd>
                </div>
                <div className="demo-stat demo-stat--warm">
                  <dt>{t('demo.groups')}</dt>
                  <dd>{result.status === 'ok' ? result.k : '—'}</dd>
                </div>
              </dl>

              <div className="demo-pool">
                <div className="demo-pool__top">
                  <span>{t('demo.datasetNote')}</span>
                  <strong>
                    {state.activeCount} / {DEMO_TOTAL_POOL}
                  </strong>
                </div>
                <div
                  className="demo-pool__track"
                  role="progressbar"
                  aria-valuemin={0}
                  aria-valuemax={DEMO_TOTAL_POOL}
                  aria-valuenow={state.activeCount}
                  aria-label={t('demo.voters')}
                >
                  <span style={{ width: `${poolPercent}%` }} />
                </div>
              </div>
            </div>
          </section>

          {!state.viewerJoined ? (
            <section className="demo-join card card-pad" aria-labelledby="demo-join-title">
              <span className="demo-join__icon" aria-hidden="true">
                <Icon name="users" size={24} />
              </span>
              <div className="demo-join__copy">
                <p className="eyebrow">{t('room.tabVote')}</p>
                <h2 id="demo-join-title">{t('demo.joinAs', { n: state.activeCount + 1 })}</h2>
                <p>{t('demo.joinNote')}</p>
              </div>
              <button type="button" className="btn btn-accent btn-lg" onClick={handleJoin}>
                <Icon name="flag" size={17} />
                {t('demo.joinAs', { n: state.activeCount + 1 })}
              </button>
            </section>
          ) : (
            <section
              id="demo-voting"
              className="demo-voting"
              aria-labelledby="demo-voting-title"
              tabIndex={-1}
            >
              <div className="demo-voting__head">
                <div>
                  <p className="eyebrow">{t('demo.viewerBadge', { n: joinedNumber })}</p>
                  <h2 id="demo-voting-title">{t('demo.votingTitle')}</h2>
                  <p>{t('demo.votingLead')}</p>
                </div>
                <p className="demo-viewer-banner" role="status">
                  <Icon name="pin" size={16} />
                  {t('demo.joinedNote', { n: joinedNumber })}
                </p>
              </div>
              <VotingPanel
                statements={votingStatements}
                myVotes={myVotes}
                onVote={handleVote}
                allowSubmission={false}
                demoMode
                keyboardEnabled={!previewOpen}
                onSeeMap={() => setTab('map')}
              />
            </section>
          )}

          <div className="demo-tabs" role="tablist" aria-label={t('demo.title')} onKeyDown={handleTabKeyDown}>
            {TABS.map((item) => {
              const active = tab === item.key
              return (
                <button
                  key={item.key}
                  id={`demo-tab-${item.key}`}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  aria-controls="demo-tabpanel"
                  tabIndex={active ? 0 : -1}
                  className={`room-tab${active ? ' is-active' : ''}`}
                  onClick={() => setTab(item.key)}
                >
                  <Icon name={item.icon} size={18} />
                  <span>{t(item.label)}</span>
                  {item.key === 'promises' ? (
                    <span className="room-tab__count">{commitments.length}</span>
                  ) : null}
                </button>
              )
            })}
          </div>

          <div
            id="demo-tabpanel"
            role="tabpanel"
            aria-labelledby={`demo-tab-${tab}`}
            className="demo-tabpanel"
          >
            {tab === 'map' ? (
              result.status === 'ok' ? (
                <div className="room-map-grid">
                  <div className="room-map-main">
                    <section className="card card-pad map-card">
                      <div className="map-card__head">
                        <div>
                          <p className="eyebrow">{t('demo.tabMap')}</p>
                          <h2>{t('map.title')}</h2>
                        </div>
                        <span className="badge badge--outline">
                          {t('consensus.summaryMeta', {
                            participants: result.participantCount,
                            clusters: result.k,
                            coverage: Math.round(result.coverage * 100),
                          })}
                        </span>
                      </div>
                      <p className="map-card__lead">{t('map.desc')}</p>
                      <OpinionMap result={result} statements={engineStatements} />
                    </section>
                    {state.viewerJoined ? (
                      <PositionExplainer result={result} statements={engineStatements} myVotes={myVotes} />
                    ) : null}
                  </div>
                  <aside className="room-map-side">
                    <ConsensusSummary result={result} statements={engineStatements} />
                  </aside>
                </div>
              ) : (
                <ConsensusSummary result={result} statements={engineStatements} />
              )
            ) : null}

            {tab === 'promises' ? (
              <div className="demo-promises">
                <div className="room-section-head">
                  <div>
                    <p className="eyebrow">{t('demo.tabPromises')}</p>
                    <h2>{t('demo.tabPromises')}</h2>
                  </div>
                  <p>{t('demo.commitmentsLead')}</p>
                </div>
                <CommitmentsPanel
                  commitments={commitments}
                  editable
                  onUpdate={handleUpdateCommitment}
                />
              </div>
            ) : null}
          </div>
        </div>
      </section>

      {previewOpen ? (
        <div
          className="demo-preview-overlay"
          role="dialog"
          aria-modal="true"
          aria-label={t('demo.previewScreen')}
        >
          <div className="demo-preview-bar">
            <span>
              <Icon name="projector" size={16} />
              {t('demo.previewNote')}
            </span>
            <kbd>Esc</kbd>
          </div>
          <div className="demo-preview-stage">
            <ScreenBoard
              room={{
                code: 'DEMO',
                title: t('demo.roomTitle'),
                question: t('demo.roomQuestion'),
                status: 'open',
              }}
              stats={{
                participants: participantCount,
                votesCast: voteCount,
                approvedStatements: DEMO_STATEMENTS.length,
              }}
              result={result}
              statements={engineStatements}
              joinUrl={absoluteUrl('/demo')}
              mode="demo"
              onExit={closePreview}
              exitLabel={t('demo.closePreview')}
            />
          </div>
        </div>
      ) : null}
    </div>
  )
}
