import { useCallback, useEffect, useId, useRef, useState, type FormEvent } from 'react'
import type { VoteValue } from '../../engine'
import { useI18n } from '../../i18n'
import { ApiError } from '../../services/http'
import type { OwnStatement } from '../../services/types'
import { Icon } from '../ui/Icon'
import { Spinner } from '../ui/Spinner'

export interface VotingStatement {
  id: string | number
  text: string
  isSeed?: boolean
}

interface VotingPanelProps {
  statements: VotingStatement[]
  myVotes: Record<string, number>
  onVote: (statementId: string | number, value: VoteValue) => Promise<void> | void
  onSubmitStatement?: (text: string) => Promise<{ moderationEnabled: boolean } | void>
  myStatements?: OwnStatement[]
  allowSubmission?: boolean
  moderationEnabled?: boolean
  demoMode?: boolean
  onSeeMap?: () => void
  keyboardEnabled?: boolean
}

const CHOICES: { value: VoteValue; key: string; labelKey: 'vote.agree' | 'vote.disagree' | 'vote.skip'; icon: 'check' | 'x' | 'arrow-right' }[] = [
  { value: 1, key: 'A', labelKey: 'vote.agree', icon: 'check' },
  { value: -1, key: 'D', labelKey: 'vote.disagree', icon: 'x' },
  { value: 0, key: 'S', labelKey: 'vote.skip', icon: 'arrow-right' },
]

