interface LogoProps {
  tone?: 'dark' | 'light'
  compact?: boolean
}

export function Logo({ tone = 'dark', compact = false }: LogoProps) {
  return (
    <span className={`logo logo--${tone}${compact ? ' logo--compact' : ''}`}>
      <svg className="logo__mark" viewBox="0 0 40 40" aria-hidden="true" focusable="false">
        <circle cx="13.5" cy="20" r="10.5" fill="currentColor" opacity="0.22" />
        <circle cx="26.5" cy="20" r="10.5" fill="currentColor" opacity="0.22" />
        <circle cx="13.5" cy="20" r="10.5" fill="none" stroke="currentColor" strokeWidth="1.6" opacity="0.75" />
        <circle cx="26.5" cy="20" r="10.5" fill="none" stroke="currentColor" strokeWidth="1.6" opacity="0.75" />
        <circle cx="20" cy="20" r="4.4" fill="var(--logo-accent)" />
        <circle cx="20" cy="20" r="1.7" fill="var(--logo-contrast)" />
      </svg>
      <span className="logo__word">Titik Temu</span>
    </span>
  )
}
