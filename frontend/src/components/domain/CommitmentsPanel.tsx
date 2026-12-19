import { useId, useState, type FormEvent } from 'react'
import { useI18n, type TranslationKey } from '../../i18n'
import { ApiError } from '../../services/http'
import type { Commitment, CommitmentStatus } from '../../services/types'
import { formatDateOnly, formatDate } from '../../utils/format'
import { Icon } from '../ui/Icon'
import { Spinner } from '../ui/Spinner'

export interface CommitmentUpdatePayload {
  status: CommitmentStatus
  note: string
}

interface CommitmentsPanelProps {
  commitments: Commitment[]
  editable?: boolean
  onUpdate?: (commitmentId: number, payload: CommitmentUpdatePayload) => Promise<void>
  emptyLeadKey?: TranslationKey
}

const STATUSES: CommitmentStatus[] = ['planned', 'in_progress', 'done', 'deferred']
const TRACK: CommitmentStatus[] = ['planned', 'in_progress', 'done']

function statusClass(status: CommitmentStatus): string {
  switch (status) {
    case 'planned':
      return 'badge--neutral'
    case 'in_progress':
      return 'badge--warm'
    case 'done':
      return 'badge--success'
    case 'deferred':
      return 'badge--danger'
  }
}

interface CommitmentCardProps {
  commitment: Commitment
  editable: boolean
  onUpdate?: (commitmentId: number, payload: CommitmentUpdatePayload) => Promise<void>
}

