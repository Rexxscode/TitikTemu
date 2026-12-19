import { createContext } from 'react'
import type { Language, TranslationKey } from './translations'

export type TranslateVars = Record<string, string | number>

export interface I18nValue {
  language: Language
  setLanguage: (language: Language) => void
  toggleLanguage: () => void
  t: (key: TranslationKey, vars?: TranslateVars) => string
}

export const I18nContext = createContext<I18nValue | null>(null)
