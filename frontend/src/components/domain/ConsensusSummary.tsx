import { useMemo, useState } from 'react'
import type { ConsensusResult } from '../../engine'
import { useI18n } from '../../i18n'
import { formatScore, percent } from '../../utils/format'
import { Icon } from '../ui/Icon'
import { StatementApprovalBars } from './StatementApprovalBars'

interface ConsensusSummaryProps {
  result: ConsensusResult
  statements: { id: string; text: string }[]
  onPickBridge?: (statementId: string, statementText: string) => void
  pickLabel?: string
  limit?: number
  defaultTab?: 'bridges' | 'divisive'
}

export function ConsensusSummary({
  result,
  statements,
  onPickBridge,
  pickLabel,
  limit,
  defaultTab = 'bridges',
}: ConsensusSummaryProps) {
  const { t } = useI18n()
  const [tab, setTab] = useState<'bridges' | 'divisive'>(defaultTab)
  const statementById = useMemo(() => new Map(statements.map((statement) => [String(statement.id), statement.text])), [statements])

  if (result.status === 'INSUFFICIENT_DATA') {
    const { threshold } = result
    const checks = [
      {
        key: 'voters',
        label: t('consensus.checkVoters'),
        value: `${threshold.voters}/${threshold.minVoters}`,
        ratio: threshold.voters / threshold.minVoters,
        done: threshold.voters >= threshold.minVoters,
      },
      {
        key: 'statements',
        label: t('consensus.checkStatements'),
        value: `${threshold.statements}/${threshold.minStatements}`,
        ratio: threshold.statements / threshold.minStatements,
        done: threshold.statements >= threshold.minStatements,
      },
      {
        key: 'coverage',
        label: t('consensus.checkCoverage'),
        value: `${percent(threshold.coverage)}% / ${percent(threshold.minCoverage)}%`,
        ratio: threshold.coverage / threshold.minCoverage,
        done: threshold.coverageNeeded <= 0.00005,
      },
    ]

    return (
      <section className="consensus-insufficient card card-pad" aria-live="polite">
        <div className="consensus-insufficient__head">
          <span className="consensus-insufficient__icon" aria-hidden="true">
            <Icon name="info" size={22} />
          </span>
          <div>
            <p className="eyebrow eyebrow--warm">{t('map.title')}</p>
            <h3>{t('consensus.insufficientTitle')}</h3>
          </div>
        </div>
        <p className="consensus-insufficient__lead">
          {t('consensus.insufficientVoters', {
            min: threshold.minVoters,
            current: threshold.voters,
          })}
        </p>
        <ul className="threshold-list">
          {checks.map((check) => (
            <li key={check.key} className={`threshold-item${check.done ? ' is-done' : ''}`}>
              <div className="threshold-item__top">
                <span className="threshold-item__label">
                  <span className="threshold-item__mark" aria-hidden="true">
                    <Icon name={check.done ? 'check' : 'clock'} size={14} />
                  </span>
                  {check.label}
                </span>
                <span className="threshold-item__value">{check.value}</span>
              </div>
              <div className="threshold-item__track" aria-hidden="true">
                <span style={{ width: `${Math.min(100, Math.max(0, check.ratio * 100))}%` }} />
              </div>
            </li>
          ))}
        </ul>
        <p className="consensus-insufficient__note">
          <Icon name="shield" size={17} />
          <span>{t('consensus.honestNote')}</span>
        </p>
      </section>
    )
  }

  const active = tab === 'bridges' ? result.bridges : result.divisive
  const visible = limit ? active.slice(0, limit) : active
  const lead = tab === 'bridges' ? t('consensus.bridgesLead') : t('consensus.divisiveLead')
  const empty = tab === 'bridges' ? t('consensus.emptyBridges') : t('consensus.emptyDivisive')

  return (
    <section className="consensus">
      <div className="consensus__head">
        <div>
          <p className="eyebrow">{t('consensus.tabBridges')}</p>
          <p className="consensus__meta">
            {t('consensus.summaryMeta', {
              participants: result.participantCount,
              clusters: result.k,
              coverage: percent(result.coverage),
            })}
          </p>
        </div>
        <div className="seg-tabs" role="group" aria-label={t('map.title')}>
          <button
            type="button"
            className={`seg-tabs__btn${tab === 'bridges' ? ' is-active' : ''}`}
            aria-pressed={tab === 'bridges'}
            onClick={() => setTab('bridges')}
          >
            <Icon name="sparkles" size={16} />
            {t('consensus.tabBridges')}
            <span className="seg-tabs__count">{result.bridges.length}</span>
          </button>
          <button
            type="button"
            className={`seg-tabs__btn${tab === 'divisive' ? ' is-active' : ''}`}
            aria-pressed={tab === 'divisive'}
            onClick={() => setTab('divisive')}
          >
            <Icon name="trending" size={16} />
            {t('consensus.tabDivisive')}
            <span className="seg-tabs__count">{result.divisive.length}</span>
          </button>
        </div>
      </div>

      {result.k === 1 ? (
        <p className="consensus__single-note">
          <Icon name="info" size={17} />
          <span>{t('consensus.singleCluster')}</span>
        </p>
      ) : null}

      <p className="consensus__lead">{lead}</p>

      {visible.length === 0 ? (
        <div className="empty-state empty-state--compact">
          <p>{empty}</p>
        </div>
      ) : (
        <ol className="bridge-list">
          {visible.map((item, index) => {
            const text = statementById.get(String(item.statementId)) ?? '—'
            const strong = tab === 'bridges' && item.consensus
            return (
              <li key={`${tab}-${item.statementId}`} className={`bridge-card card${strong ? ' bridge-card--strong' : ''}`}>
                <div className="bridge-card__rank" aria-hidden="true">
                  {String(index + 1).padStart(2, '0')}
                </div>
                <div className="bridge-card__main">
                  <div className="bridge-card__title-row">
                    <p className="bridge-card__text">{text}</p>
                    {strong ? (
                      <span className="badge badge--success bridge-card__badge">
                        <Icon name="sparkles" size={13} />
                        {t('consensus.consensusBadge')}
                      </span>
                    ) : null}
                  </div>
                  <StatementApprovalBars approvals={item.groupApprovals} />
                  <p className="bridge-card__counts">
                    {t('consensus.countsLabel', { agree: item.agreeCount, total: item.totalCount })}
                  </p>
                </div>
                <div className="bridge-card__side">
                  <div className="bridge-card__score">
                    <span className="bridge-card__score-label">
                      {tab === 'bridges' ? t('consensus.bridgeScore') : t('consensus.divisiveScore')}
                    </span>
                    <strong>{formatScore(tab === 'bridges' ? item.bridgeScore : item.divisiveScore)}</strong>
                    {tab === 'divisive' ? (
                      <span className="bridge-card__score-sub">
                        {t('consensus.bridgeScore')} {formatScore(item.bridgeScore)}
                      </span>
                    ) : null}
                  </div>
                  {onPickBridge && tab === 'bridges' ? (
                    <button type="button" className="btn btn-secondary btn-sm bridge-card__action" onClick={() => onPickBridge(String(item.statementId), text)}>
                      <Icon name="flag" size={15} />
                      {pickLabel ?? t('consensus.makePromise')}
                    </button>
                  ) : null}
                </div>
              </li>
            )
          })}
        </ol>
      )}
    </section>
  )
}
