import { useState, type FormEvent, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useI18n, type TranslationKey } from '../i18n'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { Icon, type IconName } from '../components/ui/Icon'
import { isValidCode, normalizeCode } from '../utils/format'

const TRUST: { icon: IconName; title: TranslationKey; text: TranslationKey }[] = [
  { icon: 'shield', title: 'home.trust1Title', text: 'home.trust1Text' },
  { icon: 'trending', title: 'home.trust2Title', text: 'home.trust2Text' },
  { icon: 'sparkles', title: 'home.trust3Title', text: 'home.trust3Text' },
]

const PROBLEMS: { icon: IconName; title: TranslationKey; text: TranslationKey }[] = [
  { icon: 'users', title: 'home.problem1Title', text: 'home.problem1Text' },
  { icon: 'flag', title: 'home.problem2Title', text: 'home.problem2Text' },
  { icon: 'book', title: 'home.problem3Title', text: 'home.problem3Text' },
]

const STEPS: { title: TranslationKey; text: TranslationKey; icon: IconName }[] = [
  { title: 'home.step1Title', text: 'home.step1Text', icon: 'qr' },
  { title: 'home.step2Title', text: 'home.step2Text', icon: 'list' },
  { title: 'home.step3Title', text: 'home.step3Text', icon: 'map' },
  { title: 'home.step4Title', text: 'home.step4Text', icon: 'flag' },
]

interface ArtDot {
  x: number
  y: number
  shape: 'circle' | 'square' | 'triangle'
}

const ART_CLUSTERS: { color: string; dots: ArtDot[] }[] = [
  {
    color: '#0072b2',
    dots: [
      { x: 86, y: 196, shape: 'circle' },
      { x: 112, y: 160, shape: 'circle' },
      { x: 134, y: 204, shape: 'circle' },
      { x: 100, y: 234, shape: 'circle' },
      { x: 150, y: 172, shape: 'circle' },
      { x: 66, y: 226, shape: 'circle' },
      { x: 128, y: 242, shape: 'circle' },
      { x: 160, y: 222, shape: 'circle' },
      { x: 88, y: 132, shape: 'circle' },
      { x: 152, y: 132, shape: 'circle' },
    ],
  },
  {
    color: '#d55e00',
    dots: [
      { x: 408, y: 142, shape: 'circle' },
      { x: 380, y: 170, shape: 'circle' },
      { x: 432, y: 178, shape: 'circle' },
      { x: 372, y: 122, shape: 'circle' },
      { x: 450, y: 136, shape: 'circle' },
      { x: 406, y: 196, shape: 'circle' },
      { x: 356, y: 158, shape: 'circle' },
      { x: 442, y: 200, shape: 'circle' },
      { x: 392, y: 96, shape: 'circle' },
    ],
  },
  {
    color: '#009e73',
    dots: [
      { x: 352, y: 356, shape: 'circle' },
      { x: 380, y: 330, shape: 'circle' },
      { x: 410, y: 352, shape: 'circle' },
      { x: 368, y: 390, shape: 'circle' },
      { x: 432, y: 382, shape: 'circle' },
      { x: 444, y: 334, shape: 'circle' },
      { x: 398, y: 406, shape: 'circle' },
    ],
  },
]

function ArtDotShape({ dot, color }: { dot: ArtDot; color: string }) {
  if (dot.shape === 'square') {
    return <rect x={dot.x - 4} y={dot.y - 4} width="8" height="8" rx="1.5" fill={color} />
  }
  if (dot.shape === 'triangle') {
    return <path d={`M ${dot.x} ${dot.y - 6} L ${dot.x + 5.5} ${dot.y + 4.5} L ${dot.x - 5.5} ${dot.y + 4.5} Z`} fill={color} />
  }
  return <circle cx={dot.x} cy={dot.y} r="4.5" fill={color} />
}

