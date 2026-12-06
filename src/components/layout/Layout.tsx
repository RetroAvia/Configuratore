import { useEffect, useState } from 'react'
import { Outlet, useLocation, useNavigationType } from 'react-router-dom'
import Header from './Header'
import Footer from './Footer'
import AppErrorBoundary from '../common/ErrorBoundary'
import { useLanguage } from '../../i18n/useLanguage'

/** Ultima posizione di scorrimento di ogni voce della cronologia (chiave: `location.key`). */
const savedScroll = new Map<string, number>()
/** Per quanti fotogrammi (circa un secondo) si aspetta che la pagina sia abbastanza lunga da ripristinare lo scorrimento. */
const RESTORE_MAX_FRAMES = 60
const EMBED_SESSION_KEY = 'retroavia_embed_mode'

function checkEmbedMode(search: string): boolean {
  try {
    const params = new URLSearchParams(search)
    if (params.get('embed') === '1') {
      sessionStorage.setItem(EMBED_SESSION_KEY, '1')
      return true
    }
    return sessionStorage.getItem(EMBED_SESSION_KEY) === '1' && window.self !== window.top
  } catch {
    return false
  }
}

export default function Layout() {
  const location = useLocation()
  const navigationType = useNavigationType()
  const { t } = useLanguage()
  const [scrollPct, setScrollPct] = useState(0)
  const isEmbedded = checkEmbedMode(location.search)

  useEffect(() => {
    let raf = 0
    const onScroll = () => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => {
        const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight)
        setScrollPct(Math.min(100, (window.scrollY / max) * 100))
      })
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('scroll', onScroll)
    }
  }, [location.pathname])

  // Lo scorrimento lo gestisce il sito, non il browser: con le pagine caricate
  // a pezzi il ripristino automatico arrivava prima del contenuto.
  useEffect(() => {
    if (!('scrollRestoration' in window.history)) return
    const previous = window.history.scrollRestoration
    window.history.scrollRestoration = 'manual'
    return () => {
      window.history.scrollRestoration = previous
    }
  }, [])

  // Memorizza lo scorrimento della pagina corrente, per ritrovarlo tornando indietro.
  useEffect(() => {
    const key = location.key
    let frame = 0
    const save = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => savedScroll.set(key, window.scrollY))
    }
    window.addEventListener('scroll', save, { passive: true })
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', save)
    }
  }, [location.key])

  // Ogni nuova pagina si apre dall'alto. Senza, il browser conservava lo
  // scorrimento della pagina precedente: aprendo un prodotto dalla lista si
  // arrivava a metà configuratore, con titolo e pulsante Indietro fuori
  // schermo. Con Indietro/Avanti invece si torna dove si era. I link interni
  // con un'ancora (#…) mantengono il loro compito, e le sostituzioni
  // dell'indirizzo (es. la pulizia del link di configurazione) non scorrono.
  useEffect(() => {
    if (location.hash || navigationType === 'REPLACE') return
    const target = navigationType === 'POP' ? (savedScroll.get(location.key) ?? 0) : 0
    if (target <= 0) {
      window.scrollTo(0, 0)
      return
    }
    let attempts = 0
    let frame = 0
    const restore = () => {
      const maxScroll = document.documentElement.scrollHeight - window.innerHeight
      if (maxScroll >= target || attempts >= RESTORE_MAX_FRAMES) {
        window.scrollTo(0, Math.min(target, Math.max(0, maxScroll)))
        return
      }
      attempts += 1
      frame = requestAnimationFrame(restore)
    }
    restore()
    return () => cancelAnimationFrame(frame)
  }, [location.key, location.pathname, location.hash, navigationType])

  return (
    <div className="flex min-h-full flex-col">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed left-0 top-0 z-50 h-[2.5px] transition-[width] duration-75"
        style={{
          width: `${scrollPct.toFixed(2)}%`,
          backgroundImage: 'linear-gradient(90deg, #c1272d, #e8b04b)',
        }}
      />
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-primary focus:px-5 focus:py-2.5 focus:text-sm focus:font-semibold focus:text-white focus:shadow-lg"
      >
        {t('layout.skipToContent')}
      </a>
      {!isEmbedded && <Header />}
      <main id="main-content" tabIndex={-1} className="flex-1 outline-none">
        {/* La `key` sul pathname forza il remount di questo wrapper a ogni
            cambio pagina (home → categoria → configuratore), retriggerando
            l'animazione CSS `.animate-page-in` senza bisogno di librerie di
            transizione: una dissolvenza/scivolata leggera, disattivata in
            automatico per chi preferisce meno movimento (vedi index.css). */}
        <div key={location.pathname} className="animate-page-in">
          {/* Un errore in una pagina non fa sparire header e footer, e cambiando
              pagina si riparte da zero (la `key` rimonta il blocco). */}
          <AppErrorBoundary>
            <Outlet />
          </AppErrorBoundary>
        </div>
      </main>
      {!isEmbedded && <Footer />}
    </div>
  )
}
