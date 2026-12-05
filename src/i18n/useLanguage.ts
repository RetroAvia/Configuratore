import { createContext, useContext } from 'react'
import type { Locale, Localized } from './locale'
import type { TranslationKey } from './translations'

export interface LanguageContextValue {
  locale: Locale
  setLocale: (locale: Locale) => void
  /** Traduce una stringa dell'interfaccia (dizionario UI, `i18n/translations.ts`) nella lingua corrente. */
  t: (key: TranslationKey, vars?: Record<string, string | number>) => string
  /** Traduce un contenuto "dati" (prodotto, categoria, gruppo/opzione prezzo...) nella lingua corrente. */
  tr: (base: string, translations: Localized | undefined) => string
}

export const LanguageContext = createContext<LanguageContextValue | null>(null)

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext)
  if (!ctx) {
    throw new Error('useLanguage deve essere usato dentro <LanguageProvider>.')
  }
  return ctx
}
