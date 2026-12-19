import { useCallback, useMemo, type KeyboardEvent } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { CommitmentsPanel } from '../components/domain/CommitmentsPanel'
import { ConsensusSummary } from '../components/domain/ConsensusSummary'
import { OpinionMap } from '../components/domain/OpinionMap'
import { PositionExplainer } from '../components/domain/PositionExplainer'
import { VotingPanel } from '../components/domain/VotingPanel'
import { RoomShell } from '../components/layout/RoomShell'
import { Icon, type IconName } from '../components/ui/Icon'
import { Spinner } from '../components/ui/Spinner'
import type { VoteValue } from '../engine'
import { usePolling } from '../hooks/usePolling'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { useI18n, type TranslationKey } from '../i18n'
import { ApiError } from '../services/http'
import { analyzeMatrix, castVote, getMatrix, getRoom, submitStatement } from '../services/roomApi'
import { getVoterToken } from '../services/voterSession'
import { isValidCode, normalizeCode } from '../utils/format'

type Tab = 'vote' | 'map' | 'promises'

const TABS: { key: Tab; label: TranslationKey; icon: IconName }[] = [
  { key: 'vote', label: 'room.tabVote', icon: 'list' },
  { key: 'map', label: 'room.tabMap', icon: 'map' },
  { key: 'promises', label: 'room.tabPromises', icon: 'flag' },
]

const TAB_ORDER: Tab[] = ['vote', 'map', 'promises']

function isNotFound(error: unknown): boolean {
  return error instanceof ApiError && (error.status === 404 || error.code === 'ROOM_NOT_FOUND')
}

