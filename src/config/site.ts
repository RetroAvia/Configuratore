/**
 * Configurazione centrale del sito.
 *
 * Tutto ciò che prima era scritto a mano in più punti (dominio pubblico,
 * contatti, numero WhatsApp) vive qui: cambiarlo in un posto solo aggiorna
 * meta tag, dati strutturati Schema.org, sitemap, link di invio e biglietto
 * preventivo, senza rischiare di dimenticarne uno.
 *
 * ── DOMINIO ────────────────────────────────────────────────────────────────
 * `SITE_URL` si può sovrascrivere a build-time senza toccare il codice,
 * impostando la variabile d'ambiente `VITE_SITE_URL` (su Vercel:
 * Settings → Environment Variables). Quando comprerai un dominio tuo
 * (es. https://lab.retroavia.it) basterà impostarla lì.
 */

import type { Localized } from '../i18n/locale'

function readEnv(key: string): string | undefined {
  // `import.meta.env` esiste solo quando il codice viene compilato da Vite:
  // il controllo difensivo serve per i test, che girano fuori da Vite.
  const env = (import.meta as unknown as { env?: Record<string, string | undefined> }).env
  const value = env?.[key]
  return value && value.trim() ? value.trim() : undefined
}

/** Origine pubblica del sito, SENZA slash finale (es. "https://lab.retroavia.it"). */
export const SITE_URL = (readEnv('VITE_SITE_URL') ?? 'https://configuratore-five.vercel.app').replace(/\/+$/, '')

/** Nome del sito, usato in Open Graph, Schema.org e nei titoli delle pagine. */
export const SITE_NAME = 'RetroAvia Lab'

