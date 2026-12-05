import { useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import type { Locale } from './locale'
import { readInitialLocale, saveLocale, tr as trBase } from './locale'
import { t as tBase } from './translations'
import { LanguageContext } from './useLanguage'
import type { LanguageContextValue } from './useLanguage'

/**
 * Fornisce la lingua corrente a tutta l'app (letta da `localStorage`, poi
 * dalle preferenze del browser — vedi `readInitialLocale` in `./locale.ts`)
 * e le due funzioni di traduzione: `t()` per i testi fissi dell'interfaccia,
 * `tr()` per i contenuti che vivono nei dati di prodotto/categoria/prezzo.
 */
export function LanguageProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(() => readInitialLocale())

  // Tiene l'attributo lang dell'HTML coerente con la lingua scelta, utile
  // per screen reader, correttori automatici e motori di ricerca.
  useEffect(() => {
    document.documentElement.lang = locale
  }, [locale])

  const setLocale = (next: Locale) => {
    setLocaleState(next)
    saveLocale(next)
  }

  const value = useMemo<LanguageContextValue>(
    () => ({
      locale,
      setLocale,
      t: (key, vars) => tBase(locale, key, vars),
      tr: (base, translations) => trBase(base, translations, locale),
    }),
    [locale],
  )

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
}
