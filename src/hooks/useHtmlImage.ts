import { useEffect, useState } from 'react'

interface HtmlImageStatus {
  /** L'immagine caricata, oppure null finché non è pronta (o se il caricamento è fallito). */
  image: HTMLImageElement | null
  /** true se l'immagine non si è potuta caricare (file mancante, rete assente). */
  failed: boolean
}

/**
 * Carica un'immagine (dato il suo URL/percorso) come `HTMLImageElement`,
 * pronta per essere disegnata su un canvas o mostrata a schermo. Utile per
 * le immagini "statiche" del prodotto (sfondo, overlay, ombre), che servono
 * sia per l'anteprima sia per l'esportazione finale.
 *
 * Il risultato è legato all'indirizzo richiesto: quando `src` cambia (si
 * passa a un altro prodotto) l'immagine precedente non viene più restituita,
 * nemmeno per un istante, così non compare mai la foto del prodotto sbagliato
 * né finisce in un render.
 */
export function useHtmlImageStatus(src: string | undefined | null): HtmlImageStatus {
  const [state, setState] = useState<{ src: string; image: HTMLImageElement | null; failed: boolean } | null>(null)

  useEffect(() => {
    if (!src) return
    let cancelled = false
    const img = new Image()
    img.onload = () => {
      if (!cancelled) setState({ src, image: img, failed: false })
    }
    img.onerror = () => {
      if (!cancelled) setState({ src, image: null, failed: true })
    }
    img.src = src
    return () => {
      cancelled = true
    }
  }, [src])

  if (!src || !state || state.src !== src) return { image: null, failed: false }
  return { image: state.image, failed: state.failed }
}
