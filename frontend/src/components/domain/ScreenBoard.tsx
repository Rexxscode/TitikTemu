import { QRCodeSVG } from 'qrcode.react'
import type { ConsensusResult } from '../../engine'
import { useI18n } from '../../i18n'
import { clusterColor, clusterLetter } from '../../utils/cluster'
import { formatScore, percent } from '../../utils/format'
import { Logo } from '../layout/Logo'
import { Icon } from '../ui/Icon'
import { OpinionMap } from './OpinionMap'

export interface ScreenBoardRoom {
  code: string
  title: string
  question: string
  status: 'open' | 'closed'
}

export interface ScreenBoardStats {
  participants: number
  votesCast: number
  approvedStatements: number
}

interface ScreenBoardProps {
  room: ScreenBoardRoom
  stats: ScreenBoardStats
  result: ConsensusResult
  statements: { id: string; text: string }[]
  joinUrl: string
  mode?: 'live' | 'demo'
  onExit?: () => void
  exitLabel?: string
  onToggleFullscreen?: () => void
  isFullscreen?: boolean
}

export function ScreenBoard({
  room,
  stats,
  result,
  statements,
  joinUrl,
  mode = 'live',
  onExit,
  exitLabel,
  onToggleFullscreen,
  isFullscreen = false,
}: ScreenBoardProps) {
  const { t } = useI18n()
  const statementById = new Map(statements.map((statement) => [String(statement.id), statement.text]))
  const topBridges = result.status === 'ok' ? result.bridges.slice(0, 3) : []
  const displayUrl = joinUrl.replace(/^https?:\/\//, '')

  return (
    <div className="screen-board">
      <div className="screen-board__glow" aria-hidden="true" />

      <header className="screen-board__top">
        <div className="screen-board__brand">
          <Logo tone="light" />
          <span className="screen-board__mode">
            <Icon name="projector" size={16} />
            {t('screen.modeLabel')}
          </span>
          {mode === 'demo' ? <span className="screen-board__demo">{t('demo.demoModeBadge')}</span> : null}
        </div>

        <div className="screen-board__room">
          <h1>{room.title}</h1>
          <p>{room.question}</p>
        </div>

        <div className="screen-board__controls">
          {room.status === 'open' ? (
            <span className="screen-live">
              <span className="screen-live__dot" aria-hidden="true" />
              {t('screen.live')}
            </span>
          ) : (
            <span className="screen-closed">{t('screen.closedBadge')}</span>
          )}
          {onToggleFullscreen ? (
            <button
              type="button"
              className="screen-icon-btn"
              onClick={onToggleFullscreen}
              aria-label={t('screen.fullscreen')}
              aria-pressed={isFullscreen}
              title={t('screen.fullscreen')}
            >
              <Icon name="fullscreen" size={19} />
            </button>
          ) : null}
          {onExit ? (
            <button type="button" className="screen-exit" onClick={onExit}>
              <Icon name="logout" size={17} />
              <span>{exitLabel ?? t('screen.exit')}</span>
            </button>
          ) : null}
        </div>
      </header>

      <div className="screen-board__grid">
        <aside className="screen-side">
          <div className="screen-join">
            <p className="screen-eyebrow">{t('screen.joinTitle')}</p>
            <div className="screen-join__qr">
              <QRCodeSVG
                value={joinUrl}
                size={188}
                level="M"
                marginSize={1}
                bgColor="#ffffff"
                fgColor="#0a2424"
                title={`${t('screen.joinTitle')}: ${joinUrl}`}
              />
            </div>
            <p className="screen-join__code-label">{t('screen.codeLabel')}</p>
            <p className="screen-join__code" aria-label={`${t('screen.codeLabel')}: ${room.code}`}>
              {room.code.split('').map((character, index) => (
                <span key={`${character}-${index}`}>{character}</span>
              ))}
            </p>
            <p className="screen-join__url">{displayUrl}</p>
          </div>

          <dl className="screen-stats">
            <div>
              <dt>{t('screen.participants')}</dt>
              <dd>{stats.participants}</dd>
            </div>
            <div>
              <dt>{t('screen.votes')}</dt>
              <dd>{stats.votesCast}</dd>
            </div>
          </dl>
        </aside>

        <section className="screen-main" aria-live="polite">
          {result.status !== 'ok' ? (
            <div className="screen-waiting">
              <span className="screen-waiting__icon" aria-hidden="true">
                <Icon name="shield" size={34} />
              </span>
              <p className="screen-eyebrow">{t('map.title')}</p>
              <h2>{t('screen.waitingTitle')}</h2>
              <p className="screen-waiting__text">
                {t('screen.waitingText', {
                  min: result.threshold.minVoters,
                  current: result.threshold.voters,
                  coverage: percent(result.coverage),
                })}
              </p>
              <div className="screen-waiting__meters">
                {[
                  {
                    label: t('consensus.checkVoters'),
                    value: `${result.threshold.voters} / ${result.threshold.minVoters}`,
                    ratio: result.threshold.voters / result.threshold.minVoters,
                  },
                  {
                    label: t('consensus.checkStatements'),
                    value: `${result.threshold.statements} / ${result.threshold.minStatements}`,
                    ratio: result.threshold.statements / result.threshold.minStatements,
                  },
                  {
                    label: t('consensus.checkCoverage'),
                    value: `${percent(result.coverage)}% / ${percent(result.threshold.minCoverage)}%`,
                    ratio: result.coverage / result.threshold.minCoverage,
                  },
                ].map((meter) => (
                  <div className="screen-meter" key={meter.label}>
                    <div className="screen-meter__top">
                      <span>{meter.label}</span>
                      <strong>{meter.value}</strong>
                    </div>
                    <div className="screen-meter__track">
                      <span style={{ width: `${Math.min(100, Math.max(0, meter.ratio * 100))}%` }} />
                    </div>
                  </div>
                ))}
              </div>
              <p className="screen-waiting__note">
                <Icon name="info" size={17} />
                {t('screen.honestNote')}
              </p>
            </div>
          ) : (
            <div className="screen-result">
              <div className="screen-map-card">
                <OpinionMap result={result} statements={statements} theme="dark" showTable={false} />
              </div>

              <div className="screen-bridges">
                <div className="screen-bridges__head">
                  <p className="screen-eyebrow">{t('screen.topBridges')}</p>
                  <span className="screen-bridges__meta">
                    {t('consensus.summaryMeta', {
                      participants: result.participantCount,
                      clusters: result.k,
                      coverage: percent(result.coverage),
                    })}
                  </span>
                </div>
                <ol className="screen-bridge-list">
                  {topBridges.map((item, index) => {
                    const color = clusterColor(index, true)
                    const strong = item.consensus
                    return (
                      <li key={item.statementId} className={`screen-bridge${strong ? ' screen-bridge--strong' : ''}`}>
                        <div className="screen-bridge__top">
                          <span className="screen-bridge__rank" style={{ backgroundColor: strong ? '#f3b45f' : 'rgba(244,239,227,.14)' }}>
                            {index + 1}
                          </span>
                          {strong ? (
                            <span className="screen-bridge__badge">
                              <Icon name="sparkles" size={14} />
                              {t('screen.strongBridge')}
                            </span>
                          ) : null}
                          <span className="screen-bridge__score">
                            <small>{t('consensus.bridgeScore')}</small>
                            <strong>{formatScore(item.bridgeScore)}</strong>
                          </span>
                        </div>
                        <p className="screen-bridge__text">{statementById.get(String(item.statementId)) ?? '—'}</p>
                        <div className="screen-bridge__approvals" aria-label={`${t('consensus.bridgeScore')} ${formatScore(item.bridgeScore)}`}>
                          {item.groupApprovals.map((approval, groupIndex) => (
                            <span className="screen-approval" key={groupIndex}>
                              <i style={{ backgroundColor: clusterColor(groupIndex, true) }} aria-hidden="true" />
                              {clusterLetter(groupIndex)} {percent(approval)}%
                            </span>
                          ))}
                        </div>
                        <span className="screen-bridge__bar" aria-hidden="true">
                          <span style={{ width: `${percent(item.bridgeScore)}%`, backgroundColor: strong ? '#f3b45f' : color }} />
                        </span>
                      </li>
                    )
                  })}
                </ol>
              </div>
            </div>
          )}
        </section>
      </div>

      <footer className="screen-board__foot">
        <span>{mode === 'demo' ? t('screen.demoNote') : t('footer.tagline')}</span>
        <span>{t('screen.honestNote')}</span>
      </footer>
    </div>
  )
}
