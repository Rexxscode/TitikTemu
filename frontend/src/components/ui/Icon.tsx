import type { ReactNode, SVGProps } from 'react'

export type IconName =
  | 'arrow-right'
  | 'arrow-left'
  | 'check'
  | 'x'
  | 'copy'
  | 'external'
  | 'users'
  | 'message'
  | 'shield'
  | 'sparkles'
  | 'map'
  | 'list'
  | 'clock'
  | 'calendar'
  | 'plus'
  | 'play'
  | 'pause'
  | 'refresh'
  | 'qr'
  | 'projector'
  | 'menu'
  | 'close'
  | 'chevron-right'
  | 'alert'
  | 'info'
  | 'lock'
  | 'flag'
  | 'book'
  | 'mic'
  | 'send'
  | 'fullscreen'
  | 'logout'
  | 'edit'
  | 'trending'
  | 'pin'
  | 'search'

const PATHS: Record<IconName, ReactNode> = {
  'arrow-right': (
    <>
      <path d="M5 12h14" />
      <path d="m13 6 6 6-6 6" />
    </>
  ),
  'arrow-left': (
    <>
      <path d="M19 12H5" />
      <path d="m11 18-6-6 6-6" />
    </>
  ),
  check: <path d="m5 12.5 4.2 4.2L19 7" />,
  x: (
    <>
      <path d="M6 6l12 12" />
      <path d="M18 6 6 18" />
    </>
  ),
  copy: (
    <>
      <rect x="9" y="9" width="11" height="11" rx="2.5" />
      <path d="M5 15V6.5A2.5 2.5 0 0 1 7.5 4H15" />
    </>
  ),
  external: (
    <>
      <path d="M14 4h6v6" />
      <path d="M20 4 10 14" />
      <path d="M18 14v4.5a2 2 0 0 1-2 2H6.5a2 2 0 0 1-2-2V10a2 2 0 0 1 2-2H11" />
    </>
  ),
  users: (
    <>
      <circle cx="9" cy="8" r="3.2" />
      <path d="M3.5 19.5c.6-3.2 2.7-5 5.5-5s4.9 1.8 5.5 5" />
      <path d="M15.5 5.6a3 3 0 0 1 0 5.6" />
      <path d="M17.5 14.8c1.7.5 2.8 2.1 3.1 4.7" />
    </>
  ),
  message: (
    <>
      <path d="M4.5 6.5A2.5 2.5 0 0 1 7 4h10a2.5 2.5 0 0 1 2.5 2.5v7A2.5 2.5 0 0 1 17 16h-4.5L8 20v-4H7a2.5 2.5 0 0 1-2.5-2.5v-7Z" />
    </>
  ),
  shield: (
    <>
      <path d="M12 3.5 5 6.3v5.2c0 4.3 2.8 7.5 7 9 4.2-1.5 7-4.7 7-9V6.3L12 3.5Z" />
      <path d="m9 12 2.2 2.2L15.2 10" />
    </>
  ),
  sparkles: (
    <>
      <path d="M12 3.5 13.8 9l5.5 1.8-5.5 1.8L12 18l-1.8-5.4L4.7 10.8 10.2 9 12 3.5Z" />
      <path d="M19 16.5v3M17.5 18h3" />
    </>
  ),
  map: (
    <>
      <path d="m3.5 6.5 5-2.2 7 2.4 5-2.2v13l-5 2.2-7-2.4-5 2.2v-13Z" />
      <path d="M8.5 4.3v13M15.5 6.7v13" />
    </>
  ),
  list: (
    <>
      <path d="M8.5 6.5H20M8.5 12H20M8.5 17.5H20" />
      <path d="M4.2 6.5h.1M4.2 12h.1M4.2 17.5h.1" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </>
  ),
  calendar: (
    <>
      <rect x="3.8" y="5.2" width="16.4" height="14.6" rx="2.5" />
      <path d="M3.8 10h16.4M8.2 3.2v4M15.8 3.2v4" />
    </>
  ),
  plus: <path d="M12 5v14M5 12h14" />,
  play: <path d="M8 5.2v13.6L19 12 8 5.2Z" />,
  pause: (
    <>
      <path d="M8.5 5.5v13M15.5 5.5v13" />
    </>
  ),
  refresh: (
    <>
      <path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3" />
      <path d="M19.5 4.5v4.2h-4.2" />
    </>
  ),
  qr: (
    <>
      <rect x="4" y="4" width="6.2" height="6.2" rx="1.2" />
      <rect x="13.8" y="4" width="6.2" height="6.2" rx="1.2" />
      <rect x="4" y="13.8" width="6.2" height="6.2" rx="1.2" />
      <path d="M14 14h2.2v2.2H14zM18 14h2v2M14 18h2v2M18 18.2h2" />
    </>
  ),
  projector: (
    <>
      <rect x="3.5" y="4.5" width="17" height="11.5" rx="2.2" />
      <path d="M12 16v4M8 20h8" />
    </>
  ),
  menu: <path d="M4 7h16M4 12h16M4 17h16" />,
  close: (
    <>
      <path d="M6 6l12 12" />
      <path d="M18 6 6 18" />
    </>
  ),
  'chevron-right': <path d="m9 5.5 6.5 6.5L9 18.5" />,
  alert: (
    <>
      <path d="M12 4.2 3.6 18.5h16.8L12 4.2Z" />
      <path d="M12 9.5v4.2M12 16.4h.01" />
    </>
  ),
  info: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 11v5M12 7.8h.01" />
    </>
  ),
  lock: (
    <>
      <rect x="4.8" y="10.5" width="14.4" height="9.5" rx="2.4" />
      <path d="M8.2 10.5V8a3.8 3.8 0 0 1 7.6 0v2.5" />
    </>
  ),
  flag: (
    <>
      <path d="M6 21V4" />
      <path d="M6 4.8c4.5-2.4 7.5 2.1 12.5 0v8.4c-5 2.1-8-2.4-12.5 0" />
    </>
  ),
  book: (
    <>
      <path d="M4.5 5.5c2.8-.8 5.3-.4 7.5 1.2 2.2-1.6 4.7-2 7.5-1.2v12.2c-2.8-.8-5.3-.4-7.5 1.2-2.2-1.6-4.7-2-7.5-1.2V5.5Z" />
      <path d="M12 6.7v12.2" />
    </>
  ),
  mic: (
    <>
      <rect x="9" y="3.5" width="6" height="10" rx="3" />
      <path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3M9 21h6" />
    </>
  ),
  send: (
    <>
      <path d="M20.5 3.5 10 14" />
      <path d="M20.5 3.5 14 20.5l-4-6.5-6.5-4 17-6.5Z" />
    </>
  ),
  fullscreen: <path d="M4.5 9V4.5H9M15 4.5h4.5V9M19.5 15v4.5H15M9 19.5H4.5V15" />,
  logout: (
    <>
      <path d="M10 4.5H6.5a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2H10" />
      <path d="M15 8l4 4-4 4M19 12H9.5" />
    </>
  ),
  edit: (
    <>
      <path d="M4.5 19.5 5.4 15 16 4.4a2.2 2.2 0 0 1 3.1 0l.5.5a2.2 2.2 0 0 1 0 3.1L9 18.6l-4.5.9Z" />
      <path d="m14.5 6 3.5 3.5" />
    </>
  ),
  trending: (
    <>
      <path d="m4 16 5.2-5.2 3.6 3.6L20 7.2" />
      <path d="M15 7h5v5" />
    </>
  ),
  pin: (
    <>
      <path d="M12 21s6.5-5.4 6.5-11a6.5 6.5 0 1 0-13 0C5.5 15.6 12 21 12 21Z" />
      <circle cx="12" cy="10" r="2.3" />
    </>
  ),
  search: (
    <>
      <circle cx="11" cy="11" r="6.5" />
      <path d="m16 16 4.5 4.5" />
    </>
  ),
}

interface IconProps extends Omit<SVGProps<SVGSVGElement>, 'name'> {
  name: IconName
  size?: number
}

export function Icon({ name, size = 20, ...rest }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...rest}
    >
      {PATHS[name]}
    </svg>
  )
}
