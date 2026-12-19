import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { useI18n, type TranslationKey } from '../../i18n'
import { LanguageToggle } from '../ui/LanguageToggle'
import { Icon } from '../ui/Icon'
import { Logo } from './Logo'

const NAV_ITEMS: { to: string; key: TranslationKey; end?: boolean }[] = [
  { to: '/', key: 'nav.home', end: true },
  { to: '/buat', key: 'nav.create' },
  { to: '/arsip', key: 'nav.archive' },
  { to: '/demo', key: 'nav.demo' },
  { to: '/tentang', key: 'nav.about' },
]

export function AppShell() {
  const { t } = useI18n()
  const location = useLocation()
  const [menuOpen, setMenuOpen] = useState(false)

  useEffect(() => {
    setMenuOpen(false)
    window.scrollTo({ top: 0, behavior: 'auto' })
  }, [location.pathname])

  useEffect(() => {
    if (!menuOpen) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [menuOpen])

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-content">
        {t('nav.skip')}
      </a>
      <header className="site-header">
        <div className="site-header__inner">
          <Link to="/" className="site-header__brand" aria-label="Titik Temu — Beranda">
            <Logo />
          </Link>

          <nav className="site-nav" aria-label={t('nav.menu')}>
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) => `site-nav__link${isActive ? ' is-active' : ''}`}
              >
                {t(item.key)}
              </NavLink>
            ))}
          </nav>

          <div className="site-header__actions">
            <LanguageToggle />
            <Link to="/buat" className="btn btn-primary btn-sm site-header__cta">
              {t('nav.create')}
              <Icon name="arrow-right" size={16} />
            </Link>
            <button
              type="button"
              className="nav-toggle"
              aria-expanded={menuOpen}
              aria-controls="mobile-nav"
              aria-label={t('nav.menu')}
              onClick={() => setMenuOpen((open) => !open)}
            >
              <Icon name={menuOpen ? 'close' : 'menu'} size={22} />
            </button>
          </div>
        </div>

        {menuOpen ? (
          <nav id="mobile-nav" className="mobile-nav" aria-label={t('nav.menu')}>
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) => `mobile-nav__link${isActive ? ' is-active' : ''}`}
                onClick={() => setMenuOpen(false)}
              >
                {t(item.key)}
                <Icon name="chevron-right" size={18} />
              </NavLink>
            ))}
            <Link to="/buat" className="btn btn-primary mobile-nav__cta" onClick={() => setMenuOpen(false)}>
              {t('nav.create')}
              <Icon name="arrow-right" size={16} />
            </Link>
          </nav>
        ) : null}
      </header>

      <main id="main-content" className="site-main" tabIndex={-1}>
        <Outlet />
      </main>

      <footer className="site-footer">
        <div className="site-footer__inner">
          <div className="site-footer__brand">
            <Link to="/" aria-label="Titik Temu — Beranda">
              <Logo tone="light" />
            </Link>
            <p className="site-footer__tagline">{t('footer.tagline')}</p>
            <p className="site-footer__note">{t('footer.note')}</p>
          </div>
          <div className="site-footer__col">
            <h2 className="site-footer__heading">{t('nav.menu')}</h2>
            <ul>
              {NAV_ITEMS.map((item) => (
                <li key={item.to}>
                  <Link to={item.to}>{t(item.key)}</Link>
                </li>
              ))}
            </ul>
          </div>
          <div className="site-footer__col">
            <h2 className="site-footer__heading">{t('footer.demoNote')}</h2>
            <p className="site-footer__small">{t('home.bridgePoint3')}</p>
            <Link to="/demo" className="site-footer__demo-link">
              {t('home.ctaDemo')}
              <Icon name="arrow-right" size={15} />
            </Link>
          </div>
        </div>
        <div className="site-footer__bottom">
          <span>© {new Date().getFullYear()} Titik Temu</span>
          <span>{t('brand.tagline')}</span>
        </div>
      </footer>
    </div>
  )
}
