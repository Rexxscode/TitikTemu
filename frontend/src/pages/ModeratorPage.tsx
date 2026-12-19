import { useCallback, useEffect, useMemo, useState, type FormEvent, type KeyboardEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import { CommitmentsPanel, type CommitmentUpdatePayload } from '../components/domain/CommitmentsPanel'
import { ConsensusSummary } from '../components/domain/ConsensusSummary'
import { OpinionMap } from '../components/domain/OpinionMap'
import { RoomShell } from '../components/layout/RoomShell'
import { Icon, type IconName } from '../components/ui/Icon'
import { Spinner } from '../components/ui/Spinner'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { usePolling } from '../hooks/usePolling'
import { useI18n, type TranslationKey } from '../i18n'
import { ApiError } from '../services/http'
import {
  analyzeMatrix,
  closeRoom,
  createCommitment,
  getMatrix,
  getModeration,
  moderateStatement,
  updateCommitment,
  updateSettings,
} from '../services/roomApi'
import type {
  ArchiveDetail,
  CommitmentInput,
  ModerationOverview,
  ModerationStatement,
  RejectionReason,
} from '../services/types'
import { clearModeratorToken, getModeratorToken, saveModeratorToken } from '../services/voterSession'
import { addDaysIso, formatDate, isValidCode, normalizeCode } from '../utils/format'

type ModTab = 'queue' | 'statements' | 'insights' | 'promises' | 'close'

const MOD_TABS: { key: ModTab; label: TranslationKey; icon: IconName }[] = [
  { key: 'queue', label: 'mod.tabQueue', icon: 'shield' },
  { key: 'statements', label: 'mod.tabStatements', icon: 'list' },
  { key: 'insights', label: 'mod.tabInsights', icon: 'map' },
  { key: 'promises', label: 'mod.tabPromises', icon: 'flag' },
  { key: 'close', label: 'mod.tabClose', icon: 'lock' },
]

const TAB_ORDER: ModTab[] = ['queue', 'statements', 'insights', 'promises', 'close']
const REJECTIONS: RejectionReason[] = ['duplicate', 'rude', 'off_topic', 'other']
const TOKEN_PATTERN = /^[A-Za-z0-9_-]{16,128}$/

interface PromiseFormState {
  statementId: string
  title: string
  ownerName: string
  dueDate: string
  note: string
}

function emptyPromiseForm(): PromiseFormState {
  return { statementId: '', title: '', ownerName: '', dueDate: addDaysIso(14), note: '' }
}

function readTokenFromHash(): string | null {
  const raw = window.location.hash.replace(/^#/, '')
  if (!raw) return null
  if (TOKEN_PATTERN.test(raw)) return raw
  const token = new URLSearchParams(raw).get('token')
  return token && TOKEN_PATTERN.test(token) ? token : null
}

function apiMessage(error: unknown, fallback: string, networkText: string): string {
  if (error instanceof ApiError) {
    return error.code === 'NETWORK_ERROR' ? networkText : error.message || fallback
  }
  return fallback
}

export function ModeratorPage() {
  const { code: rawCode } = useParams()
  const code = normalizeCode(rawCode ?? '')
  const validCode = isValidCode(code)
  const { t, language } = useI18n()

  const [token, setToken] = useState<string | null>(() => {
    if (!validCode) return null
    const fromHash = readTokenFromHash()
    if (fromHash) {
      saveModeratorToken(code, fromHash)
      return fromHash
    }
    return getModeratorToken(code)
  })
  const [gateInput, setGateInput] = useState('')
  const [gateError, setGateError] = useState<string | null>(null)

  useEffect(() => {
    if (window.location.hash) {
      window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}`)
    }
  }, [])

  const enabled = validCode && Boolean(token)
  const overviewQuery = usePolling(() => getModeration(code, token ?? ''), {
    intervalMs: 5000,
    enabled,
    deps: [code, token],
  })
  const data = overviewQuery.data
  const error = overviewQuery.error
  const setData = overviewQuery.setData
  const reload = overviewQuery.reload

  useDocumentTitle(data ? `${t('mod.title')} · ${data.room.title}` : t('mod.title'))

  useEffect(() => {
    if (data && token) saveModeratorToken(code, token)
  }, [code, data, token])

  useEffect(() => {
    if (token && error instanceof ApiError && (error.status === 401 || error.status === 403)) {
      clearModeratorToken(code)
      setToken(null)
      setData(null)
      setGateError(t('mod.invalidToken'))
    }
  }, [code, error, setData, t, token])

  const [tab, setTab] = useState<ModTab>('queue')
  const [notice, setNotice] = useState<{ tone: 'success' | 'danger'; text: string } | null>(null)
  const showNotice = useCallback((tone: 'success' | 'danger', text: string) => {
    setNotice({ tone, text })
  }, [])

  useEffect(() => {
    if (!notice) return
    const timer = window.setTimeout(() => setNotice(null), 5000)
    return () => window.clearTimeout(timer)
  }, [notice])

  const [busyStatement, setBusyStatement] = useState<string | null>(null)
  const [togglingModeration, setTogglingModeration] = useState(false)
  const [confirmClose, setConfirmClose] = useState(false)
  const [closing, setClosing] = useState(false)
  const [closedDetail, setClosedDetail] = useState<ArchiveDetail | null>(null)

  const [promiseForm, setPromiseForm] = useState<PromiseFormState>(emptyPromiseForm)
  const [promiseErrors, setPromiseErrors] = useState<{ title?: boolean; ownerName?: boolean; dueDate?: boolean }>({})
  const [promiseFormError, setPromiseFormError] = useState<string | null>(null)
  const [promiseSubmitting, setPromiseSubmitting] = useState(false)

  const insightsEnabled = enabled && Boolean(data) && tab === 'insights'
  const matrixQuery = usePolling(() => getMatrix(code), {
    intervalMs: 5000,
    enabled: insightsEnabled,
    deps: [code, tab],
  })
  const matrix = matrixQuery.data
  const result = useMemo(() => (tab === 'insights' && matrix ? analyzeMatrix(matrix) : null), [matrix, tab])
  const engineStatements = useMemo(
    () => (matrix ? matrix.statements.map((statement) => ({ id: String(statement.id), text: statement.text })) : []),
    [matrix],
  )

  const handleLogout = () => {
    clearModeratorToken(code)
    setToken(null)
    setData(null)
    setGateInput('')
    setGateError(null)
    setTab('queue')
    setNotice(null)
  }

  const handleGateSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const trimmed = gateInput.trim()
    if (!trimmed) {
      setGateError(t('mod.tokenRequired'))
      return
    }
    if (!TOKEN_PATTERN.test(trimmed)) {
      setGateError(t('mod.invalidToken'))
      return
    }
    setGateError(null)
    setToken(trimmed)
  }

  const applyStatementUpdate = useCallback(
    (updated: ModerationStatement) => {
      setData((current) => {
        if (!current) return current
        const statements = current.statements.map((statement) =>
          statement.id === updated.id ? updated : statement,
        )
        const pending = statements.filter((statement) => statement.status === 'pending')
        return {
          ...current,
          statements,
          pending,
          stats: {
            ...current.stats,
            approvedStatements: statements.filter((statement) => statement.status === 'approved').length,
            pendingStatements: pending.length,
            rejectedStatements: statements.filter((statement) => statement.status === 'rejected').length,
          },
        }
      })
    },
    [setData],
  )

  const handleModerate = async (statementId: number, status: 'approved' | 'rejected', reason?: RejectionReason) => {
    if (!token || busyStatement !== null) return
    const key = status === 'approved' ? `${statementId}:approve` : `${statementId}:reject:${reason ?? 'other'}`
    setBusyStatement(key)
    try {
      const updated = await moderateStatement(
        code,
        statementId,
        status === 'approved' ? { status } : { status, rejection_reason: reason ?? 'other' },
        token,
      )
      applyStatementUpdate(updated)
      showNotice('success', status === 'approved' ? t('mod.approvedSuccess') : t('mod.rejectedSuccess'))
    } catch (caught) {
      showNotice('danger', apiMessage(caught, t('mod.actionError'), t('common.networkError')))
    } finally {
      setBusyStatement(null)
    }
  }

  const handleToggleModeration = async (nextEnabled: boolean) => {
    if (!token || togglingModeration) return
    setTogglingModeration(true)
    try {
      const overview: ModerationOverview = await updateSettings(code, nextEnabled, token)
      setData(overview)
      showNotice('success', t('mod.moderationSaved'))
    } catch (caught) {
      showNotice('danger', apiMessage(caught, t('mod.actionError'), t('common.networkError')))
    } finally {
      setTogglingModeration(false)
    }
  }

  const handlePickBridge = (statementId: string, text: string) => {
    setPromiseForm((previous) => ({ ...previous, statementId, title: text.slice(0, 200) }))
    setPromiseErrors({})
    setPromiseFormError(null)
    setTab('promises')
    window.scrollTo({ top: 0, behavior: 'auto' })
  }

  const handleCreatePromise = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!token || promiseSubmitting) return
    const nextErrors = {
      title: !promiseForm.title.trim(),
      ownerName: !promiseForm.ownerName.trim(),
      dueDate: !promiseForm.dueDate,
    }
    setPromiseErrors(nextErrors)
    if (nextErrors.title || nextErrors.ownerName || nextErrors.dueDate) {
      setPromiseFormError(t('mod.promiseFormError'))
      return
    }
    setPromiseSubmitting(true)
    setPromiseFormError(null)
    try {
      const payload: CommitmentInput = {
        statement_id: promiseForm.statementId ? Number(promiseForm.statementId) : null,
        title: promiseForm.title.trim(),
        owner_name: promiseForm.ownerName.trim(),
        due_date: promiseForm.dueDate,
        update_note: promiseForm.note.trim() || null,
      }
      const response = await createCommitment(code, payload, token)
      setData((current) =>
        current ? { ...current, commitments: [...current.commitments, response.commitment] } : current,
      )
      setPromiseForm(emptyPromiseForm())
      setPromiseErrors({})
      showNotice('success', t('mod.promiseCreated'))
      reload()
    } catch (caught) {
      if (caught instanceof ApiError) {
        setPromiseErrors({
          title: Boolean(caught.errors.title?.length),
          ownerName: Boolean(caught.errors.owner_name?.length),
          dueDate: Boolean(caught.errors.due_date?.length),
        })
      }
      setPromiseFormError(apiMessage(caught, t('mod.promiseFormError'), t('common.networkError')))
    } finally {
      setPromiseSubmitting(false)
    }
  }

  const handleUpdatePromise = async (commitmentId: number, payload: CommitmentUpdatePayload) => {
    if (!token) {
      throw new ApiError(t('mod.actionError'), 401, 'MODERATOR_UNAUTHORIZED')
    }
    const body: CommitmentInput = { status: payload.status }
    if (payload.note.trim()) body.update_note = payload.note.trim()
    const response = await updateCommitment(code, commitmentId, body, token)
    setData((current) =>
      current
        ? {
            ...current,
            commitments: current.commitments.map((commitment) =>
              commitment.id === commitmentId ? response.commitment : commitment,
            ),
          }
        : current,
    )
  }

  const handleCloseRoom = async () => {
    if (!token || closing) return
    setClosing(true)
    try {
      const detail = await closeRoom(code, token)
      setClosedDetail(detail)
      setConfirmClose(false)
      reload()
      showNotice('success', t('mod.closeSuccessTitle'))
    } catch (caught) {
      showNotice('danger', apiMessage(caught, t('mod.actionError'), t('common.networkError')))
    } finally {
      setClosing(false)
    }
  }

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
    document.getElementById(`mod-tab-${nextTab}`)?.focus()
  }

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

  if (!token) {
    return (
      <RoomShell code={code}>
        <div className="mod-gate">
          <form className="card card-pad mod-gate__card" onSubmit={handleGateSubmit} noValidate>
            <span className="mod-gate__icon" aria-hidden="true">
              <Icon name="lock" size={26} />
            </span>
            <p className="eyebrow">{t('mod.title')}</p>
            <h1>{t('mod.gateTitle')}</h1>
            <p className="mod-gate__lead">{t('mod.gateLead')}</p>
            <div className="field">
              <label htmlFor="mod-token-input">{t('mod.tokenLabel')}</label>
              <input
                id="mod-token-input"
                className={`input${gateError ? ' has-error' : ''}`}
                value={gateInput}
                onChange={(event) => {
                  setGateInput(event.target.value)
                  setGateError(null)
                }}
                placeholder={t('mod.tokenPlaceholder')}
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                aria-invalid={Boolean(gateError)}
                aria-describedby={gateError ? 'mod-token-error' : undefined}
              />
              {gateError ? (
                <p id="mod-token-error" className="field-error" role="alert">
                  {gateError}
                </p>
              ) : null}
            </div>
            <button type="submit" className="btn btn-primary btn-lg">
              <Icon name="shield" size={18} />
              {t('mod.enter')}
            </button>
            <div className="mod-gate__links">
              <Link to={`/r/${code}`}>
                <Icon name="arrow-left" size={15} />
                {t('mod.viewParticipant')}
              </Link>
            </div>
          </form>
        </div>
      </RoomShell>
    )
  }

  if (!data) {
    const unauthorized = error instanceof ApiError && (error.status === 401 || error.status === 403)
    const missing = error instanceof ApiError && error.status === 404
    if (unauthorized || overviewQuery.loading || !error || missing) {
      return (
        <RoomShell code={code}>
          <div className="room-state card card-pad" role="status">
            <Spinner size={28} label={t('mod.loading')} />
            <p>{missing ? t('room.notFoundTitle') : unauthorized ? t('mod.invalidToken') : t('mod.loading')}</p>
            {missing ? (
              <Link to="/" className="btn btn-primary">
                <Icon name="arrow-left" size={17} />
                {t('room.backHome')}
              </Link>
            ) : null}
          </div>
        </RoomShell>
      )
    }
    return (
      <RoomShell code={code}>
        <div className="room-state card card-pad">
          <span className="room-state__icon" aria-hidden="true">
            <Icon name="alert" size={26} />
          </span>
          <h1>{t('mod.loading')}</h1>
          <p>{t('common.networkError')}</p>
          <div className="room-state__actions">
            <button type="button" className="btn btn-primary" onClick={reload}>
              <Icon name="refresh" size={17} />
              {t('common.retry')}
            </button>
            <button type="button" className="btn btn-secondary" onClick={handleLogout}>
              <Icon name="logout" size={16} />
              {t('mod.logout')}
            </button>
          </div>
        </div>
      </RoomShell>
    )
  }

  const isClosed = data.room.status === 'closed' || closedDetail !== null
  const pendingCount = data.pending.length
  const tabCounts: Partial<Record<ModTab, number>> = {
    queue: pendingCount,
    statements: data.statements.length,
    promises: data.commitments.length,
  }

  const closedCard = (
    <div className="card card-pad mod-closed-card">
      <span className="mod-closed-card__icon" aria-hidden="true">
        <Icon name="lock" size={24} />
      </span>
      <h2>{closedDetail ? t('mod.closeSuccessTitle') : t('mod.alreadyClosedTitle')}</h2>
      <p>{closedDetail ? t('mod.closeSuccessLead') : t('mod.alreadyClosedLead')}</p>
      <div className="mod-closed-card__actions">
        <Link to={`/arsip/${code}`} className="btn btn-primary">
          <Icon name="book" size={17} />
          {t('mod.openArchive')}
        </Link>
        <button type="button" className="btn btn-secondary" onClick={() => setTab('promises')}>
          <Icon name="flag" size={16} />
          {t('mod.tabPromises')}
        </button>
        <Link to={`/r/${code}`} className="btn btn-ghost">
          {t('mod.viewParticipant')}
          <Icon name="arrow-right" size={16} />
        </Link>
      </div>
    </div>
  )

  const closePanel = isClosed ? (
    closedCard
  ) : (
    <div className="mod-close">
      <section className="card card-pad mod-close__card">
        <div className="mod-close__head">
          <span className="mod-close__icon" aria-hidden="true">
            <Icon name="lock" size={22} />
          </span>
          <div>
            <h2>{t('mod.closeTitle')}</h2>
            <p>{t('mod.closeLead')}</p>
          </div>
        </div>
        <ul className="mod-close__bullets">
          <li>
            <Icon name="check" size={17} />
            {t('mod.closeBullet1')}
          </li>
          <li>
            <Icon name="check" size={17} />
            {t('mod.closeBullet2')}
          </li>
          <li>
            <Icon name="check" size={17} />
            {t('mod.closeBullet3')}
          </li>
        </ul>

        {confirmClose ? (
          <div className="mod-close-confirm" role="alertdialog" aria-labelledby="close-confirm-title">
            <h3 id="close-confirm-title">{t('mod.closeConfirmTitle')}</h3>
            <p>{t('mod.closeConfirmLead')}</p>
            <div className="mod-close-confirm__actions">
              <button type="button" className="btn btn-danger" disabled={closing} onClick={() => void handleCloseRoom()}>
                {closing ? <Spinner size={16} /> : <Icon name="lock" size={16} />}
                {t('mod.closeConfirmYes')}
              </button>
              <button type="button" className="btn btn-ghost" disabled={closing} onClick={() => setConfirmClose(false)}>
                {t('common.cancel')}
              </button>
            </div>
          </div>
        ) : (
          <button type="button" className="btn btn-danger btn-lg" onClick={() => setConfirmClose(true)}>
            <Icon name="lock" size={17} />
            {t('mod.closeButton')}
          </button>
        )}
      </section>
    </div>
  )

  return (
    <RoomShell
      code={data.room.code}
      title={t('mod.title')}
      subtitle={data.room.title}
      actions={
        <>
          <Link to={`/r/${code}`} className="room-bar__link">
            <Icon name="external" size={17} />
            <span>{t('mod.viewParticipant')}</span>
          </Link>
          <button type="button" className="room-bar__link" onClick={handleLogout}>
            <Icon name="logout" size={17} />
            <span>{t('mod.logout')}</span>
          </button>
        </>
      }
    >
      <div className="room-page mod-page">
        <header className="mod-header">
          <div className="mod-header__main">
            <div className="room-hero__badges">
              <span className="badge badge--pine">
                <Icon name="shield" size={14} />
                {t('mod.title')}
              </span>
              <span className={`badge ${isClosed ? 'badge--neutral' : 'badge--success'}`}>
                {isClosed ? t('room.closed') : t('room.open')}
              </span>
              <span className="badge badge--outline">{data.room.code}</span>
            </div>
            <h1>{data.room.title}</h1>
            <p>{data.room.question}</p>
          </div>
          <Link to={`/r/${code}/layar`} className="btn btn-accent">
            <Icon name="projector" size={17} />
            {t('mod.roomMode')}
          </Link>
        </header>

        {error && !(error instanceof ApiError && (error.status === 401 || error.status === 403)) ? (
          <div className="alert alert--warning" role="status">
            <Icon name="alert" size={18} />
            <span>{t('common.networkError')}</span>
            <button type="button" className="btn btn-ghost btn-sm" onClick={reload}>
              {t('common.retry')}
            </button>
          </div>
        ) : null}

        <dl className="mod-stats">
          <div className="mod-stat">
            <dt>{t('mod.statParticipants')}</dt>
            <dd>{data.stats.participants}</dd>
          </div>
          <div className="mod-stat">
            <dt>{t('mod.statVotes')}</dt>
            <dd>{data.stats.votesCast}</dd>
          </div>
          <div className="mod-stat">
            <dt>{t('mod.statApproved')}</dt>
            <dd>{data.stats.approvedStatements}</dd>
          </div>
          <div className="mod-stat mod-stat--warm">
            <dt>{t('mod.statPending')}</dt>
            <dd>{data.stats.pendingStatements}</dd>
          </div>
          <div className="mod-stat">
            <dt>{t('mod.statRejected')}</dt>
            <dd>{data.stats.rejectedStatements}</dd>
          </div>
        </dl>

        {notice ? (
          <p className={`alert ${notice.tone === 'success' ? 'alert--success' : 'alert--danger'}`} role="status">
            <Icon name={notice.tone === 'success' ? 'check' : 'alert'} size={18} />
            {notice.text}
          </p>
        ) : null}

        <div className="mod-tabs" role="tablist" aria-label={t('mod.title')} onKeyDown={handleTabKeyDown}>
          {MOD_TABS.map((item) => {
            const active = tab === item.key
            const count = tabCounts[item.key]
            return (
              <button
                key={item.key}
                id={`mod-tab-${item.key}`}
                type="button"
                role="tab"
                aria-selected={active}
                aria-controls="mod-tabpanel"
                tabIndex={active ? 0 : -1}
                className={`mod-tab${active ? ' is-active' : ''}`}
                onClick={() => setTab(item.key)}
              >
                <Icon name={item.icon} size={17} />
                <span>{t(item.label)}</span>
                {count !== undefined && count > 0 ? <span className="mod-tab__count">{count}</span> : null}
              </button>
            )
          })}
        </div>

        <div id="mod-tabpanel" role="tabpanel" aria-labelledby={`mod-tab-${tab}`} className="mod-panel">
          {tab === 'queue' ? (
            isClosed ? (
              closedCard
            ) : (
              <>
                <div className="mod-panel__head">
                  <h2>{t('mod.queueTitle')}</h2>
                  <p>{t('mod.queueLead')}</p>
                </div>
                {data.pending.length === 0 ? (
                  <div className="empty-state card card-pad">
                    <span className="empty-state__icon" aria-hidden="true">
                      <Icon name="shield" size={26} />
                    </span>
                    <h3>{t('mod.queueEmptyTitle')}</h3>
                    <p>{t('mod.queueEmptyLead')}</p>
                  </div>
                ) : (
                  <ul className="mod-queue">
                    {data.pending.map((statement) => {
                      const busy = busyStatement !== null && busyStatement.startsWith(`${statement.id}:`)
                      return (
                        <li key={statement.id} className="card mod-queue-card">
                          <p className="mod-queue-card__text">{statement.text}</p>
                          <div className="mod-queue-card__meta">
                            <span className="badge badge--warm">{t('vote.myStatusPending')}</span>
                            <span className="mod-queue-card__time">
                              <Icon name="clock" size={14} />
                              {formatDate(statement.createdAt, language, true)}
                            </span>
                          </div>
                          <div className="mod-queue-card__actions">
                            <button
                              type="button"
                              className="btn btn-primary"
                              disabled={busyStatement !== null}
                              onClick={() => void handleModerate(statement.id, 'approved')}
                            >
                              {busyStatement === `${statement.id}:approve` ? (
                                <Spinner size={16} />
                              ) : (
                                <Icon name="check" size={17} />
                              )}
                              {t('mod.approve')}
                            </button>
                            <div className="mod-reject-group">
                              <span className="mod-reject-group__label">{t('mod.rejectLabel')}</span>
                              <div className="mod-reject-buttons">
                                {REJECTIONS.map((reason) => (
                                  <button
                                    key={reason}
                                    type="button"
                                    className="btn btn-danger-ghost btn-sm"
                                    disabled={busyStatement !== null}
                                    onClick={() => void handleModerate(statement.id, 'rejected', reason)}
                                  >
                                    {busyStatement === `${statement.id}:reject:${reason}` ? (
                                      <Spinner size={14} />
                                    ) : (
                                      <Icon name="x" size={14} />
                                    )}
                                    {t(`rejection.${reason}` as TranslationKey)}
                                  </button>
                                ))}
                              </div>
                            </div>
                          </div>
                          {busy ? <span className="sr-only">{t('common.saving')}</span> : null}
                        </li>
                      )
                    })}
                  </ul>
                )}
              </>
            )
          ) : null}

          {tab === 'statements' ? (
            <>
              <div className="mod-panel__head">
                <h2>{t('mod.allTitle')}</h2>
                <p>{t('mod.allLead')}</p>
              </div>
              <section className="card card-pad mod-settings" aria-label={t('mod.moderationToggle')}>
                <label className={`toggle-field${isClosed ? ' is-disabled' : ''}`} htmlFor="mod-moderation-toggle">
                  <input
                    id="mod-moderation-toggle"
                    type="checkbox"
                    checked={data.room.moderationEnabled}
                    disabled={isClosed || togglingModeration}
                    onChange={(event) => void handleToggleModeration(event.target.checked)}
                  />
                  <span className="toggle-field__ui" aria-hidden="true">
                    <span />
                  </span>
                  <span className="toggle-field__copy">
                    <strong>{t('mod.moderationToggle')}</strong>
                    <span>{t('mod.moderationHint')}</span>
                  </span>
                  {togglingModeration ? <Spinner size={18} /> : null}
                </label>
              </section>

              {data.statements.length === 0 ? (
                <div className="empty-state card card-pad">
                  <p>{t('vote.empty')}</p>
                </div>
              ) : (
                <ul className="mod-statement-list">
                  {data.statements.map((statement) => (
                    <li key={statement.id} className="card mod-statement">
                      <div className="mod-statement__head">
                        <p className="mod-statement__text">{statement.text}</p>
                        <div className="mod-statement__badges">
                          <span
                            className={`badge ${
                              statement.status === 'approved'
                                ? 'badge--success'
                                : statement.status === 'pending'
                                  ? 'badge--warm'
                                  : 'badge--danger'
                            }`}
                          >
                            {statement.status === 'approved'
                              ? t('vote.myStatusApproved')
                              : statement.status === 'pending'
                                ? t('vote.myStatusPending')
                                : t('vote.myStatusRejected')}
                          </span>
                          {statement.isSeed ? <span className="badge badge--pine">{t('vote.seedBadge')}</span> : null}
                          {statement.status === 'rejected' && statement.rejectionReason ? (
                            <span className="badge badge--outline">
                              {t(`rejection.${statement.rejectionReason}` as TranslationKey)}
                            </span>
                          ) : null}
                        </div>
                      </div>
                      <div className="mod-statement__foot">
                        <div className="mod-counts">
                          <span className="mod-counts__item mod-counts__item--agree">
                            <i aria-hidden="true" />
                            {t('mod.countsAgree')} <strong>{statement.counts.agree}</strong>
                          </span>
                          <span className="mod-counts__item mod-counts__item--disagree">
                            <i aria-hidden="true" />
                            {t('mod.countsDisagree')} <strong>{statement.counts.disagree}</strong>
                          </span>
                          <span className="mod-counts__item mod-counts__item--skip">
                            <i aria-hidden="true" />
                            {t('mod.countsSkip')} <strong>{statement.counts.skip}</strong>
                          </span>
                        </div>
                        <span className="mod-statement__date">{formatDate(statement.createdAt, language, true)}</span>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </>
          ) : null}

          {tab === 'insights' ? (
            <>
              <div className="mod-panel__head">
                <h2>{t('mod.insightsTitle')}</h2>
                <p>{t('mod.insightsLead')}</p>
              </div>
              {!result ? (
                matrixQuery.error && !matrix ? (
                  <div className="card card-pad room-panel-state">
                    <span className="room-state__icon" aria-hidden="true">
                      <Icon name="alert" size={24} />
                    </span>
                    <p>{t('common.networkError')}</p>
                    <button type="button" className="btn btn-primary" onClick={matrixQuery.reload}>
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
                <ConsensusSummary result={result} statements={engineStatements} />
              ) : (
                <div className="room-map-grid">
                  <div className="room-map-main">
                    <section className="card card-pad map-card">
                      <div className="map-card__head">
                        <div>
                          <p className="eyebrow">{t('mod.tabInsights')}</p>
                          <h2>{t('map.title')}</h2>
                        </div>
                      </div>
                      <p className="map-card__lead">{t('map.desc')}</p>
                      <OpinionMap result={result} statements={engineStatements} />
                    </section>
                  </div>
                  <aside className="room-map-side">
                    <ConsensusSummary
                      result={result}
                      statements={engineStatements}
                      onPickBridge={handlePickBridge}
                      pickLabel={t('consensus.makePromise')}
                    />
                  </aside>
                </div>
              )}
            </>
          ) : null}

          {tab === 'promises' ? (
            <>
              <div className="mod-panel__head">
                <h2>{t('mod.promiseListTitle')}</h2>
                <p>{t('mod.promiseFormLead')}</p>
              </div>
              <div className="mod-promises-grid">
                <section className="card card-pad mod-promise-form">
                  <h3>{t('mod.promiseFormTitle')}</h3>
                  <form onSubmit={handleCreatePromise} noValidate>
                    <div className="field">
                      <label htmlFor="promise-statement">{t('mod.promiseStatementLabel')}</label>
                      <select
                        id="promise-statement"
                        className="select"
                        value={promiseForm.statementId}
                        onChange={(event) =>
                          setPromiseForm((previous) => ({ ...previous, statementId: event.target.value }))
                        }
                      >
                        <option value="">{t('mod.promiseStatementNone')}</option>
                        {data.statements
                          .filter((statement) => statement.status === 'approved')
                          .map((statement) => (
                            <option key={statement.id} value={String(statement.id)}>
                              {statement.text.length > 96 ? `${statement.text.slice(0, 96)}…` : statement.text}
                            </option>
                          ))}
                      </select>
                    </div>
                    <div className="field">
                      <label htmlFor="promise-title">{t('mod.promiseTitleLabel')}</label>
                      <textarea
                        id="promise-title"
                        className={`textarea${promiseErrors.title ? ' has-error' : ''}`}
                        rows={2}
                        maxLength={200}
                        value={promiseForm.title}
                        placeholder={t('mod.promiseTitlePlaceholder')}
                        aria-invalid={Boolean(promiseErrors.title)}
                        onChange={(event) => {
                          setPromiseForm((previous) => ({ ...previous, title: event.target.value }))
                          setPromiseErrors((previous) => ({ ...previous, title: undefined }))
                          setPromiseFormError(null)
                        }}
                      />
                    </div>
                    <div className="form-grid form-grid--two">
                      <div className="field">
                        <label htmlFor="promise-owner">{t('mod.promiseOwnerLabel')}</label>
                        <input
                          id="promise-owner"
                          className={`input${promiseErrors.ownerName ? ' has-error' : ''}`}
                          maxLength={120}
                          value={promiseForm.ownerName}
                          placeholder={t('mod.promiseOwnerPlaceholder')}
                          aria-invalid={Boolean(promiseErrors.ownerName)}
                          onChange={(event) => {
                            setPromiseForm((previous) => ({ ...previous, ownerName: event.target.value }))
                            setPromiseErrors((previous) => ({ ...previous, ownerName: undefined }))
                            setPromiseFormError(null)
                          }}
                        />
                      </div>
                      <div className="field">
                        <label htmlFor="promise-due">{t('mod.promiseDueLabel')}</label>
                        <input
                          id="promise-due"
                          type="date"
                          className={`input${promiseErrors.dueDate ? ' has-error' : ''}`}
                          value={promiseForm.dueDate}
                          aria-invalid={Boolean(promiseErrors.dueDate)}
                          onChange={(event) => {
                            setPromiseForm((previous) => ({ ...previous, dueDate: event.target.value }))
                            setPromiseErrors((previous) => ({ ...previous, dueDate: undefined }))
                            setPromiseFormError(null)
                          }}
                        />
                      </div>
                    </div>
                    <div className="field">
                      <label htmlFor="promise-note">
                        {t('mod.promiseNoteLabel')} <span className="field-optional">({t('common.optional')})</span>
                      </label>
                      <textarea
                        id="promise-note"
                        className="textarea"
                        rows={2}
                        maxLength={500}
                        value={promiseForm.note}
                        placeholder={t('mod.promiseNotePlaceholder')}
                        onChange={(event) =>
                          setPromiseForm((previous) => ({ ...previous, note: event.target.value }))
                        }
                      />
                    </div>
                    {promiseFormError ? (
                      <p className="alert alert--danger" role="alert">
                        <Icon name="alert" size={17} />
                        {promiseFormError}
                      </p>
                    ) : null}
                    <button type="submit" className="btn btn-primary" disabled={promiseSubmitting}>
                      {promiseSubmitting ? <Spinner size={16} /> : <Icon name="flag" size={16} />}
                      {promiseSubmitting ? t('common.saving') : t('mod.promiseCreate')}
                    </button>
                  </form>
                </section>

                <div className="mod-promise-list">
                  <CommitmentsPanel commitments={data.commitments} editable onUpdate={handleUpdatePromise} />
                </div>
              </div>
            </>
          ) : null}

          {tab === 'close' ? (
            <>
              {!isClosed ? (
                <div className="mod-panel__head">
                  <h2>{t('mod.closeTitle')}</h2>
                  <p>{t('mod.closeLead')}</p>
                </div>
              ) : null}
              {closePanel}
            </>
          ) : null}
        </div>
      </div>
    </RoomShell>
  )
}