function HeroArt() {
  const { t } = useI18n()
  const chips: { className: string; content: ReactNode }[] = [
    {
      className: 'hero-art__chip hero-art__chip--group-a',
      content: (
        <>
          <span className="cluster-swatch cluster-swatch--circle" style={{ backgroundColor: '#0072b2' }} />
          <span>{t('cluster.name', { letter: 'A' })}</span>
        </>
      ),
    },
    {
      className: 'hero-art__chip hero-art__chip--group-b',
      content: (
        <>
          <span className="cluster-swatch cluster-swatch--square" style={{ backgroundColor: '#d55e00' }} />
          <span>{t('cluster.name', { letter: 'B' })}</span>
        </>
      ),
    },
    {
      className: 'hero-art__chip hero-art__chip--group-c',
      content: (
        <>
          <span className="cluster-swatch cluster-swatch--triangle" style={{ backgroundColor: '#009e73' }} />
          <span>{t('cluster.name', { letter: 'C' })}</span>
        </>
      ),
    },
  ]

  return (
    <div className="hero-art" role="img" aria-label={t('home.illustrationAlt')}>
      <div className="hero-art__backdrop" aria-hidden="true" />
      <div className="hero-art__inner" aria-hidden="true">
        <svg className="hero-art__svg" viewBox="0 0 520 480" focusable="false">
          <path className="hero-art__ring" d="M 52 292 C 110 80, 400 40, 466 246 C 505 390, 300 468, 150 430" />
          <path className="hero-art__curve hero-art__curve--one" d="M 156 200 C 205 198, 214 230, 248 238" />
          <path className="hero-art__curve hero-art__curve--two" d="M 362 164 C 326 176, 316 208, 276 228" />
          <path className="hero-art__curve hero-art__curve--three" d="M 364 350 C 326 328, 308 288, 280 258" />
          {ART_CLUSTERS.map((cluster) =>
            cluster.dots.map((dot, index) => (
              <g key={`${cluster.color}-${index}`} opacity="0.9">
                <ArtDotShape dot={dot} color={cluster.color} />
              </g>
            )),
          )}
        </svg>

        {chips.map((chip) => (
          <span key={chip.className} className={chip.className}>
            {chip.content}
          </span>
        ))}

        <div className="hero-art__bridge">
          <span className="hero-art__bridge-dot" />
          <span className="hero-art__bridge-label">{t('home.illustrationLabel')}</span>
          <strong className="hero-art__bridge-text">{t('consensus.consensusBadge')}</strong>
          <span className="hero-art__bridge-sub">
            <Icon name="check" size={15} />
            {t('home.illustrationSub')}
          </span>
        </div>

        <div className="hero-art__score">
          <span>{t('consensus.bridgeScore')}</span>
          <strong>0.86</strong>
        </div>
      </div>
    </div>
  )
}