function CommitmentCard({ commitment, editable, onUpdate }: CommitmentCardProps) {
  const { t, language } = useI18n()
  const formId = useId()
  const [editing, setEditing] = useState(false)
  const [status, setStatus] = useState<CommitmentStatus>(commitment.status)
  const [note, setNote] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)

  const trackIndex = TRACK.indexOf(commitment.status)

  const openEditor = () => {
    setStatus(commitment.status === 'planned' ? 'in_progress' : commitment.status)
    setNote('')
    setError(null)
    setSaved(false)
    setEditing(true)
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!onUpdate || saving) return
    const trimmed = note.trim()
    if (status === 'deferred' && trimmed.length === 0) {
      setError(t('commitment.deferredNote'))
      return
    }
    if (status === commitment.status && trimmed.length === 0) {
      setError(t('commitment.updatedNoteRequired'))
      return
    }
    setSaving(true)
    setError(null)
    try {
      await onUpdate(commitment.id, { status, note: trimmed })
      setEditing(false)
      setSaved(true)
    } catch (caught) {
      if (caught instanceof ApiError) {
        if (caught.code === 'DEFERRED_NOTE_REQUIRED') setError(t('commitment.deferredNote'))
        else if (caught.code === 'NETWORK_ERROR') setError(t('common.networkError'))
        else setError(caught.message || t('common.error'))
      } else {
        setError(t('common.error'))
      }
    } finally {
      setSaving(false)
    }
  }

  return (
    <li className={`commitment-card card${commitment.status === 'done' ? ' commitment-card--done' : ''}`}>
      <div className="commitment-card__head">
        <span className={`badge ${statusClass(commitment.status)}`}>{t(`commitment.status.${commitment.status}` as TranslationKey)}</span>
        <h3 className="commitment-card__title">{commitment.title}</h3>
      </div>

      <dl className="commitment-meta">
        <div>
          <dt>
            <Icon name="users" size={15} />
            {t('commitment.owner')}
          </dt>
          <dd>{commitment.ownerName}</dd>
        </div>
        <div>
          <dt>
            <Icon name="calendar" size={15} />
            {t('commitment.due')}
          </dt>
          <dd>{formatDateOnly(commitment.dueDate, language)}</dd>
        </div>
      </dl>

      {commitment.status !== 'deferred' ? (
        <ol className="commitment-track" aria-hidden="true">
          {TRACK.map((step, index) => (
            <li key={step} className={index <= trackIndex ? 'is-done' : undefined}>
              <span className="commitment-track__dot" />
              <span className="commitment-track__label">{t(`commitment.status.${step}` as TranslationKey)}</span>
            </li>
          ))}
        </ol>
      ) : null}

      {commitment.updateNote ? (
        <div className="commitment-note">
          <span className="commitment-note__label">{t('commitment.progressNote')}</span>
          <p>{commitment.updateNote}</p>
        </div>
      ) : null}

      <details className="commitment-history" open={commitment.updates.length <= 2}>
        <summary>
          {t('commitment.history')}
          <span>{commitment.updates.length}</span>
        </summary>
        {commitment.updates.length === 0 ? (
          <p className="commitment-history__empty">{t('commitment.timelineEmpty')}</p>
        ) : (
          <ol className="commitment-timeline">
            {[...commitment.updates].reverse().map((update) => (
              <li key={update.id} className={`commitment-timeline__item commitment-timeline__item--${update.status}`}>
                <span className="commitment-timeline__dot" aria-hidden="true" />
                <div className="commitment-timeline__body">
                  <div className="commitment-timeline__meta">
                    <strong>{t(`commitment.status.${update.status}` as TranslationKey)}</strong>
                    <time dateTime={update.createdAt ?? undefined}>{formatDate(update.createdAt, language, true)}</time>
                  </div>
                  {update.note ? <p>{update.note}</p> : null}
                </div>
              </li>
            ))}
          </ol>
        )}
      </details>

      {saved ? (
        <p className="alert alert--success commitment-card__alert" role="status">
          <Icon name="check" size={16} />
          {t('mod.promiseUpdated')}
        </p>
      ) : null}

      {editable && onUpdate ? (
        editing ? (
          <form className="commitment-form" onSubmit={handleSubmit} noValidate>
            <div className="commitment-form__grid">
              <div className="field">
                <label htmlFor={`${formId}-status`}>{t('mod.updateStatusLabel')}</label>
                <select
                  id={`${formId}-status`}
                  className="select"
                  value={status}
                  onChange={(event) => setStatus(event.target.value as CommitmentStatus)}
                  disabled={saving}
                >
                  {STATUSES.map((value) => (
                    <option key={value} value={value}>
                      {t(`commitment.status.${value}` as TranslationKey)}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field commitment-form__note">
                <label htmlFor={`${formId}-note`}>{t('mod.updateNoteLabel')}</label>
                <textarea
                  id={`${formId}-note`}
                  className="textarea"
                  rows={2}
                  value={note}
                  placeholder={t('mod.updateNotePlaceholder')}
                  onChange={(event) => setNote(event.target.value)}
                  disabled={saving}
                />
              </div>
            </div>
            {error ? (
              <p className="alert alert--danger" role="alert">
                <Icon name="alert" size={16} />
                {error}
              </p>
            ) : null}
            <div className="commitment-form__actions">
              <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>
                {saving ? <Spinner size={15} /> : <Icon name="check" size={15} />}
                {saving ? t('common.saving') : t('mod.updateSubmit')}
              </button>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setEditing(false)} disabled={saving}>
                {t('common.cancel')}
              </button>
            </div>
          </form>
        ) : (
          <button type="button" className="btn btn-secondary btn-sm commitment-card__edit" onClick={openEditor}>
            <Icon name="edit" size={15} />
            {t('commitment.update')}
          </button>
        )
      ) : null}
    </li>
  )
}

export function CommitmentsPanel({ commitments, editable = false, onUpdate, emptyLeadKey }: CommitmentsPanelProps) {
  const { t } = useI18n()

  if (commitments.length === 0) {
    return (
      <div className="empty-state card card-pad commitment-empty">
        <span className="empty-state__icon" aria-hidden="true">
          <Icon name="flag" size={26} />
        </span>
        <h3>{t('commitment.emptyTitle')}</h3>
        <p>{t(emptyLeadKey ?? 'commitment.emptyLead')}</p>
      </div>
    )
  }

  return (
    <ol className="commitment-list">
      {commitments.map((commitment) => (
        <CommitmentCard key={commitment.id} commitment={commitment} editable={editable} onUpdate={onUpdate} />
      ))}
    </ol>
  )
}