export function RoomPage() {
  const { code: rawCode } = useParams()
  const code = normalizeCode(rawCode ?? '')
  const validCode = isValidCode(code)
  const { t } = useI18n()
  const [searchParams, setSearchParams] = useSearchParams()
  const voterToken = useMemo(() => getVoterToken(), [])

  const roomQuery = usePolling(() => getRoom(code, voterToken), {
    intervalMs: 5000,
    enabled: validCode,
    deps: [code],
  })
  const room = roomQuery.data
  const reloadRoom = roomQuery.reload
  const setRoom = roomQuery.setData

  const matrixQuery = usePolling(() => getMatrix(code, voterToken), {
    intervalMs: 5000,
    enabled: validCode && Boolean(room),
    deps: [code],
  })
  const matrix = matrixQuery.data
  const reloadMatrix = matrixQuery.reload
  const matrixError = matrixQuery.error

  useDocumentTitle(room?.room.title ?? t('room.codeLabel'))

  const result = useMemo(() => (matrix ? analyzeMatrix(matrix) : null), [matrix])
  const statementsForEngine = useMemo(
    () => (matrix ? matrix.statements.map((statement) => ({ id: String(statement.id), text: statement.text })) : []),
    [matrix],
  )

  const closed = room?.room.status === 'closed'
  const tabParam = searchParams.get('tab')
  const tab: Tab =
    tabParam === 'vote' || tabParam === 'map' || tabParam === 'promises' ? tabParam : closed ? 'map' : 'vote'

  const setTab = useCallback(
    (next: Tab) => {
      const params = new URLSearchParams(searchParams)
      if ((closed && next === 'map') || (!closed && next === 'vote')) params.delete('tab')
      else params.set('tab', next)
      setSearchParams(params, { replace: true })
    },
    [closed, searchParams, setSearchParams],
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
    document.getElementById(`room-tab-${nextTab}`)?.focus()
  }

  const handleVote = useCallback(
    async (statementId: string | number, value: VoteValue) => {
      const key = String(statementId)
      const previous = roomQuery.data?.myVotes[key]
      setRoom((current) => (current ? { ...current, myVotes: { ...current.myVotes, [key]: value } } : current))
      try {
        await castVote(code, { statement_id: Number(statementId), value }, voterToken)
        reloadRoom()
        reloadMatrix()
      } catch (error) {
        setRoom((current) => {
          if (!current) return current
          const nextVotes = { ...current.myVotes }
          if (previous === undefined) delete nextVotes[key]
          else nextVotes[key] = previous
          return { ...current, myVotes: nextVotes }
        })
        throw error
      }
    },
    [code, reloadMatrix, reloadRoom, roomQuery.data?.myVotes, setRoom, voterToken],
  )

  const handleSubmitStatement = useCallback(
    async (text: string) => {
      const response = await submitStatement(code, { text, lang: room?.room.language }, voterToken)
      reloadRoom()
      reloadMatrix()
      return { moderationEnabled: response.moderationEnabled }
    },
    [code, reloadMatrix, reloadRoom, room?.room.language, voterToken],
  )

  const shellActions = (
    <>
      <Link to={`/r/${code}/layar`} className="room-bar__link">
        <Icon name="projector" size={17} />
        <span>{t('room.screenLink')}</span>
      </Link>
      <Link to={`/r/${code}/moderator`} className="room-bar__link">
        <Icon name="lock" size={17} />
        <span>{t('room.moderatorLink')}</span>
      </Link>
    </>
  )

  if (!validCode) {
    return (
      <RoomShell code={rawCode?.toUpperCase() ?? '------'}>
        <div className="room-state card card-pad">
          <span className="room-state__icon" aria-hidden="true">
            <Icon name="alert" size={26} />
          </span>
          <h1>{t('room.notFoundTitle')}</h1>
          <p>{t('room.notFoundLead')}</p>
          <Link to="/" className="btn btn-primary">
            <Icon name="arrow-left" size={17} />
            {t('room.backHome')}
          </Link>
        </div>
      </RoomShell>
    )
  }

  if (roomQuery.loading && !room) {
    return (
      <RoomShell code={code}>
        <div className="room-state card card-pad" role="status">
          <Spinner size={28} label={t('room.loading')} />
          <p>{t('room.loading')}</p>
        </div>
      </RoomShell>
    )
  }

  if (!room) {
    const missing = isNotFound(roomQuery.error)
    return (
      <RoomShell code={code}>
        <div className="room-state card card-pad">
          <span className="room-state__icon" aria-hidden="true">
            <Icon name={missing ? 'alert' : 'refresh'} size={26} />
          </span>
          <h1>{missing ? t('room.notFoundTitle') : t('room.errorLoad')}</h1>
          <p>{missing ? t('room.notFoundLead') : t('common.networkError')}</p>
          <div className="room-state__actions">
            {!missing ? (
              <button type="button" className="btn btn-primary" onClick={reloadRoom}>
                <Icon name="refresh" size={17} />
                {t('common.retry')}
              </button>
            ) : null}
            <Link to="/" className="btn btn-secondary">
              <Icon name="arrow-left" size={17} />
              {t('room.backHome')}
            </Link>
          </div>
        </div>
      </RoomShell>
    )
  }

  const { room: info, statements, myVotes, myStatements, commitments, stats } = room
  const roomClosed = info.status === 'closed'
  const pendingPollWarning = roomQuery.error instanceof ApiError && roomQuery.error.code === 'NETWORK_ERROR'

  return (
    <RoomShell code={info.code} title={info.title} subtitle={roomClosed ? t('room.closed') : t('room.open')} actions={shellActions}>
      <div className="room-page">
        <section className="room-hero">
          <div className="room-hero__top">
            <div className="room-hero__badges">
              <span className={`badge ${roomClosed ? 'badge--neutral' : 'badge--success'}`}>
                {roomClosed ? t('room.closed') : t('room.open')}
              </span>
              {info.category ? <span className="badge badge--warm">{info.category}</span> : null}
              {info.academicYear ? <span className="badge badge--outline">{info.academicYear}</span> : null}
            </div>
            {!roomClosed ? (
              <span className="room-live" aria-live="off">
                <span className="room-live__dot" aria-hidden="true" />
                {t('room.liveNote')}
                {roomQuery.refreshing ? <Spinner size={12} /> : null}
              </span>
            ) : null}
          </div>

          <h1 className="room-hero__title">{info.title}</h1>
          <p className="room-hero__question">{info.question}</p>
          {info.description ? <p className="room-hero__desc">{info.description}</p> : null}

          {pendingPollWarning ? (
            <div className="alert alert--warning" role="status">
              <Icon name="alert" size={18} />
              <span>{t('common.networkError')}</span>
              <button type="button" className="btn btn-ghost btn-sm" onClick={reloadRoom}>
                {t('common.retry')}
              </button>
            </div>
          ) : null}

          {roomClosed ? (
            <div className="room-banner">
              <span className="room-banner__icon" aria-hidden="true">
                <Icon name="lock" size={19} />
              </span>
              <p>{t('room.closedBanner')}</p>
              <Link to={`/arsip/${info.code}`} className="btn btn-secondary btn-sm">
                <Icon name="book" size={15} />
                {t('room.archivedAs')}
              </Link>
            </div>
          ) : null}

          <dl className="room-hero__stats">
            <div className="stat-tile">
              <dt>{t('room.statParticipants')}</dt>
              <dd>{stats.participants}</dd>
            </div>
            <div className="stat-tile">
              <dt>{t('room.statVotes')}</dt>
              <dd>{stats.votesCast}</dd>
            </div>
            <div className="stat-tile">
              <dt>{t('room.statStatements')}</dt>
              <dd>{stats.approvedStatements}</dd>
            </div>
          </dl>
        </section>

        <div className="room-tabs" role="tablist" aria-label={info.title} onKeyDown={handleTabKeyDown}>
          {TABS.map((item) => {
            const active = tab === item.key
            return (
              <button
                key={item.key}
                id={`room-tab-${item.key}`}
                type="button"
                role="tab"
                aria-selected={active}
                aria-controls="room-tabpanel"
                tabIndex={active ? 0 : -1}
                className={`room-tab${active ? ' is-active' : ''}`}
                onClick={() => setTab(item.key)}
              >
                <Icon name={item.icon} size={18} />
                <span>{t(item.label)}</span>
                {item.key === 'promises' && commitments.length > 0 ? (
                  <span className="room-tab__count">{commitments.length}</span>
                ) : null}
              </button>
            )
          })}
        </div>

        <div
          id="room-tabpanel"
          role="tabpanel"
          aria-labelledby={`room-tab-${tab}`}
          className="room-panel"
        >
          {tab === 'vote' ? (
            roomClosed ? (
              <div className="room-closed-vote">
                <div className="alert alert--info" role="status">
                  <Icon name="info" size={18} />
                  {t('room.closedVoteNotice')}
                </div>
                {statements.length > 0 ? (
                  <section className="card card-pad closed-statements">
                    <h2>{t('room.closedStatementsTitle')}</h2>
                    <ol className="closed-statements__list">
                      {statements.map((statement) => {
                        const value = myVotes[String(statement.id)]
                        const answerClass =
                          value === 1 ? 'agree' : value === -1 ? 'disagree' : value === 0 ? 'skip' : 'none'
                        const answerLabel =
                          value === 1
                            ? t('vote.agree')
                            : value === -1
                              ? t('vote.disagree')
                              : value === 0
                                ? t('vote.skip')
                                : t('room.answerNone')
                        return (
                          <li key={statement.id} className="closed-statement">
                            <p>{statement.text}</p>
                            <span className={`answer-chip answer-chip--${answerClass}`}>{answerLabel}</span>
                          </li>
                        )
                      })}
                    </ol>
                    <div className="closed-statements__actions">
                      <button type="button" className="btn btn-primary" onClick={() => setTab('map')}>
                        <Icon name="map" size={17} />
                        {t('room.tabMap')}
                      </button>
                      <Link to={`/arsip/${info.code}`} className="btn btn-secondary">
                        <Icon name="book" size={16} />
                        {t('room.archivedAs')}
                      </Link>
                    </div>
                  </section>
                ) : null}
              </div>
            ) : (
              <div className="room-vote-wrap">
                <VotingPanel
                  statements={statements.map((statement) => ({
                    id: statement.id,
                    text: statement.text,
                    isSeed: statement.isSeed,
                  }))}
                  myVotes={myVotes}
                  onVote={handleVote}
                  onSubmitStatement={handleSubmitStatement}
                  myStatements={myStatements}
                  moderationEnabled={info.moderationEnabled}
                  onSeeMap={() => setTab('map')}
                />
              </div>
            )
          ) : null}

          {tab === 'map' ? (
            !result ? (
              matrixError && !matrix ? (
                <div className="card card-pad room-panel-state">
                  <span className="room-state__icon" aria-hidden="true">
                    <Icon name="alert" size={24} />
                  </span>
                  <h2>{t('room.mapLoading')}</h2>
                  <p>{t('common.networkError')}</p>
                  <button type="button" className="btn btn-primary" onClick={reloadMatrix}>
                    <Icon name="refresh" size={16} />
                    {t('common.retry')}
                  </button>
                </div>
              ) : (
                <div className="card card-pad room-panel-state" role="status">
                  <Spinner size={26} label={t('room.mapLoading')} />
                  <p>{t('room.mapLoading')}</p>
                </div>
              )
            ) : result.status !== 'ok' ? (
              <ConsensusSummary result={result} statements={statementsForEngine} />
            ) : (
              <div className="room-map-grid">
                <div className="room-map-main">
                  <section className="card card-pad map-card">
                    <div className="map-card__head">
                      <div>
                        <p className="eyebrow">{t('room.tabMap')}</p>
                        <h2>{t('map.title')}</h2>
                      </div>
                      <span className="room-live">
                        <span className="room-live__dot" aria-hidden="true" />
                        {t('room.liveNote')}
                      </span>
                    </div>
                    <p className="map-card__lead">{t('map.desc')}</p>
                    <OpinionMap result={result} statements={statementsForEngine} />
                  </section>
                  <PositionExplainer result={result} statements={statementsForEngine} myVotes={myVotes} />
                </div>
                <aside className="room-map-side">
                  <ConsensusSummary result={result} statements={statementsForEngine} />
                </aside>
              </div>
            )
          ) : null}

          {tab === 'promises' ? (
            <div className="room-promises">
              <div className="room-section-head">
                <div>
                  <p className="eyebrow">{t('room.tabPromises')}</p>
                  <h2>{t('room.tabPromises')}</h2>
                </div>
                <p>{t('room.promisesLead')}</p>
              </div>
              <CommitmentsPanel
                commitments={commitments}
                emptyLeadKey={roomClosed ? 'commitment.emptyLeadClosed' : undefined}
              />
            </div>
          ) : null}
        </div>
      </div>
    </RoomShell>
  )
}