export function VotingPanel({
  statements,
  myVotes,
  onVote,
  onSubmitStatement,
  myStatements = [],
  allowSubmission = true,
  moderationEnabled = true,
  demoMode = false,
  onSeeMap,
  keyboardEnabled = true,
}: VotingPanelProps) {
  const { t } = useI18n()
  const textareaId = useId()
  const [currentIndex, setCurrentIndex] = useState(() => {
    const firstUnvoted = statements.findIndex((statement) => myVotes[String(statement.id)] === undefined)
    return firstUnvoted === -1 ? 0 : firstUnvoted
  })
  const [savingId, setSavingId] = useState<string | null>(null)
  const [voteError, setVoteError] = useState<string | null>(null)
  const advanceTimer = useRef<number | null>(null)

  const [draft, setDraft] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [submitNotice, setSubmitNotice] = useState<boolean | null>(null)

  const safeIndex = statements.length === 0 ? 0 : Math.min(currentIndex, statements.length - 1)
  const current = statements[safeIndex]
  const currentKey = current ? String(current.id) : null
  const currentVote = currentKey ? myVotes[currentKey] : undefined
  const votedCount = statements.filter((statement) => myVotes[String(statement.id)] !== undefined).length
  const total = statements.length
  const allDone = total > 0 && votedCount === total

  useEffect(() => {
    if (statements.length > 0 && currentIndex >= statements.length) {
      setCurrentIndex(statements.length - 1)
    }
  }, [statements.length, currentIndex])

  useEffect(() => {
    return () => {
      if (advanceTimer.current !== null) window.clearTimeout(advanceTimer.current)
    }
  }, [])

  const goTo = useCallback(
    (index: number) => {
      if (statements.length === 0) return
      if (advanceTimer.current !== null) window.clearTimeout(advanceTimer.current)
      setCurrentIndex(((index % statements.length) + statements.length) % statements.length)
    },
    [statements.length],
  )

  const cast = useCallback(
    async (value: VoteValue) => {
      if (!current || savingId !== null || advanceTimer.current !== null || !keyboardEnabled) return
      const key = String(current.id)
      const wasUnvoted = myVotes[key] === undefined
      const indexBefore = safeIndex
      setVoteError(null)
      setSavingId(key)
      try {
        await onVote(current.id, value)
        if (wasUnvoted && statements.length > 1) {
          const nextVotes: Record<string, number> = { ...myVotes, [key]: value }
          let nextIndex = -1
          for (let step = 1; step < statements.length; step++) {
            const candidate = (indexBefore + step) % statements.length
            if (nextVotes[String(statements[candidate].id)] === undefined) {
              nextIndex = candidate
              break
            }
          }
          if (nextIndex !== -1) {
            if (advanceTimer.current !== null) window.clearTimeout(advanceTimer.current)
            advanceTimer.current = window.setTimeout(() => {
              setCurrentIndex(nextIndex)
              advanceTimer.current = null
            }, 260)
          }
        }
      } catch {
        setVoteError(t('vote.voteError'))
      } finally {
        setSavingId(null)
      }
    },
    [current, keyboardEnabled, myVotes, onVote, safeIndex, savingId, statements, t],
  )

  useEffect(() => {
    if (!keyboardEnabled) return
    const handleKey = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return
      const target = event.target as HTMLElement | null
      if (target && typeof target.closest === 'function' && target.closest('input, textarea, select, [contenteditable="true"]')) return
      if (statements.length === 0) return
      const key = event.key.toLowerCase()
      if (key === 'a' || key === 'd' || key === 's') {
        event.preventDefault()
        void cast(key === 'a' ? 1 : key === 'd' ? -1 : 0)
      } else if (event.key === 'ArrowRight') {
        event.preventDefault()
        goTo(safeIndex + 1)
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault()
        goTo(safeIndex - 1)
      }
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [cast, goTo, keyboardEnabled, safeIndex, statements.length])

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!onSubmitStatement) return
    const text = draft.trim()
    if (!text || text.length > 200) return
    setSubmitting(true)
    setSubmitError(null)
    setSubmitNotice(null)
    try {
      const result = await onSubmitStatement(text)
      setDraft('')
      setSubmitNotice(result ? result.moderationEnabled : moderationEnabled)
    } catch (error) {
      if (error instanceof ApiError) {
        if (error.code === 'RATE_LIMITED') {
          const seconds = typeof error.context.retryAfterSeconds === 'number' ? error.context.retryAfterSeconds : 300
          setSubmitError(t('vote.rateLimited', { seconds }))
        } else if (error.errors.text?.[0]) {
          setSubmitError(error.errors.text[0])
        } else {
          setSubmitError(error.message || t('vote.submitError'))
        }
      } else {
        setSubmitError(t('vote.submitError'))
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="voting-panel">
      <section className="vote-stage" aria-label={t('room.tabVote')}>
        {total > 0 ? (
          <div className="vote-progress">
            <div className="vote-progress__top">
              <span className="vote-progress__label">{t('vote.progress', { voted: votedCount, total })}</span>
              <span className="vote-progress__tip">{t('vote.tip')}</span>
            </div>
            <div
              className="vote-progress__track"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={total}
              aria-valuenow={votedCount}
              aria-label={t('vote.progress', { voted: votedCount, total })}
            >
              <span style={{ width: `${total > 0 ? (votedCount / total) * 100 : 0}%` }} />
            </div>
          </div>
        ) : null}

        {allDone ? (
          <div className="vote-complete card">
            <span className="vote-complete__icon" aria-hidden="true">
              <Icon name="sparkles" size={22} />
            </span>
            <div>
              <strong>{t('vote.allDone')}</strong>
              <p>{t('vote.allDoneLead')}</p>
            </div>
            {onSeeMap ? (
              <button type="button" className="btn btn-primary btn-sm" onClick={onSeeMap}>
                <Icon name="map" size={16} />
                {t('vote.seeMap')}
              </button>
            ) : null}
          </div>
        ) : null}

        {voteError ? (
          <p className="alert alert--danger" role="alert">
            <Icon name="alert" size={18} />
            {voteError}
          </p>
        ) : null}

        {!current ? (
          <div className="empty-state card">
            <span className="empty-state__icon" aria-hidden="true">
              <Icon name="message" size={26} />
            </span>
            <p>{t('vote.empty')}</p>
          </div>
        ) : (
          <>
            <article key={`${currentKey}-${safeIndex}`} className="vote-card card" aria-live="polite">
              <div className="vote-card__top">
                <span className={`badge ${current.isSeed ? 'badge--pine' : 'badge--warm'}`}>
                  {current.isSeed ? t('vote.seedBadge') : t('vote.participantBadge')}
                </span>
                <span className="vote-card__of">{t('vote.statementOf', { current: safeIndex + 1, total })}</span>
              </div>

              <h2 className="vote-card__text">{current.text}</h2>

              <div className="vote-choices" role="group" aria-label={t('vote.statementOf', { current: safeIndex + 1, total })}>
                {CHOICES.map((choice) => {
                  const selected = currentVote === choice.value
                  const isSaving = savingId === currentKey
                  return (
                    <button
                      key={choice.value}
                      type="button"
                      className={`vote-choice vote-choice--${choice.value === 1 ? 'agree' : choice.value === -1 ? 'disagree' : 'skip'}${selected ? ' is-selected' : ''}`}
                      aria-pressed={selected}
                      disabled={savingId !== null}
                      onClick={() => void cast(choice.value)}
                    >
                      <span className="vote-choice__key" aria-hidden="true">
                        {isSaving && selected ? <Spinner size={14} /> : <kbd>{choice.key}</kbd>}
                      </span>
                      <span className="vote-choice__icon" aria-hidden="true">
                        <Icon name={choice.icon} size={20} />
                      </span>
                      <span className="vote-choice__label">{t(choice.labelKey)}</span>
                      {selected ? (
                        <span className="vote-choice__check" aria-hidden="true">
                          <Icon name="check" size={15} />
                        </span>
                      ) : null}
                    </button>
                  )
                })}
              </div>
              <p className="vote-card__hint">{t('vote.keyboardHint')}</p>
            </article>

            <div className="vote-nav">
              <button
                type="button"
                className="vote-nav__arrow"
                onClick={() => goTo(safeIndex - 1)}
                aria-label={t('vote.prev')}
                disabled={total < 2}
              >
                <Icon name="arrow-left" size={18} />
              </button>
              <ol className="vote-dots" aria-label={t('vote.progress', { voted: votedCount, total })}>
                {statements.map((statement, index) => {
                  const rated = myVotes[String(statement.id)] !== undefined
                  const isCurrent = index === safeIndex
                  return (
                    <li key={String(statement.id)}>
                      <button
                        type="button"
                        className={`vote-dot${rated ? ' is-rated' : ''}${isCurrent ? ' is-current' : ''}`}
                        aria-label={`${t('vote.goTo', { n: index + 1 })} — ${rated ? t('vote.rated') : t('vote.unrated')}`}
                        aria-current={isCurrent ? 'step' : undefined}
                        onClick={() => goTo(index)}
                      >
                        {index + 1}
                      </button>
                    </li>
                  )
                })}
              </ol>
              <button
                type="button"
                className="vote-nav__arrow"
                onClick={() => goTo(safeIndex + 1)}
                aria-label={t('vote.next')}
                disabled={total < 2}
              >
                <Icon name="arrow-right" size={18} />
              </button>
            </div>
          </>
        )}
      </section>

      <section className="submit-section card card-pad" aria-labelledby={`${textareaId}-title`}>
        <div className="submit-section__head">
          <div>
            <h3 id={`${textareaId}-title`}>{t('vote.submitSectionTitle')}</h3>
            <p>{demoMode ? t('vote.demoDisabledNote') : moderationEnabled ? t('vote.submitSectionLead') : t('vote.submitSectionLeadOpen')}</p>
          </div>
        </div>

        {allowSubmission && onSubmitStatement ? (
          <form className="submit-form" onSubmit={handleSubmit} noValidate>
            <label className="sr-only" htmlFor={textareaId}>
              {t('vote.inputLabel')}
            </label>
            <textarea
              id={textareaId}
              className="textarea"
              rows={3}
              maxLength={200}
              value={draft}
              placeholder={t('vote.inputPlaceholder')}
              onChange={(event) => {
                setDraft(event.target.value)
                setSubmitError(null)
              }}
              disabled={submitting}
            />
            <div className="submit-form__row">
              <span className={`submit-form__counter${draft.length > 180 ? ' is-near' : ''}`}>
                {t('vote.counter', { count: draft.length })}
              </span>
              <button type="submit" className="btn btn-primary" disabled={submitting || draft.trim().length === 0}>
                {submitting ? <Spinner size={16} /> : <Icon name="send" size={16} />}
                {submitting ? t('vote.submitting') : t('vote.submit')}
              </button>
            </div>
            {submitError ? (
              <p className="alert alert--danger" role="alert">
                <Icon name="alert" size={17} />
                {submitError}
              </p>
            ) : null}
            {submitNotice !== null ? (
              <p className="alert alert--success" role="status">
                <Icon name="check" size={17} />
                {submitNotice ? t('vote.pendingNote') : t('vote.approvedNote')}
              </p>
            ) : null}
          </form>
        ) : null}

        {myStatements.length > 0 ? (
          <div className="my-statements">
            <h4>{t('vote.myStatementsTitle')}</h4>
            <ul>
              {myStatements.map((statement) => {
                const statusLabel =
                  statement.status === 'pending'
                    ? t('vote.myStatusPending')
                    : statement.status === 'approved'
                      ? t('vote.myStatusApproved')
                      : t('vote.myStatusRejected')
                return (
                  <li key={statement.id} className="my-statement">
                    <p className="my-statement__text">{statement.text}</p>
                    <div className="my-statement__meta">
                      <span
                        className={`badge ${statement.status === 'approved' ? 'badge--success' : statement.status === 'pending' ? 'badge--warm' : 'badge--danger'}`}
                      >
                        {statusLabel}
                      </span>
                      {statement.status === 'rejected' && statement.rejectionReason ? (
                        <span className="my-statement__reason">
                          {t(`rejection.${statement.rejectionReason}` as Parameters<typeof t>[0])}
                        </span>
                      ) : null}
                    </div>
                  </li>
                )
              })}
            </ul>
          </div>
        ) : null}
      </section>
    </div>
  )
}
