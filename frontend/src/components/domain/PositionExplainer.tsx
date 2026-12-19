import type { ReactNode } from 'react'
import type { ConsensusResult } from '../../engine'
import { useI18n } from '../../i18n'
import { clusterColor, clusterLetter } from '../../utils/cluster'
import { formatScore } from '../../utils/format'
import { Icon } from '../ui/Icon'
import { StatementApprovalBars } from './StatementApprovalBars'

interface PositionExplainerProps {
  result: ConsensusResult
  statements: { id: string; text: string }[]
  myVotes: Record<string, number>
}

const MIN_VIEWER_VOTES = 5

export function PositionExplainer({ result, statements, myVotes }: PositionExplainerProps) {
  const { t } = useI18n()
  const statementById = new Map(statements.map((statement) => [String(statement.id), statement.text]))
  const voteCount = Object.keys(myVotes).length

  let body: ReactNode
  let hint: string | null = null

  if (result.status !== 'ok') {
    hint = t('position.needMap')
  } else if (!result.viewer) {
    hint = t('position.noViewer')
  } else if (result.k < 2) {
    hint = t('position.singleCluster')
  } else if (voteCount < MIN_VIEWER_VOTES) {
    hint = t('position.needVotes', { min: MIN_VIEWER_VOTES, count: voteCount })
  } else {
    const viewerCluster = result.viewer.cluster
    const rows = result.statements
      .map((item) => {
        const own = item.groupApprovals[viewerCluster] ?? 0
        const others = item.groupApprovals.filter((_, index) => index !== viewerCluster)
        const otherAverage = others.length > 0 ? others.reduce((sum, value) => sum + value, 0) / others.length : 0
        return { item, gap: Math.abs(own - otherAverage), otherAverage }
      })
      .sort((a, b) => b.gap - a.gap || a.item.index - b.item.index)
      .slice(0, 3)

    const clusterInfo = result.clusters[viewerCluster]

    body = (
      <>
        <p className="position-explainer__lead">
          {t('position.lead', {
            group: t('cluster.name', { letter: clusterLetter(viewerCluster) }),
            size: clusterInfo?.size ?? 0,
          })}
        </p>
        <ol className="position-list">
          {rows.map(({ item, gap, otherAverage }, index) => {
            const value = myVotes[String(item.statementId)]
            const answer =
              value === 1
                ? t('position.answerAgree')
                : value === -1
                  ? t('position.answerDisagree')
                  : value === 0
                    ? t('position.answerSkip')
                    : t('position.answerNone')
            const answerClass = value === 1 ? 'agree' : value === -1 ? 'disagree' : value === 0 ? 'skip' : 'none'
            return (
              <li key={item.statementId} className="position-row">
                <div className="position-row__top">
                  <span className="position-row__rank" aria-hidden="true">
                    {index + 1}
                  </span>
                  <p className="position-row__text">{statementById.get(String(item.statementId)) ?? '—'}</p>
                </div>
                <StatementApprovalBars approvals={item.groupApprovals} />
                <div className="position-row__meta">
                  <span className={`answer-chip answer-chip--${answerClass}`}>
                    <span className="answer-chip__label">{t('position.yourAnswer')}:</span> {answer}
                  </span>
                  <span className="position-row__gap">{t('position.gapNote', { gap: Math.round(gap * 100) })}</span>
                </div>
                <div className="position-row__compare">
                  <span>
                    {t('cluster.name', { letter: clusterLetter(viewerCluster) })}: <strong>{formatScore(item.groupApprovals[viewerCluster] ?? 0)}</strong>
                  </span>
                  <span>
                    {t('position.otherGroups', { value: formatScore(otherAverage) })}
                  </span>
                </div>
              </li>
            )
          })}
        </ol>
        <p className="position-explainer__foot">
          <Icon name="info" size={16} />
          {t('position.countNote', { count: voteCount })}
        </p>
      </>
    )
  }

  return (
    <section className="position-explainer card card-pad" aria-labelledby="position-explainer-title">
      <div className="position-explainer__head">
        <span className="position-explainer__icon" aria-hidden="true">
          <Icon name="pin" size={22} />
        </span>
        <div>
          <p className="eyebrow">{t('map.title')}</p>
          <h3 id="position-explainer-title">{t('position.title')}</h3>
        </div>
      </div>
      {hint ? <p className="position-explainer__hint">{hint}</p> : body}
      {!hint ? null : (
        <div className="position-explainer__illustration" aria-hidden="true">
          <span style={{ backgroundColor: clusterColor(0) }} />
          <span style={{ backgroundColor: clusterColor(1) }} />
          <span style={{ backgroundColor: clusterColor(2) }} />
        </div>
      )}
    </section>
  )
}
