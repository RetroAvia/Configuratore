declare global {
  interface Window {
    va?: (...args: unknown[]) => void
  }
}

export type AnalyticsEventName =
  /** Il cliente ha caricato un'immagine nel configuratore (primo passo del percorso). */
  | 'image_uploaded'
  | 'render_generated'
  | 'quote_card_generated'
  | 'email_send_clicked'
  | 'instagram_send_clicked'
  | 'whatsapp_send_clicked'
  /** Clic su uno dei canali di invio (email, Instagram, WhatsApp), con il canale nei dati. */
  | 'send_clicked'
  /** Il cliente ha scaricato il file di stampa ad alta risoluzione. */
  | 'print_file_downloaded'
  | 'summary_copied'
  /** Il cliente ha copiato il link che riapre la sua configurazione. */
  | 'config_link_copied'
  /** Il cliente ha usato la condivisione nativa del telefono (il percorso più breve verso l'invio). */
  | 'render_shared'
  /** Qualcuno ha aperto il sito da un link di configurazione condiviso: misura quanto quel canale funziona. */
  | 'config_link_opened'

type AnalyticsEventData = Record<string, string | number | boolean | null>

/**
 * Invia un evento business a Vercel Web Analytics. Non invia mai immagini o
 * dati personali: solo metadati (slug prodotto/categoria, nomi di file).
 * Non lancia mai eccezioni: un problema di analytics non deve mai rompere
 * l'esperienza dell'utente.
 */
export function trackEvent(name: AnalyticsEventName, data?: AnalyticsEventData): void {
  try {
    window.va?.('event', { name, data })
  } catch {
    // Silenzioso di proposito: l'analytics non deve mai interrompere l'UX.
  }
}