/** Costruisce un URL assoluto a partire da un percorso interno ("/orologi" → "https://…/orologi"). */
export function absoluteUrl(path: string): string {
  if (/^https?:\/\//i.test(path)) return path
  return `${SITE_URL}${path.startsWith('/') ? path : `/${path}`}`
}

// ─── Contatti ───────────────────────────────────────────────────────────────

export const RETROAVIA_EMAIL = 'retroaviaofficial@gmail.com'
export const RETROAVIA_INSTAGRAM_HANDLE = 'retroavia_'
export const RETROAVIA_INSTAGRAM_DM = `https://ig.me/m/${RETROAVIA_INSTAGRAM_HANDLE}`
export const RETROAVIA_INSTAGRAM_PROFILE = `https://www.instagram.com/${RETROAVIA_INSTAGRAM_HANDLE}/`
export const RETROAVIA_HOME_URL = 'https://retroavia.github.io/RetroAvia/'
export const RETROAVIA_GALLERY_URL = 'https://retroavia.github.io/Galleria/'
export const RETROAVIA_GAME_URL = 'https://thedarkchronicles.vercel.app/'
export const RETROAVIA_EBAY_URL = 'https://www.ebay.it/usr/retroavia'
export const RETROAVIA_WALLAPOP_URL = 'https://it.wallapop.com/user/retroa-445893284'

/**
 * Numero WhatsApp in formato internazionale SENZA "+", spazi o trattini
 * (es. '393331234567'). A differenza di Instagram, WhatsApp permette di
 * precompilare davvero il testo del messaggio: se valorizzato, nel pannello
 * di invio compare un pulsante "Invia su WhatsApp" con già dentro il
 * riepilogo completo delle opzioni scelte.
 *
 * Lasciandolo stringa vuota, il pulsante semplicemente non viene mostrato:
 * nessun link rotto, nessuna modifica al codice necessaria.
 */
export const RETROAVIA_WHATSAPP: string = ''

// ─── Informazioni commerciali (facoltative) ─────────────────────────────────

/**
 * Riquadro "Informazioni utili" mostrato nel pannello di invio: tempi di
 * realizzazione, spedizione, pagamento, cosa succede se il cliente invia la
 * propria console. Sono informazioni che un cliente cerca PRIMA di scrivere,
 * e non averle è uno dei motivi più comuni per cui non scrive.
 *
 * Ogni voce non compilata viene omessa; se sono tutte vuote il riquadro non
 * compare. `text` è l'italiano; `i18n` le traduzioni (facoltative: se
 * mancano si mostra l'italiano). Esempio:
 *
 *   shipping: {
 *     text: 'Spedizione tracciata in Italia: 7 € (gratis sopra i 150 €).',
 *     i18n: { en: 'Tracked shipping in Italy: €7 (free over €150).' },
 *   },
 */
export interface BusinessInfoEntry {
  text: string
  i18n?: Localized
}

export interface BusinessInfo {
  /** Tempi di realizzazione. */
  productionTime?: BusinessInfoEntry
  /** Spedizione: costi, corriere, tempi. */
  shipping?: BusinessInfoEntry
  /** Modalità e tempi di pagamento. */
  payment?: BusinessInfoEntry
  /** Cosa succede quando è il cliente a inviare la propria console. */
  customerHardware?: BusinessInfoEntry
}

export const BUSINESS_INFO: BusinessInfo = {
  productionTime: {
    text: 'Progetto personale coltivato nel tempo libero: indicativamente ~1 settimana per i quadranti Casio e 4–5 settimane per i restauri Game Boy.',
    i18n: {
      en: 'Personal spare-time hobby project: roughly ~1 week for Casio dials and 4–5 weeks for Game Boy restorations.',
      es: 'Proyecto personal en tiempo libre: aprox. ~1 semana para esferas Casio y 4–5 semanas para Game Boy.',
      fr: 'Projet personnel réalisé sur le temps libre : environ ~1 semaine pour les cadrans Casio et 4 à 5 semaines pour les Game Boy.',
    },
  },
  shipping: {
    text: 'Nessun negozio online né vendita diretta qui: per scambi occasionali tra privati si utilizza spedizione tracciata Italia / UE.',
    i18n: {
      en: 'No online store or direct checkout here: occasional private collector transfers use tracked Italy / EU parcel post.',
      es: 'Sin tienda online ni compra directa aquí: los intercambios privados ocasionales usan envío con seguimiento en UE.',
      fr: 'Aucune boutique ni vente directe ici : les échanges occasionnels entre collectionneurs se font par envoi suivi UE.',
    },
  },
  payment: {
    text: 'Sandbox 100% gratuito e senza impegni: le cifre mostrate sono solo una stima indicativa di componenti, gusci e materiali.',
    i18n: {
      en: '100% free creative sandbox with zero commitment: figures shown are an indicative estimate of parts, shells, and materials.',
      es: 'Sandbox 100% gratuito y sin compromiso: los importes son solo una estimación orientativa de piezas y materiales.',
      fr: 'Sandbox 100% gratuit et sans engagement : les montants affichés sont uniquement une estimation indicative des pièces et matériaux.',
    },
  },
  customerHardware: {
    text: 'Scegliendo «Game Boy già in tuo possesso» (−50 € sulla stima), non serve includere una console base donatrice.',
    i18n: {
      en: 'Selecting “Customer-supplied Game Boy” (−€50 on estimate) excludes the cost of sourcing a donor console.',
      es: 'Al elegir «Game Boy proporcionada por ti» (−50 € en la estimación), no hace falta consola base donante.',
      fr: 'En choisissant « Game Boy fournie par vous » (−50 € sur l’estimation), aucune console donneuse n’est nécessaire.',
    },
  },
}

/** Voci compilate di `BUSINESS_INFO`, nell'ordine in cui vanno mostrate. */
export function getBusinessInfoEntries(): { key: keyof BusinessInfo; entry: BusinessInfoEntry }[] {
  const order: (keyof BusinessInfo)[] = ['productionTime', 'shipping', 'payment', 'customerHardware']
  return order.flatMap((key) => {
    const entry = BUSINESS_INFO[key]
    return entry && entry.text.trim() ? [{ key, entry }] : []
  })
}
