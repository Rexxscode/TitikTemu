import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { I18nContext, type I18nValue, type TranslateVars } from './context'
import { translations, type Language, type TranslationKey } from './translations'

const STORAGE_KEY = 'tt_lang'

function initialLanguage(): Language {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY)
    if (stored === 'id' || stored === 'en') return stored
  } catch {
    // storage may be blocked; fall through to the default
  }
  return 'id'
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>(initialLanguage)

  useEffect(() => {
    document.documentElement.lang = language
    try {
      window.localStorage.setItem(STORAGE_KEY, language)
    } catch {
      // ignore blocked storage
    }
  }, [language])

  const setLanguage = useCallback((next: Language) => setLanguageState(next), [])
  const toggleLanguage = useCallback(
    () => setLanguageState((current) => (current === 'id' ? 'en' : 'id')),
    [],
  )

  const t = useCallback(
    (key: TranslationKey, vars?: TranslateVars) => {
      const template: string = translations[language][key] ?? translations.id[key] ?? key
      if (!vars) return template
      return template.replace(/\{(\w+)\}/g, (match, name: string) => {
        const value = vars[name]
        return value === undefined ? match : String(value)
      })
    },
    [language],
  )

  const value = useMemo<I18nValue>(
    () => ({ language, setLanguage, toggleLanguage, t }),
    [language, setLanguage, toggleLanguage, t],
  )

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}
