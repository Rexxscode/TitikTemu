import { Link } from 'react-router-dom'
import { useI18n, type TranslationKey } from '../i18n'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { Icon } from '../components/ui/Icon'

const ENGINE_STEPS: { title: TranslationKey; text: TranslationKey }[] = [
  { title: 'about.step1Title', text: 'about.step1Text' },
  { title: 'about.step2Title', text: 'about.step2Text' },
  { title: 'about.step3Title', text: 'about.step3Text' },
  { title: 'about.step4Title', text: 'about.step4Text' },
  { title: 'about.step5Title', text: 'about.step5Text' },
  { title: 'about.step6Title', text: 'about.step6Text' },
  { title: 'about.step7Title', text: 'about.step7Text' },
]

const DIFFERENCES: { title: TranslationKey; text: TranslationKey; icon: 'shield' | 'pin' | 'flag' | 'book' }[] = [
  { title: 'about.diff1Title', text: 'about.diff1Text', icon: 'shield' },
  { title: 'about.diff2Title', text: 'about.diff2Text', icon: 'pin' },
  { title: 'about.diff3Title', text: 'about.diff3Text', icon: 'flag' },
  { title: 'about.diff4Title', text: 'about.diff4Text', icon: 'book' },
]

export function AboutPage() {
  const { t } = useI18n()
  useDocumentTitle(t('nav.about'))

  return (
    <div className="page about-page">
      <header className="page-hero">
        <div className="container container--narrow">
          <p className="eyebrow">{t('about.eyebrow')}</p>
          <h1>{t('about.title')}</h1>
          <p className="page-lead">{t('about.lead')}</p>
        </div>
      </header>

      <section className="section section--tight">
        <div className="container">
          <div className="section-heading">
            <p className="eyebrow">01</p>
            <h2>{t('about.howTitle')}</h2>
          </div>
          <ol className="about-steps">
            {ENGINE_STEPS.map((step, index) => (
              <li key={step.title} className="about-step card">
                <span className="about-step__num" aria-hidden="true">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <div>
                  <h3>{t(step.title)}</h3>
                  <p>{t(step.text)}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="section section--tight">
        <div className="container about-two-col">
          <article className="formula-card">
            <p className="eyebrow eyebrow--light">{t('about.formulaTitle')}</p>
            <div className="formula-card__row">
              <span>p(s,g)</span>
              <code>= (agree + 1) / (decisive + 2)</code>
            </div>
            <div className="formula-card__row">
              <span>Bridge(s)</span>
              <code>= Π p(s,g)</code>
            </div>
            <div className="formula-card__row">
              <span>Divisive(s)</span>
              <code>= max p − min p</code>
            </div>
            <div className="formula-card__row">
              <span>Consensus</span>
              <code>Bridge(s) ≥ 0.60</code>
            </div>
            <p className="formula-card__threshold">
              <Icon name="shield" size={17} />
              {t('home.bridgePoint3')}
            </p>
          </article>

          <article className="card card-pad about-info">
            <span className="about-info__icon" aria-hidden="true">
              <Icon name="lock" size={22} />
            </span>
            <h2>{t('about.privacyTitle')}</h2>
            <p>{t('about.privacyText')}</p>
          </article>
        </div>
      </section>

      <section className="section section--tight section--tint">
        <div className="container">
          <div className="about-grid">
            <div className="about-refs card card-pad">
              <p className="eyebrow">02</p>
              <h2>{t('about.referencesTitle')}</h2>
              <p>{t('about.referencesText')}</p>
              <ul className="ref-list">
                <li>
                  <Icon name="map" size={18} />
                  <span>{t('about.polIs')}</span>
                </li>
                <li>
                  <Icon name="users" size={18} />
                  <span>{t('about.vTaiwan')}</span>
                </li>
                <li>
                  <Icon name="message" size={18} />
                  <span>{t('about.communityNotes')}</span>
                </li>
              </ul>
            </div>

            <div>
              <div className="section-heading">
                <p className="eyebrow">03</p>
                <h2>{t('about.diffTitle')}</h2>
              </div>
              <div className="diff-grid">
                {DIFFERENCES.map((item) => (
                  <article key={item.title} className="diff-card card">
                    <span className="diff-card__icon" aria-hidden="true">
                      <Icon name={item.icon} size={20} />
                    </span>
                    <h3>{t(item.title)}</h3>
                    <p>{t(item.text)}</p>
                  </article>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="section section--tight">
        <div className="container about-three-col">
          <article className="card card-pad about-info">
            <span className="about-info__icon" aria-hidden="true">
              <Icon name="sparkles" size={22} />
            </span>
            <h2>{t('about.a11yTitle')}</h2>
            <p>{t('about.a11yText')}</p>
          </article>
          <article className="card card-pad about-info">
            <span className="about-info__icon" aria-hidden="true">
              <Icon name="info" size={22} />
            </span>
            <h2>{t('about.limitsTitle')}</h2>
            <p>{t('about.limitsText')}</p>
          </article>
          <article className="card card-pad about-info">
            <span className="about-info__icon" aria-hidden="true">
              <Icon name="list" size={22} />
            </span>
            <h2>{t('about.techTitle')}</h2>
            <p>{t('about.techText')}</p>
          </article>
        </div>
      </section>

      <section className="section section--tight">
        <div className="container">
          <div className="about-cta card card-pad">
            <div>
              <h2>{t('home.finalTitle')}</h2>
              <p>{t('home.finalLead')}</p>
            </div>
            <div className="about-cta__actions">
              <Link to="/buat" className="btn btn-primary">
                {t('home.finalCreate')}
                <Icon name="arrow-right" size={17} />
              </Link>
              <Link to="/demo" className="btn btn-secondary">
                <Icon name="play" size={16} />
                {t('home.finalDemo')}
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
