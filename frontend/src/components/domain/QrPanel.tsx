import { QRCodeSVG } from 'qrcode.react'
import { useI18n } from '../../i18n'

interface QrPanelProps {
  url: string
  code: string
  size?: number
}

export function QrPanel({ url, code, size = 188 }: QrPanelProps) {
  const { t } = useI18n()

  return (
    <div className="qr-panel">
      <div className="qr-panel__box">
        <QRCodeSVG
          value={url}
          size={size}
          level="M"
          marginSize={1}
          bgColor="#ffffff"
          fgColor="#0b2424"
          title={`${t('create.joinLinkLabel')}: ${url}`}
        />
      </div>
      <div className="qr-panel__caption">
        <span>{t('create.codeLabel')}</span>
        <strong>{code}</strong>
      </div>
    </div>
  )
}
