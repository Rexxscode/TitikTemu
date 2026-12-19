import { clusterColor, clusterLetter, clusterShape } from '../../utils/cluster'
import { percent } from '../../utils/format'

interface StatementApprovalBarsProps {
  approvals: number[]
  dark?: boolean
  label?: string
}

export function StatementApprovalBars({ approvals, dark = false, label }: StatementApprovalBarsProps) {
  const readable =
    label ??
    approvals
      .map((approval, index) => `${clusterLetter(index)} ${percent(approval)}%`)
      .join(', ')

  return (
    <div className="approval-bars" role="img" aria-label={readable}>
      {approvals.map((approval, index) => (
        <div className="approval-bars__row" key={index} aria-hidden="true">
          <span className="approval-bars__group">
            <span
              className={`cluster-swatch cluster-swatch--sm cluster-swatch--${clusterShape(index)}`}
              style={{ backgroundColor: clusterColor(index, dark) }}
            />
            {clusterLetter(index)}
          </span>
          <span className="approval-bars__track">
            <span
              className="approval-bars__fill"
              style={{ width: `${percent(approval)}%`, backgroundColor: clusterColor(index, dark) }}
            />
          </span>
          <span className="approval-bars__value">{percent(approval)}%</span>
        </div>
      ))}
    </div>
  )
}
