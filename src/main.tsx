import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import { LanguageProvider } from './i18n/LanguageContext'
import './index.css'

/**
 * Dopo la pubblicazione di una nuova versione, chi aveva il sito già aperto
 * chiederebbe al server file JavaScript che non esistono più (ogni build ha
 * nomi di file diversi) e vedrebbe la schermata di errore aprendo il
 * configuratore. Vite segnala il caso con `vite:preloadError`: si ricarica la
 * pagina una volta, così arriva la versione nuova. Il limite di un minuto
 * evita cicli di ricarica se il problema fosse un altro.
 */
window.addEventListener('vite:preloadError', (event) => {
  const key = 'retroavia-lab:reload-after-deploy'
  try {
    const last = Number(sessionStorage.getItem(key) ?? 0)
    if (Date.now() - last < 60_000) return
    sessionStorage.setItem(key, String(Date.now()))
  } catch {
    return
  }
  event.preventDefault()
  window.location.reload()
})

const rootElement = document.getElementById('root')
if (!rootElement) {
  throw new Error('Elemento #root non trovato nel documento.')
}

createRoot(rootElement).render(
  <StrictMode>
    {/* `basename` usa lo stesso percorso base configurato in vite.config.ts
        (import.meta.env.BASE_URL), così i link generati da React Router
        funzionano sia in locale sia una volta pubblicati su GitHub Pages
        sotto /<nome-repo>/. */}
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <LanguageProvider>
        <App />
      </LanguageProvider>
    </BrowserRouter>
  </StrictMode>,
)
