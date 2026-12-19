import { useI18n } from '../../i18n'

interface LanguageToggleProps {
  tone?: 'light' | 'dark'
}

export function LanguageToggle({ tone = 'light' }: LanguageToggleProps) {
  const { language, setLanguage, t } = useI18n()

  return (
    <div className={`lang-toggle lang-toggle--${tone}`} role="group" aria-label={t('lang.label')}>
      {(['id', 'en'] as const).map((code) => (
        <button
          key={code}
          type="button"
          className={`lang-toggle__btn${language === code ? ' is-active' : ''}`}
          aria-pressed={language === code}
          aria-label={t(code === 'id' ? 'lang.id' : 'lang.en')}
          onClick={() => setLanguage(code)}
        >
          {code.toUpperCase()}
        </button>
      ))}
    </div>
  )
}
