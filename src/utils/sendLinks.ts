import {
  RETROAVIA_EMAIL,
  RETROAVIA_INSTAGRAM_DM,
  RETROAVIA_INSTAGRAM_PROFILE,
  RETROAVIA_WHATSAPP,
} from '../config/site'

export { RETROAVIA_EMAIL, RETROAVIA_INSTAGRAM_DM, RETROAVIA_INSTAGRAM_PROFILE }

/**
 * Link pronti all'uso per far arrivare la richiesta a RetroAvia.
 *
 * I contatti non sono più scritti qui ma in `config/site.ts`, insieme al
 * dominio pubblico: un posto solo da aggiornare se cambia un indirizzo.
 */

/**
 * Oltre questa lunghezza un link `mailto:` diventa inaffidabile: alcuni
 * client di posta (e alcuni browser su Windows) troncano il corpo del
 * messaggio o ignorano del tutto il link. Con 11 gruppi di opzioni più le
 * note ci si arriva davvero, quindi il pannello di invio se ne accorge e
 * suggerisce di copiare il riepilogo invece di aprire l'email a vuoto.
 */
export const MAILTO_SAFE_LENGTH = 1800

/**
 * Costruisce il link "mailto:" pre-compilato per inviare l'idea a
 * RetroAvia. Un sito statico non può allegare file a un'email: il link
 * prepara oggetto e testo e, se il cliente ha caricato un'immagine, gli
 * ricorda di allegare il render (che il pannello di invio scarica in
 * automatico al clic). Il testo è volutamente asciutto: oltre una certa
 * lunghezza alcuni programmi di posta troncano i link `mailto:`.
 */
export function buildMailtoHref(productName: string, orderSummaryText?: string, withImage = true): string {
  const subject = `Richiesta personalizzazione – ${productName}`

  const bodyParts = ['Ciao RetroAvia,', `vorrei un preventivo per ${productName}.`]
  if (withImage) bodyParts.push('Allego il render della mia idea.')
  if (orderSummaryText) bodyParts.push('', orderSummaryText)
  if (withImage) bodyParts.push('', '(Ricordati di allegare il render appena scaricato prima di inviare.)')

  return `mailto:${RETROAVIA_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(bodyParts.join('\n'))}`
}

/** True se il link è abbastanza lungo da rischiare di essere troncato dal client di posta. */
export function isMailtoRisky(href: string): boolean {
  return href.length > MAILTO_SAFE_LENGTH
}

/** Link diretto per aprire una conversazione Instagram con RetroAvia. */
export function buildInstagramDmHref(): string {
  return RETROAVIA_INSTAGRAM_DM
}

/** True se è stato configurato un numero WhatsApp (vedi `RETROAVIA_WHATSAPP` in `config/site.ts`). */
export function hasWhatsApp(): boolean {
  return /^\d{8,15}$/.test(RETROAVIA_WHATSAPP.trim())
}

/**
 * Link WhatsApp con il messaggio GIÀ precompilato.
 *
 * È l'unico dei tre canali in cui il testo arriva davvero scritto: Instagram
 * non permette di precompilare nulla e l'email dipende dal client installato.
 * Per questo, quando un numero è configurato, WhatsApp è il canale più
 * affidabile per ricevere il riepilogo completo senza copiaincolla.
 */
export function buildWhatsAppHref(productName: string, orderSummaryText?: string): string | null {
  if (!hasWhatsApp()) return null

  const parts = ['Ciao RetroAvia!', `Vorrei un preventivo per ${productName}.`]
  if (orderSummaryText) parts.push('', orderSummaryText)

  return `https://wa.me/${RETROAVIA_WHATSAPP.trim()}?text=${encodeURIComponent(parts.join('\n'))}`
}
