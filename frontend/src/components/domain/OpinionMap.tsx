import { useId, useMemo, useState } from 'react'
import type { ConsensusResult } from '../../engine'
import { useI18n } from '../../i18n'
import { clamp, clusterColor, clusterLetter, clusterShape } from '../../utils/cluster'
import { formatScore, percent } from '../../utils/format'

interface OpinionMapProps {
  result: ConsensusResult
  statements: { id: string; text: string }[]
  theme?: 'light' | 'dark'
  showTable?: boolean
}

const VIEW_W = 560
const VIEW_H = 380
const PAD = 54

type Coord = [number, number]

interface Plotted {
  voterId: string
  cluster: number
  x: number
  y: number
  baseX: number
  baseY: number
}

function cross(o: Coord, a: Coord, b: Coord): number {
  return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
}

function convexHull(points: Coord[]): Coord[] {
  const sorted = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1])
  if (sorted.length <= 2) return sorted
  const lower: Coord[] = []
  for (const point of sorted) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], point) <= 0) lower.pop()
    lower.push(point)
  }
  const upper: Coord[] = []
  for (let i = sorted.length - 1; i >= 0; i--) {
    const point = sorted[i]
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], point) <= 0) upper.pop()
    upper.push(point)
  }
  lower.pop()
  upper.pop()
  return [...lower, ...upper]
}

function smoothClosedPath(points: Coord[]): string {
  if (points.length === 0) return ''
  if (points.length === 1) {
    const [x, y] = points[0]
    return `M ${x - 30} ${y} a 30 30 0 1 0 60 0 a 30 30 0 1 0 -60 0 Z`
  }
  const midpoint = (a: Coord, b: Coord): Coord => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
  const first = midpoint(points[points.length - 1], points[0])
  let path = `M ${first[0].toFixed(2)} ${first[1].toFixed(2)}`
  for (let i = 0; i < points.length; i++) {
    const current = points[i]
    const next = points[(i + 1) % points.length]
    const mid = midpoint(current, next)
    path += ` Q ${current[0].toFixed(2)} ${current[1].toFixed(2)} ${mid[0].toFixed(2)} ${mid[1].toFixed(2)}`
  }
  return `${path} Z`
}

function plotPoints(result: ConsensusResult): { plotted: Plotted[]; regionFor: (cluster: number) => string } {
  const raw = result.points
  if (raw.length === 0) return { plotted: [], regionFor: () => '' }

  let minX = Infinity
  let maxX = -Infinity
  let minY = Infinity
  let maxY = -Infinity
  for (const point of raw) {
    minX = Math.min(minX, point.x)
    maxX = Math.max(maxX, point.x)
    minY = Math.min(minY, point.y)
    maxY = Math.max(maxY, point.y)
  }
  const spanX = maxX - minX
  const spanY = maxY - minY
  const usableW = VIEW_W - PAD * 2
  const usableH = VIEW_H - PAD * 2
  const candidates: number[] = []
  if (spanX > 1e-9) candidates.push(usableW / spanX)
  if (spanY > 1e-9) candidates.push(usableH / spanY)
  const scale = candidates.length > 0 ? Math.min(...candidates) : 0
  const midX = (minX + maxX) / 2
  const midY = (minY + maxY) / 2
  const allSame = spanX < 1e-9 && spanY < 1e-9

  const initial = raw.map((point) => ({
    voterId: point.voterId,
    cluster: point.cluster,
    baseX: VIEW_W / 2 + (point.x - midX) * scale,
    baseY: VIEW_H / 2 - (point.y - midY) * scale,
  }))

  // Spread overlapping points deterministically so unanimous rooms still render a visible cloud.
  const buckets = new Map<string, number>()
  const plotted: Plotted[] = initial.map((point) => {
    const key = `${Math.round(point.baseX)}:${Math.round(point.baseY)}`
    const bucketIndex = buckets.get(key) ?? 0
    buckets.set(key, bucketIndex + 1)
    const angle = bucketIndex * 2.399963
    const radius = allSame ? 10 + Math.sqrt(bucketIndex) * 8.2 : bucketIndex === 0 ? 0 : 4.5 + Math.sqrt(bucketIndex) * 3.6
    const x = clamp(point.baseX + Math.cos(angle) * radius, 14, VIEW_W - 14)
    const y = clamp(point.baseY + Math.sin(angle) * radius, 14, VIEW_H - 14)
    return { ...point, x, y }
  })

  // Re-centre the unanimous cloud so the viewer pin still sits inside the card.
  if (allSame) {
    let meanX = 0
    let meanY = 0
    for (const point of plotted) {
      meanX += point.x
      meanY += point.y
    }
    meanX /= plotted.length
    meanY /= plotted.length
    const shiftX = VIEW_W / 2 - meanX
    const shiftY = VIEW_H / 2 - meanY
    for (const point of plotted) {
      point.x = clamp(point.x + shiftX, 14, VIEW_W - 14)
      point.y = clamp(point.y + shiftY, 14, VIEW_H - 14)
    }
  }

  const regionFor = (cluster: number): string => {
    const members = plotted.filter((point) => point.cluster === cluster)
    if (members.length === 0) return ''
    const coords: Coord[] = members.map((point) => [point.x, point.y])
    const cx = coords.reduce((sum, point) => sum + point[0], 0) / coords.length
    const cy = coords.reduce((sum, point) => sum + point[1], 0) / coords.length
    const hull = convexHull(coords)
    if (hull.length >= 3) {
      const padded = hull.map(([x, y]) => {
        const dx = x - cx
        const dy = y - cy
        const length = Math.hypot(dx, dy) || 1
        return [x + (dx / length) * 26, y + (dy / length) * 26] as Coord
      })
      return smoothClosedPath(padded)
    }
    const maxDistance = coords.reduce((furthest, point) => Math.max(furthest, Math.hypot(point[0] - cx, point[1] - cy)), 0)
    const radius = Math.max(40, maxDistance + 34)
    return `M ${cx - radius} ${cy} a ${radius} ${radius} 0 1 0 ${radius * 2} 0 a ${radius} ${radius} 0 1 0 ${-radius * 2} 0 Z`
  }

  return { plotted, regionFor }
}

