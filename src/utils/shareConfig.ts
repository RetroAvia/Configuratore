import { absoluteUrl } from '../config/site'

/**
 * Configurazione condivisibile: prodotto + opzioni scelte + note + codice
 * richiesta, codificati in una stringa da mettere nella query string
 * dell'URL (`?c=…`).
 *
 * Il sito non ha un backend: con un link RetroAvia riapre il configuratore
 * esattamente com'era (opzioni selezionate, note, totale, codice) e può
 * modificarlo, correggerlo o rimandarlo indietro al cliente.
 *
 * Cosa NON viaggia nel link, di proposito:
 *  - l'immagine caricata dal cliente (sarebbe enorme e violerebbe la promessa
 *    "nessun upload" del sito: arriva come render allegato);
 *  - i dati di contatto (nome, email, Instagram): sono già scritti in chiaro
 *    nel messaggio, e tenerli fuori dal link evita che finiscano in
 *    cronologie, statistiche o inoltri a terzi. I link generati dalle
 *    versioni precedenti che li contengono restano validi: i contatti
 *    vengono semplicemente ignorati.
 */

/** Versione del formato: se un giorno cambierà la struttura, i link vecchi restano riconoscibili (e ignorabili). */
const FORMAT_VERSION = 1

/** Nome del parametro nella query string. */
export const CONFIG_PARAM = 'c'

export interface SharedConfig {
  categorySlug: string
  modelSlug: string
  /**
   * Scelte del pannello Opzioni e Prezzo. Per tenere corto il link conviene
   * passare solo quelle diverse dal default (vedi `compactSelections` in
   * `utils/pricing.ts`): alla riapertura i default vengono ricostruiti.
   */
  selections: Record<string, string>
  notes: string
  /** Codice della richiesta, così chi riapre il link ritrova lo stesso riferimento. */
  orderCode?: string
}

/** Forma compatta effettivamente serializzata (chiavi corte per tenere l'URL breve). */
interface PackedConfig {
  v: number
  p: string
  s?: Record<string, string>
  n?: string
  k?: string
}

// ─── base64url ──────────────────────────────────────────────────────────────
// Si usa base64 "URL-safe" (+ → -, / → _, senza padding) perché il risultato
// finisce in un indirizzo web: i caratteri + e / verrebbero interpretati male
// da alcuni client di messaggistica quando accorciano o incollano il link.

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = ''
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i])
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function base64UrlToBytes(value: string): Uint8Array {
  const normalized = value.replace(/-/g, '+').replace(/_/g, '/')
  const padded = normalized + '='.repeat((4 - (normalized.length % 4)) % 4)
  const binary = atob(padded)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
  return bytes
}

// ─── Codifica / decodifica ──────────────────────────────────────────────────

/** Serializza una configurazione nella stringa compatta da mettere in `?c=`. */
export function encodeConfig(config: SharedConfig): string {
  const packed: PackedConfig = {
    v: FORMAT_VERSION,
    p: `${config.categorySlug}/${config.modelSlug}`,
  }

  if (Object.keys(config.selections).length > 0) packed.s = config.selections

  const notes = config.notes.trim()
  if (notes) packed.n = notes

  if (config.orderCode && isValidOrderCode(config.orderCode)) packed.k = config.orderCode

  return bytesToBase64Url(new TextEncoder().encode(JSON.stringify(packed)))
}

/**
 * Ricostruisce una configurazione da una stringa `?c=…`, oppure restituisce
 * `null` se il valore è assente, corrotto, di un formato più recente o
 * semplicemente non è una configurazione. Non lancia MAI: un link storpiato
 * da un client di messaggistica deve solo essere ignorato, non rompere la
 * pagina.
 */
export function decodeConfig(raw: string | null | undefined): SharedConfig | null {
  if (!raw) return null
  try {
    const json = new TextDecoder().decode(base64UrlToBytes(raw))
    const parsed = JSON.parse(json) as Partial<PackedConfig>

    if (!parsed || typeof parsed !== 'object') return null
    if (parsed.v !== FORMAT_VERSION) return null
    if (typeof parsed.p !== 'string') return null

    const [categorySlug, modelSlug] = parsed.p.split('/')
    if (!categorySlug || !modelSlug) return null

    // Le selezioni vengono ripulite qui da qualunque valore non testuale;
    // la verifica che gruppi e opzioni esistano davvero avviene poi in
    // `sanitizeSelections` (utils/pricing.ts), che conosce il prodotto.
    const selections: Record<string, string> = {}
    if (parsed.s && typeof parsed.s === 'object') {
      for (const [key, value] of Object.entries(parsed.s)) {
        if (typeof value === 'string') selections[key] = value
      }
    }

    const config: SharedConfig = {
      categorySlug,
      modelSlug,
      selections,
      notes: typeof parsed.n === 'string' ? parsed.n : '',
    }
    if (typeof parsed.k === 'string' && isValidOrderCode(parsed.k)) config.orderCode = parsed.k
    return config
  } catch {
    return null
  }
}

/** URL pubblico completo che riapre il configuratore su questa esatta configurazione. */
export function buildConfigUrl(config: SharedConfig): string {
  const encoded = encodeConfig(config)
  return `${absoluteUrl(`/${config.categorySlug}/${config.modelSlug}`)}?${CONFIG_PARAM}=${encoded}`
}

// ─── Codice richiesta ───────────────────────────────────────────────────────

/** Alfabeto senza caratteri ambigui (niente I/L/O/U/0/1): un codice letto al telefono non dev'essere interpretabile in due modi. */
const CODE_ALPHABET = '23456789ABCDEFGHJKMNPQRSTVWXYZ'

const ORDER_CODE_PATTERN = new RegExp(`^RA-(\\d{4}-[${CODE_ALPHABET}]{4}|[${CODE_ALPHABET}]{5})$`)

/** True se la stringa ha il formato di un codice richiesta (anche quello dei link delle versioni precedenti). */
export function isValidOrderCode(code: string): boolean {
  return ORDER_CODE_PATTERN.test(code)
}

function randomIndex(max: number): number {
  const cryptoApi = typeof globalThis !== 'undefined' ? globalThis.crypto : undefined
  if (cryptoApi?.getRandomValues) {
    const buffer = new Uint32Array(1)
    cryptoApi.getRandomValues(buffer)
    return buffer[0] % max
  }
  return Math.floor(Math.random() * max)
}

/**
 * Nuovo codice richiesta, es. `RA-0923-7F3K`: mese e giorno di creazione più
 * 4 caratteri casuali (oltre 800.000 combinazioni al giorno).
 *
 * In passato il codice era ricavato dalle sole opzioni scelte: due clienti
 * con la stessa configurazione — cosa normalissima per un Casio, che ha solo
 * l'opzione Box — ricevevano lo stesso codice, che quindi non serviva a
 * distinguere le richieste. Ora viene generato una volta per richiesta,
 * salvato nella bozza e riportato nel link di configurazione.
 */
export function generateOrderCode(date: Date = new Date(), pickIndex: (max: number) => number = randomIndex): string {
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  let suffix = ''
  for (let i = 0; i < 4; i++) suffix += CODE_ALPHABET[pickIndex(CODE_ALPHABET.length)]
  return `RA-${month}${day}-${suffix}`
}
