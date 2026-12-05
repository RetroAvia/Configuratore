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
  // Gli stessi tempi indicati in "Come funziona" nella home.
  productionTime: {
    text: 'Circa 1 settimana per gli orologi, 4–5 settimane per i Game Boy, dalla conferma della richiesta.',
    i18n: {
      en: 'About 1 week for watches and 4–5 weeks for Game Boys, from when the request is confirmed.',
      es: 'Alrededor de 1 semana para los relojes y 4–5 semanas para las Game Boy, desde la confirmación del pedido.',
      fr: 'Environ 1 semaine pour les montres et 4 à 5 semaines pour les Game Boy, à partir de la confirmation.',
    },
  },
  shipping: {
    text: 'Spedizione tracciata in Italia (€5,99) e in tutta l’Unione Europea (da €11,90, senza dogana).',
    i18n: {
      en: 'Tracked shipping in Italy (€5.99) and across the European Union (from €11.90, no customs).',
      es: 'Envío con seguimiento en Italia (5,99 €) y en toda la Unión Europea (desde 11,90 €, sin aduanas).',
      fr: 'Livraison suivie en Italie (5,99 €) et dans toute l’Union européenne (à partir de 11,90 €, sans douane).',
    },
  },
  payment: {
    text: 'Nessun addebito immediato dal configuratore: dopo la conferma della richiesta puoi pagare con PayPal Beni e Servizi, bonifico o tramite i nostri shop eBay/Wallapop.',
    i18n: {
      en: 'No immediate charge in the configurator: once your request is confirmed you can pay via PayPal Goods & Services, bank transfer, or our eBay/Wallapop shops.',
      es: 'Sin cobros inmediatos en el configurador: tras confirmar tu solicitud puedes pagar por PayPal Bienes y Servicios, transferencia bancaria o mediante nuestras tiendas en eBay/Wallapop.',
      fr: 'Aucun débit immédiat dans le configurateur : après confirmation de la demande, vous pouvez payer par PayPal Biens et Services, virement bancaire ou via nos boutiques eBay/Wallapop.',
    },
  },
  customerHardware: {
    text: 'Scegliendo «Game Boy fornito da te» (−50 €), ti inviamo l’indirizzo di spedizione alla conferma; l’invio della tua console è a tuo carico, lavorazione e test completi prima del rientro.',
    i18n: {
      en: 'By choosing “Customer-supplied Game Boy” (−€50), we send you the shipping address upon confirmation; shipping your console to us is at your expense, followed by full modding and testing before return.',
      es: 'Al elegir «Game Boy proporcionada por ti» (−50 €), te enviamos la dirección tras la confirmación; el envío de tu consola corre a tu cargo, con trabajo y pruebas completas antes de la devolución.',
      fr: 'En choisissant « Game Boy fournie par vous » (−50 €), nous vous transmettons l’adresse d’expédition à la confirmation ; l’envoi de votre console est à votre charge, suivi de la modification et de tests complets avant le retour.',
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