export function HomePage() {
  useDocumentTitle('')
  const { t } = useI18n()
  const navigate = useNavigate()
  const [code, setCode] = useState('')
  const [codeError, setCodeError] = useState(false)

  const submitJoin = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const normalized = normalizeCode(code)
    if (!isValidCode(normalized)) {
      setCodeError(true)
      return
    }
    navigate(`/r/${normalized}`)
  }

  return (
    <div className="home">
      <section className="hero">
        <div className="container hero__grid">
          <div className="hero__copy">
            <p className="eyebrow">{t('home.eyebrow')}</p>
            <h1 className="hero__title">
              <span>{t('home.titleLine1')}</span>
              <em>{t('home.titleLine2')}</em>
            </h1>
            <p className="hero__lead">{t('home.lead')}</p>

            <form className="join-box" onSubmit={submitJoin} noValidate>
              <label className="join-box__label" htmlFor="home-room-code">
                {t('home.joinTitle')}
              </label>
              <div className="join-box__row">
                <input
                  id="home-room-code"
                  className={`input join-box__input${codeError ? ' has-error' : ''}`}
                  value={code}
                  onChange={(event) => {
                    setCode(normalizeCode(event.target.value))
                    setCodeError(false)
                  }}
                  placeholder={t('home.joinPlaceholder')}
                  maxLength={6}
                  autoComplete="off"
                  autoCapitalize="characters"
                  spellCheck={false}
                  aria-label={t('home.joinLabel')}
                  aria-invalid={codeError}
                  aria-describedby={codeError ? 'home-room-code-error' : undefined}
                />
                <button type="submit" className="btn btn-primary">
                  {t('home.joinButton')}
                  <Icon name="arrow-right" size={17} />
                </button>
              </div>
              {codeError ? (
                <p id="home-room-code-error" className="field-error" role="alert">
                  {t('home.joinError')}
                </p>
              ) : null}
            </form>

            <div className="hero__ctas">
              <Link to="/buat" className="btn btn-accent btn-lg">
                {t('home.ctaCreate')}
                <Icon name="arrow-right" size={18} />
              </Link>
              <Link to="/demo" className="btn btn-secondary btn-lg">
                <Icon name="play" size={16} />
                {t('home.ctaDemo')}
              </Link>
            </div>
            <p className="hero__note">
              <Icon name="sparkles" size={15} />
              {t('home.heroNote')}
            </p>
          </div>

          <div className="hero__art-wrap">
            <HeroArt />
          </div>
        </div>

        <div className="container">
          <ul className="trust-strip">
            {TRUST.map((item) => (
              <li key={item.title} className="trust-strip__item">
                <span className="trust-strip__icon" aria-hidden="true">
                  <Icon name={item.icon} size={20} />
                </span>
                <div>
                  <strong>{t(item.title)}</strong>
                  <p>{t(item.text)}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="section problem-section">
        <div className="container">
          <div className="section-heading section-heading--split">
            <div>
              <p className="eyebrow">{t('home.problemEyebrow')}</p>
              <h2>{t('home.problemTitle')}</h2>
            </div>
            <p className="section-heading__aside">{t('home.bridgePoint3')}</p>
          </div>
          <div className="problem-grid">
            {PROBLEMS.map((item, index) => (
              <article key={item.title} className={`problem-card card problem-card--${index + 1}`}>
                <div className="problem-card__top">
                  <span className="problem-card__num">0{index + 1}</span>
                  <span className="problem-card__icon" aria-hidden="true">
                    <Icon name={item.icon} size={22} />
                  </span>
                </div>
                <h3>{t(item.title)}</h3>
                <p>{t(item.text)}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section section--tint how-section">
        <div className="container">
          <div className="section-heading section-heading--center">
            <p className="eyebrow">{t('home.howEyebrow')}</p>
            <h2>{t('home.howTitle')}</h2>
          </div>
          <ol className="steps-grid">
            {STEPS.map((step, index) => (
              <li key={step.title} className="step-card">
                <div className="step-card__top">
                  <span className="step-card__num">{index + 1}</span>
                  <span className="step-card__icon" aria-hidden="true">
                    <Icon name={step.icon} size={21} />
                  </span>
                </div>
                <h3>{t(step.title)}</h3>
                <p>{t(step.text)}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="section bridge-section">
        <div className="container bridge-section__grid">
          <div className="bridge-section__copy">
            <p className="eyebrow eyebrow--light">{t('home.bridgeEyebrow')}</p>
            <h2>{t('home.bridgeTitle')}</h2>
            <p className="bridge-section__lead">{t('home.bridgeLead')}</p>
            <ul className="bridge-points">
              <li>
                <Icon name="check" size={17} />
                {t('home.bridgePoint1')}
              </li>
              <li>
                <Icon name="check" size={17} />
                {t('home.bridgePoint2')}
              </li>
              <li>
                <Icon name="check" size={17} />
                {t('home.bridgePoint3')}
              </li>
            </ul>
            <Link to="/tentang" className="btn btn-light">
              {t('home.bridgeCta')}
              <Icon name="arrow-right" size={17} />
            </Link>
          </div>

          <div className="formula-board" aria-label={t('home.bridgeEyebrow')}>
            <div className="formula-board__head">
              <span className="formula-board__dot" aria-hidden="true" />
              <span>{t('about.formulaTitle')}</span>
            </div>
            <div className="formula-board__row">
              <span className="formula-board__index">01</span>
              <code>{t('home.bridgeFormula1')}</code>
            </div>
            <div className="formula-board__row">
              <span className="formula-board__index">02</span>
              <code>{t('home.bridgeFormula2')}</code>
            </div>
            <div className="formula-board__preview">
              <div className="formula-board__preview-head">
                <span className="badge badge--gold">{t('screen.strongBridge')}</span>
                <strong>0.86</strong>
              </div>
              <div className="formula-board__groups">
                {[
                  { letter: 'A', pct: 92, color: '#5ab7f5' },
                  { letter: 'B', pct: 94, color: '#ff8a4c' },
                  { letter: 'C', pct: 95, color: '#2fd3a5' },
                ].map((group) => (
                  <div key={group.letter} className="formula-board__group">
                    <span>
                      <i style={{ backgroundColor: group.color }} />
                      {t('cluster.name', { letter: group.letter })}
                    </span>
                    <div className="formula-board__track">
                      <span style={{ width: `${group.pct}%`, backgroundColor: group.color }} />
                    </div>
                    <strong>{group.pct}%</strong>
                  </div>
                ))}
              </div>
              <p className="formula-board__math">0.92 × 0.94 × 0.95 ≈ 0.86</p>
            </div>
          </div>
        </div>
      </section>

      <section className="section final-section">
        <div className="container">
          <div className="cta-panel">
            <div className="cta-panel__copy">
              <h2>{t('home.finalTitle')}</h2>
              <p>{t('home.finalLead')}</p>
              <div className="cta-panel__actions">
                <Link to="/buat" className="btn btn-primary btn-lg">
                  {t('home.finalCreate')}
                  <Icon name="arrow-right" size={18} />
                </Link>
                <Link to="/demo" className="btn btn-secondary btn-lg">
                  <Icon name="play" size={16} />
                  {t('home.finalDemo')}
                </Link>
              </div>
            </div>
            <div className="cta-panel__mark" aria-hidden="true">
              <span className="cta-panel__ring cta-panel__ring--one" />
              <span className="cta-panel__ring cta-panel__ring--two" />
              <span className="cta-panel__dot cta-panel__dot--a" />
              <span className="cta-panel__dot cta-panel__dot--b" />
              <span className="cta-panel__dot cta-panel__dot--core" />
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
