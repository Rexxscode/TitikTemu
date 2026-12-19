import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { CommitmentsPanel } from '../components/domain/CommitmentsPanel'
import { ConsensusSummary } from '../components/domain/ConsensusSummary'
import { OpinionMap } from '../components/domain/OpinionMap'
import { Icon } from '../components/ui/Icon'
import { Spinner } from '../components/ui/Spinner'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { useI18n } from '../i18n'
import { fetchArchiveDetail } from '../services/archiveApi'
import { ApiError } from '../services/http'
import type { ArchiveDetail } from '../services/types'
import { formatDate, isValidCode, normalizeCode } from '../utils/format'

export function ArchiveDetailPage() {
  const { code: rawCode } = useParams()
  const code = normalizeCode(rawCode ?? '')
  const validCode = isValidCode(code)
  const { t, language } = useI18n()

  const [detail, setDetail] = useState<ArchiveDetail | null>(null)
  const [loading, setLoading] = useState(validCode)
  const [error, setError] = useState<unknown>(null)
  const [reloadKey, setReloadKey] = useState(0)

  useDocumentTitle(detail?.room.title ?? t('archive.title'))

  useEffect(() => {
    if (!validCode) {
      setDetail(null)
      setLoading(false)
      return
    }
    const controller = new AbortController()
    setLoading(true)
    setError(null)
    fetchArchiveDetail(code, controller.signal)
      .then((response) => {
        if (controller.signal.aborted) return
        setDetail(response)
      })
      .catch((caught: unknown) => {
        if (controller.signal.aborted) return
        if (caught instanceof DOMException && caught.name === 'AbortError') return
        setError(caught)
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [code, validCode, reloadKey])

  const result = useMemo(() => {
    if (!detail?.result || !Array.isArray(detail.result.bridges) || !Array.isArray(detail.result.divisive)) {
      return null
    }
    return detail.result
  }, [detail])

  const statementsForEngine = useMemo(
    () => (detail ? detail.statements.map((statement) => ({ id: String(statement.id), text: statement.text })) : []),
    [detail],
  )

  const backLink = (
    <Link to="/arsip" className="back-link">
      <Icon name="arrow-left" size={16} />
      {t('archive.backToList')}
    </Link>
  )

  if (loading && !detail) {
    return (
      <div className="page archive-detail">
        <div className="container">
          <div className="room-state card card-pad" role="status">
            <Spinner size={28} label={t('common.loading')} />
            <p>{t('common.loading')}</p>
          </div>
        </div>
      </div>
    )
  }

  if (!detail) {
    const missing =
      !validCode || (error instanceof ApiError && (error.status === 404 || error.code === 'ARCHIVE_NOT_FOUND'))
    return (
      <div className="page archive-detail">
        <div className="container">
          <div className="archive-detail__state-top">{backLink}</div>
          <div className="room-state card card-pad">
            <span className="room-state__icon" aria-hidden="true">
              <Icon name={missing ? 'book' : 'alert'} size={26} />
            </span>
            <h1>{missing ? t('archive.notFoundTitle') : t('common.error')}</h1>
            <p>{missing ? t('archive.notFoundLead') : t('common.networkError')}</p>
            {!missing ? (
              <button type="button" className="btn btn-primary" onClick={() => setReloadKey((value) => value + 1)}>
                <Icon name="refresh" size={16} />
                {t('common.retry')}
              </button>
            ) : (
              <Link to="/arsip" className="btn btn-primary">
                <Icon name="arrow-left" size={16} />
                {t('archive.backToList')}
              </Link>
            )}
          </div>
        </div>
      </div>
    )
  }

  const okResult = result && result.status === 'ok' ? result : null
  const strongBridges = okResult ? okResult.bridges.filter((item) => item.consensus).length : 0
  const doneCount = detail.commitments.filter((commitment) => commitment.status === 'done').length
  const closedDate = formatDate(detail.room.closedAt ?? detail.archivedAt, language)

  return (
    <div className="page archive-detail">
      <header className="page-hero page-hero--compact archive-detail__hero">
        <div className="container">
          {backLink}
          <div className="archive-detail__badges">
            <span className="badge badge--neutral">
              <Icon name="lock" size={13} />
              {t('room.closed')}
            </span>
            {detail.room.category ? <span className="badge badge--warm">{detail.room.category}</span> : null}
            {detail.room.academicYear ? <span className="badge badge--outline">{detail.room.academicYear}</span> : null}
            <span className="badge badge--outline">{t('archive.closedOn', { date: closedDate })}</span>
          </div>
          <h1>{detail.room.title}</h1>
          <p className="archive-detail__question">{detail.room.question}</p>
          {detail.room.description ? <p className="archive-detail__desc">{detail.room.description}</p> : null}
          <p className="frozen-banner">
            <Icon name="lock" size={16} />
            {t('archive.frozenBanner')}
          </p>
        </div>
      </header>

      <section className="section section--tight">
        <div className="container">
          <dl className="archive-stat-row">
            <div className="archive-stat">
              <dt>{t('archive.statVoters')}</dt>
              <dd>{okResult ? okResult.participantCount : detail.participantCount}</dd>
            </div>
            <div className="archive-stat">
              <dt>{t('archive.statGroups')}</dt>
              <dd>{okResult ? okResult.k : '—'}</dd>
            </div>
            <div className="archive-stat">
              <dt>{t('archive.statBridges')}</dt>
              <dd>{strongBridges}</dd>
            </div>
            <div className="archive-stat">
              <dt>{t('archive.statPromises')}</dt>
              <dd>
                {doneCount}/{detail.commitments.length}
              </dd>
            </div>
          </dl>

          {okResult ? (
            <div className="room-map-grid archive-map-grid">
              <div className="room-map-main">
                <section className="card card-pad map-card">
                  <div className="map-card__head">
                    <div>
                      <p className="eyebrow">{t('room.tabMap')}</p>
                      <h2>{t('map.title')}</h2>
                    </div>
                  </div>
                  <p className="map-card__lead">{t('map.desc')}</p>
                  <OpinionMap result={okResult} statements={statementsForEngine} />
                </section>
              </div>
              <aside className="room-map-side">
                <ConsensusSummary result={okResult} statements={statementsForEngine} />
              </aside>
            </div>
          ) : result ? (
            <ConsensusSummary result={result} statements={statementsForEngine} />
          ) : (
            <div className="card card-pad room-panel-state">
              <span className="room-state__icon" aria-hidden="true">
                <Icon name="info" size={24} />
              </span>
              <p>{t('consensus.insufficientTitle')}</p>
            </div>
          )}

          <section className="archive-section">
            <div className="archive-section__head">
              <div>
                <p className="eyebrow">{t('room.tabPromises')}</p>
                <h2>{t('room.tabPromises')}</h2>
              </div>
              <p>{t('room.promisesLead')}</p>
            </div>
            <CommitmentsPanel commitments={detail.commitments} emptyLeadKey="commitment.emptyLeadClosed" />
          </section>

          {detail.statements.length > 0 ? (
            <details className="card card-pad archive-statements">
              <summary>
                <span className="archive-statements__summary">
                  <Icon name="list" size={18} />
                  {t('archive.statementsTitle')}
                </span>
                <span className="archive-statements__count">{detail.statements.length}</span>
              </summary>
              <ol className="archive-statements__list">
                {detail.statements.map((statement, index) => (
                  <li key={statement.id}>
                    <span className="archive-statements__num" aria-hidden="true">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    <p>{statement.text}</p>
                  </li>
                ))}
              </ol>
            </details>
          ) : null}
        </div>
      </section>
    </div>
  )
}
