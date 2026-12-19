import { describe, expect, it } from 'vitest'
import { translations } from './translations'

const langs = ['id', 'en'] as const

function placeholders(text: string): string[] {
  return [...text.matchAll(/\{(\w+)\}/g)].map((match) => match[1]).sort()
}

describe('translations', () => {
  it('has the same keys in Indonesian and English', () => {
    const idKeys = Object.keys(translations.id).sort()
    const enKeys = Object.keys(translations.en).sort()
    expect(enKeys).toEqual(idKeys)
  })

  it('keeps every string non-empty', () => {
    for (const lang of langs) {
      for (const [key, value] of Object.entries(translations[lang])) {
        expect(value.trim(), `${lang}.${key}`).not.toBe('')
      }
    }
  })

  it('uses matching interpolation placeholders in both languages', () => {
    for (const key of Object.keys(translations.id) as (keyof typeof translations.id)[]) {
      expect(placeholders(translations.en[key] ?? ''), key).toEqual(placeholders(translations.id[key]))
    }
  })
})
