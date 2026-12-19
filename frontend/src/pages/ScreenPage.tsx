import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ScreenBoard } from '../components/domain/ScreenBoard'
import { Logo } from '../components/layout/Logo'
import { Icon } from '../components/ui/Icon'
import { Spinner } from '../components/ui/Spinner'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { usePolling } from '../hooks/usePolling'
import { useI18n } from '../i18n'
import { ApiError } from '../services/http'
import { analyzeMatrix, getMatrix, getRoom } from '../services/roomApi'
import { absoluteUrl, isValidCode, normalizeCode } from '../utils/format'

const POLL_MS = 3000

export function ScreenPage() {
  const { code: rawCode } = useParams()
  const code = normalizeCode(rawCode ?? '')
  const validCode = isValidCode(code)
  const { t } = useI18n()
  const navigate = useNavigate()
  const [isFullscreen, setIsFullscreen] = useState(false)

  const roomQuery = usePolling(() => getRoom(code), {
    intervalMs: POLL_MS,
    enabled: validCode,
    deps: [code],
  })
  const state = roomQuery.data
  const matrixQuery = usePolling(() => getMatrix(code), {
    intervalMs: POLL_MS,
    enabled: validCode && Boolean(state),
    deps: [code],
  })
  const matrix = matrixQuery.data
  const result = useMemo(() => (matrix ? analyzeMatrix(matrix) : null), [matrix])
  const statements = useMemo(
    () => (matrix ? matrix.statements.map((statement) => ({ id: String(statement.id), text: statement.text })) : []),
    [matrix],
  )

  useDocumentTitle(state ? `Room Mode · ${state.room.title}` : 'Room Mode')

  useEffect(() => {
    const handleChange = () => setIsFullscreen(Boolean(document.fullscreenElement))
    document.addEventListener('fullscreenchange', handleChange)
    handleChange()
    return () => document.removeEventListener('fullscreenchange', handleChange)
  }, [])

  const toggleFullscreen = useCallback(async () => {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen()
      } else if (typeof document.documentElement.requestFullscreen === 'function') {
        await document.documentElement.requestFullscreen()
      }
    } catch {
      // Fullscreen can be blocked by the browser or unavailable on some devices.
    }
  }, [])

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return
      const target = event.target as HTMLElement | null
      if (target && typeof target.closest === 'function' && target.closest('input, textarea, select, [contenteditable="true"]')) return
      if (event.key.toLowerCase() === 'f') {
        event.preventDefault()
        void toggleFullscreen()
      }
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [toggleFullscreen])

  const backToRoom = useCallback(() => navigate(`/r/${code}`), [code, navigate])

  if (!validCode) {
    return (
      <div className="screen-page screen-page--state">
        <div className="screen-error">
          <Logo tone="light" />
          <span className="screen-error__icon" aria-hidden="true">
            <Icon name="alert" size={30} />
          </span>
          <h1>{t('room.notFoundTitle')}</h1>
          <p>{t('room.notFoundLead')}</p>
          <Link to="/" className="btn btn-light">
            <Icon name="arrow-left" size={17} />
            {t('room.backHome')}
          </Link>
        </div>
      </div>
    )
  }

  if (!state || !matrix || !result) {
    if (!state && roomQuery.error && !roomQuery.loading) {
      const missing = roomQuery.error instanceof ApiError && roomQuery.error.status === 404
      return (
        <div className="screen-page screen-page--state">
          <div className="screen-error">
            <Logo tone="light" />
            <span className="screen-error__icon" aria-hidden="true">
              <Icon name={missing ? 'alert' : 'refresh'} size={30} />
            </span>
            <h1>{missing ? t('room.notFoundTitle') : t('screen.errorTitle')}</h1>
            <p>{missing ? t('room.notFoundLead') : t('common.networkError')}</p>
            <div className="screen-error__actions">
              {!missing ? (
                <button
                  type="button"
                  className="btn btn-light"
                  onClick={() => {
                    roomQuery.reload()
                    matrixQuery.reload()
                  }}
                >
                  <Icon name="refresh" size={17} />
                  {t('common.retry')}
                </button>
              ) : null}
              <Link to={`/r/${code}`} className="btn btn-screen-ghost">
                <Icon name="arrow-left" size={17} />
                {t('mod.viewParticipant')}
              </Link>
            </div>
          </div>
        </div>
      )
    }

    if (state && matrixQuery.error && !matrix && !matrixQuery.loading) {
      return (
        <div className="screen-page screen-page--state">
          <div className="screen-error">
            <Logo tone="light" />
            <span className="screen-error__icon" aria-hidden="true">
              <Icon name="refresh" size={30} />
            </span>
            <h1>{t('screen.errorTitle')}</h1>
            <p>{t('common.networkError')}</p>
            <div className="screen-error__actions">
              <button type="button" className="btn btn-light" onClick={matrixQuery.reload}>
                <Icon name="refresh" size={17} />
                {t('common.retry')}
              </button>
              <Link to={`/r/${code}`} className="btn btn-screen-ghost">
                <Icon name="arrow-left" size={17} />
                {t('mod.viewParticipant')}
              </Link>
            </div>
          </div>
        </div>
      )
    }

    return (
      <div className="screen-page screen-page--state">
        <div className="screen-loading" role="status">
          <Logo tone="light" />
          <Spinner size={30} label={t('room.loading')} />
          <p>{state ? t('room.mapLoading') : t('room.loading')}</p>
        </div>
      </div>
    )
  }

  return (
    <div className="screen-page">
      <ScreenBoard
        room={{
          code: state.room.code,
          title: state.room.title,
          question: state.room.question,
          status: state.room.status,
        }}
        stats={state.stats}
        result={result}
        statements={statements}
        joinUrl={absoluteUrl(`/r/${state.room.code}`)}
        mode="live"
        onExit={backToRoom}
        onToggleFullscreen={() => void toggleFullscreen()}
        isFullscreen={isFullscreen}
      />
    </div>
  )
}
