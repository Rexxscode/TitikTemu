import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useI18n } from '../../i18n'
import { LanguageToggle } from '../ui/LanguageToggle'
import { Logo } from './Logo'

interface RoomShellProps {
  code: string
  title?: string
  subtitle?: string
  actions?: ReactNode
  children: ReactNode
}

export function RoomShell({ code, title, subtitle, actions, children }: RoomShellProps) {
  const { t } = useI18n()

  return (
    <div className="room-shell">
      <a className="skip-link" href="#room-content">
        {t('nav.skip')}
      </a>
      <header className="room-bar">
        <div className="room-bar__inner">
          <Link to="/" className="room-bar__brand" aria-label="Titik Temu — Beranda">
            <Logo compact />
          </Link>
          <div className="room-bar__context">
            <span className="room-bar__code">{code}</span>
            {title ? <span className="room-bar__title">{title}</span> : null}
            {subtitle ? <span className="room-bar__subtitle">{subtitle}</span> : null}
          </div>
          <div className="room-bar__actions">
            {actions}
            <LanguageToggle />
          </div>
        </div>
      </header>
      <main id="room-content" className="room-main" tabIndex={-1}>
        {children}
      </main>
    </div>
  )
}