export function OpinionMap({ result, statements, theme = 'light', showTable = true }: OpinionMapProps) {
  const { t } = useI18n()
  const [selected, setSelected] = useState<number | null>(null)
  const baseId = useId()
  const titleId = `${baseId}-title`
  const descId = `${baseId}-desc`
  const dark = theme === 'dark'

  const { plotted, regionFor } = useMemo(() => plotPoints(result), [result])
  const activeCluster = selected !== null && selected >= 0 && selected < result.k ? selected : null

  const statementById = useMemo(() => new Map(statements.map((statement) => [String(statement.id), statement.text])), [statements])
  const topBridge = result.bridges[0] ?? null

  if (result.status !== 'ok' || plotted.length === 0) return null

  const toggleCluster = (cluster: number) => setSelected((current) => (current === cluster ? null : cluster))
  const foreground = dark ? '#f4efe3' : '#182229'
  const pointStroke = dark ? '#0b2426' : '#fffdf8'

  return (
    <div className={`opinion-map${dark ? ' opinion-map--dark' : ''}`}>
      <div className="opinion-map__canvas">
        <svg
          className="opinion-map__svg"
          viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
          role="img"
          aria-labelledby={titleId}
          aria-describedby={descId}
        >
          <title id={titleId}>{t('map.title')}</title>
          <desc id={descId}>{t('map.desc')}</desc>

          {result.clusters.map((cluster) => {
            const color = clusterColor(cluster.id, dark)
            const isActive = activeCluster === cluster.id
            const dimmed = activeCluster !== null && !isActive
            const members = plotted.filter((point) => point.cluster === cluster.id)
            if (members.length === 0) return null
            return (
              <g key={cluster.id} className="map-region-group">
                <path
                  d={regionFor(cluster.id)}
                  fill={color}
                  fillOpacity={dimmed ? 0.04 : isActive ? 0.2 : 0.11}
                  stroke={color}
                  strokeOpacity={dimmed ? 0.25 : isActive ? 0.85 : 0.48}
                  strokeWidth={isActive ? 2.2 : 1.4}
                  strokeDasharray={clusterShape(cluster.id) === 'triangle' ? '3 5' : clusterShape(cluster.id) === 'square' ? '8 5' : undefined}
                />
              </g>
            )
          })}

          {result.clusters.map((cluster) => {
            const color = clusterColor(cluster.id, dark)
            const members = plotted.filter((point) => point.cluster === cluster.id)
            if (members.length === 0) return null
            const cx = clamp(members.reduce((sum, point) => sum + point.x, 0) / members.length, 22, VIEW_W - 22)
            const cy = clamp(members.reduce((sum, point) => sum + point.y, 0) / members.length, 22, VIEW_H - 22)
            const dimmed = activeCluster !== null && activeCluster !== cluster.id
            return (
              <g key={`label-${cluster.id}`} className="map-cluster-tag" opacity={dimmed ? 0.35 : 1} pointerEvents="none">
                <circle cx={cx} cy={cy} r={13} fill={color} stroke={dark ? '#0b2426' : '#fffdf8'} strokeWidth="2" />
                <text x={cx} y={cy + 4.3} textAnchor="middle" fontSize="12" fontWeight="800" fill="#ffffff" fontFamily="var(--font-sans)">
                  {clusterLetter(cluster.id)}
                </text>
              </g>
            )
          })}

          <g className="map-dots">
            {plotted.map((point) => {
              const color = clusterColor(point.cluster, dark)
              const shape = clusterShape(point.cluster)
              const dimmed = activeCluster !== null && activeCluster !== point.cluster
              const isViewer = result.viewer?.voterId === point.voterId
              const opacity = dimmed ? 0.18 : isViewer ? 1 : 0.86
              return (
                <g
                  key={point.voterId}
                  className="map-dot"
                  style={{ color, opacity }}
                  onClick={() => toggleCluster(point.cluster)}
                >
                  {shape === 'circle' ? (
                    <circle cx={point.x} cy={point.y} r={isViewer ? 5 : 4.2} fill="currentColor" stroke={pointStroke} strokeWidth="1.4" />
                  ) : shape === 'square' ? (
                    <rect x={point.x - 4.4} y={point.y - 4.4} width="8.8" height="8.8" rx="1.6" fill="currentColor" stroke={pointStroke} strokeWidth="1.4" />
                  ) : (
                    <path
                      d={`M ${point.x} ${point.y - 5.4} L ${point.x + 5} ${point.y + 4} L ${point.x - 5} ${point.y + 4} Z`}
                      fill="currentColor"
                      stroke={pointStroke}
                      strokeWidth="1.4"
                      strokeLinejoin="round"
                    />
                  )}
                </g>
              )
            })}
          </g>

          {result.viewer
            ? (() => {
                const viewerPoint = plotted.find((point) => point.voterId === result.viewer?.voterId)
                if (!viewerPoint) return null
                const label = t('map.you')
                const pillW = Math.max(84, label.length * 7.2 + 22)
                const pillX = clamp(viewerPoint.x - pillW / 2, 8, VIEW_W - pillW - 8)
                const above = viewerPoint.y > 72
                const pillY = above ? viewerPoint.y - 48 : viewerPoint.y + 22
                const viewerColor = clusterColor(viewerPoint.cluster, dark)
                return (
                  <g className="map-viewer" pointerEvents="none">
                    <circle cx={viewerPoint.x} cy={viewerPoint.y} r="15" fill="none" stroke={viewerColor} strokeWidth="2" opacity="0.35" className="map-viewer__pulse" />
                    <circle cx={viewerPoint.x} cy={viewerPoint.y} r="10.5" fill="none" stroke={foreground} strokeWidth="2.4" />
                    <line x1={viewerPoint.x} y1={above ? pillY + 25 : pillY} x2={viewerPoint.x} y2={above ? viewerPoint.y - 11 : viewerPoint.y + 11} stroke={foreground} strokeWidth="1.6" />
                    <rect className="map-viewer__pill" x={pillX} y={pillY} width={pillW} height="25" rx="12.5" fill={foreground} />
                    <text x={pillX + pillW / 2} y={pillY + 16.6} textAnchor="middle" fontSize="11.5" fontWeight="800" fill={dark ? '#10282a' : '#fffdf8'} fontFamily="var(--font-sans)">
                      {label}
                    </text>
                  </g>
                )
              })()
            : null}
        </svg>
        <p className="opinion-map__hint">{t('map.clusterTapHint')}</p>
      </div>

      <aside className="opinion-map__side">
        <h3 className="opinion-map__side-title">{t('map.legendTitle')}</h3>
        <div className="map-legend" role="group" aria-label={t('map.legendTitle')}>
          {result.clusters.map((cluster) => {
            const color = clusterColor(cluster.id, dark)
            const isActive = activeCluster === cluster.id
            return (
              <button
                key={cluster.id}
                type="button"
                className={`map-legend__item${isActive ? ' is-active' : ''}`}
                aria-pressed={isActive}
                onClick={() => toggleCluster(cluster.id)}
              >
                <span className={`cluster-swatch cluster-swatch--${clusterShape(cluster.id)}`} style={{ backgroundColor: color }} aria-hidden="true" />
                <span className="map-legend__label">{t('cluster.name', { letter: clusterLetter(cluster.id) })}</span>
                <span className="map-legend__count">{cluster.size}</span>
              </button>
            )
          })}
          {result.viewer ? (
            <div className="map-legend__viewer">
              <span className="map-legend__pin" aria-hidden="true" />
              <span>{t('map.you')}</span>
            </div>
          ) : null}
        </div>

        {activeCluster !== null ? (
          <div className="map-detail">
            <div className="map-detail__head">
              <span className="cluster-swatch cluster-swatch--lg" style={{ backgroundColor: clusterColor(activeCluster, dark) }} aria-hidden="true" />
              <div>
                <strong>{t('cluster.name', { letter: clusterLetter(activeCluster) })}</strong>
                <span>{t('map.clusterSize', { count: result.clusters[activeCluster]?.size ?? 0 })}</span>
              </div>
            </div>
            {topBridge && topBridge.groupApprovals[activeCluster] !== undefined ? (
              <div className="map-detail__stat">
                <span className="map-detail__stat-label">{t('map.viewerTopBridge', { pct: percent(topBridge.groupApprovals[activeCluster]) })}</span>
                <span className="map-detail__bar" aria-hidden="true">
                  <span style={{ width: `${percent(topBridge.groupApprovals[activeCluster])}%`, backgroundColor: clusterColor(activeCluster, dark) }} />
                </span>
                <span className="map-detail__statement">“{statementById.get(String(topBridge.statementId)) ?? ''}”</span>
              </div>
            ) : null}
          </div>
        ) : (
          <div className="map-side-note">
            <span aria-hidden="true">{formatScore(result.silhouette)}</span>
            <p>{t('consensus.summaryMeta', { participants: result.participantCount, clusters: result.k, coverage: percent(result.coverage) })}</p>
          </div>
        )}
      </aside>

      {showTable ? (
        <details className="map-table">
          <summary>{t('map.tableView')}</summary>
          <div className="map-table__grid">
            <div>
              <table>
                <caption className="sr-only">{t('map.legendTitle')}</caption>
                <thead>
                  <tr>
                    <th scope="col">{t('map.tableCluster')}</th>
                    <th scope="col">{t('map.tablePeople')}</th>
                  </tr>
                </thead>
                <tbody>
                  {result.clusters.map((cluster) => (
                    <tr key={cluster.id}>
                      <th scope="row">
                        {t('cluster.name', { letter: clusterLetter(cluster.id) })}
                      </th>
                      <td>{cluster.size}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="map-table__scroll">
              <table>
                <caption className="sr-only">{t('map.tablePoint')}</caption>
                <thead>
                  <tr>
                    <th scope="col">{t('map.tablePoint')}</th>
                    <th scope="col">{t('map.tableCluster')}</th>
                    <th scope="col">{t('map.tablePosition')}</th>
                  </tr>
                </thead>
                <tbody>
                  {result.points.map((point, index) => (
                    <tr key={point.voterId} className={result.viewer?.voterId === point.voterId ? 'is-viewer' : undefined}>
                      <td>
                        V{index + 1}
                        {result.viewer?.voterId === point.voterId ? ` · ${t('map.tableViewer')}` : ''}
                      </td>
                      <td>{clusterLetter(point.cluster)}</td>
                      <td>
                        {point.x.toFixed(2)}, {point.y.toFixed(2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </details>
      ) : null}
    </div>
  )
}
