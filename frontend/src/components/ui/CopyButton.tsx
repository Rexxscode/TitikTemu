import { useEffect, useRef, useState } from 'react'
import { useI18n } from '../../i18n'
import { Icon } from './Icon'

interface CopyButtonProps {
  value: string
  label?: string
  copiedLabel?: string
  className?: string
  iconOnly?: boolean
}

async function writeClipboard(value: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(value)
      return true
    }
  } catch {
    // fall through to the legacy path
  }
  try {
    const textarea = document.createElement('textarea')
    textarea.value = value
    textarea.setAttribute('readonly', '')
    textarea.style.position = 'fixed'
    textarea.style.opacity = '0'
    document.body.appendChild(textarea)
    textarea.select()
    const ok = document.execCommand('copy')
    document.body.removeChild(textarea)
    return ok
  } catch {
    return false
  }
}

export function CopyButton({ value, label, copiedLabel, className = 'btn btn-secondary btn-sm', iconOnly = false }: CopyButtonProps) {
  const { t } = useI18n()
  const [copied, setCopied] = useState(false)
  const timer = useRef<number | null>(null)

  useEffect(() => {
    return () => {
      if (timer.current !== null) window.clearTimeout(timer.current)
    }
  }, [])

  const handleCopy = async () => {
    const ok = await writeClipboard(value)
    if (!ok) return
    setCopied(true)
    if (timer.current !== null) window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setCopied(false), 1900)
  }

  const text = copied ? (copiedLabel ?? t('common.copied')) : (label ?? t('common.copy'))

  return (
    <button type="button" className={className} onClick={handleCopy} aria-label={iconOnly ? text : undefined}>
      <Icon name={copied ? 'check' : 'copy'} size={16} />
      {iconOnly ? null : <span>{text}</span>}
    </button>
  )
}
