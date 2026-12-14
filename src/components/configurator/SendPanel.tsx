import { memo, useState } from 'react'
import type { CSSProperties, ReactNode } from 'react'
import {
  AlertTriangle,
  Check,
  ChevronDown,
  Copy,
  Download,
  Image as ImageIcon,
  Link2,
  Mail,
  MessageCircle,
  Printer,
  ReceiptText,
  Share2,
  Sparkles,
  Ticket,
  User,
} from 'lucide-react'
import InstagramIcon from '../icons/InstagramIcon'
import { playClick } from '../../utils/sound'
import {
  buildInstagramDmHref,
  buildMailtoHref,
  buildWhatsAppHref,
  isMailtoRisky,
  RETROAVIA_EMAIL,
  RETROAVIA_INSTAGRAM_PROFILE,
} from '../../utils/sendLinks'
import type { OrderSummaryLine } from '../../utils/pricing'
import { formatPriceDelta, formatTotal, visibleSummaryLines } from '../../utils/pricing'
import { useAnimatedNumber } from '../../hooks/useAnimatedNumber'
import { useLanguage } from '../../i18n/useLanguage'
import { trackEvent } from '../../utils/analytics'
import { copyToClipboard } from '../../utils/share'
import type { ContactInfo } from '../../types/order'

/** Canale con cui il cliente invia la richiesta. */
export type SendChannel = 'email' | 'instagram' | 'whatsapp'

interface SendPanelProps {
  productName: string
  /** True se il collage contiene almeno un'immagine. Senza, si può comunque inviare il solo preventivo. */
  hasImage: boolean
  /** True se esiste un render aggiornato rispetto al collage attuale. */
  hasCurrentRender: boolean
  isExporting: boolean
  /** Genera il render (o riscarica quello già pronto). */
  onGenerate: () => void
  onDownloadPrintFile: () => void
  isGeneratingPrintFile: boolean
  /** Riga del prezzo base, già tradotta (null per le console, dove vale 0 €). */
  baseLine: { label: string; price: number } | null
  /** Righe del riepilogo opzioni (una per gruppo), o null se il prodotto non ha un pannello Opzioni e Prezzo. */
  orderSummaryLines: OrderSummaryLine[] | null
  /** Totale stimato in euro, o null se il prodotto non ha pricing. */
  total: number | null
  notes: string
  /** Riepilogo già formattato come testo semplice, pronto per email/copia (include note, contatti e link). */
  orderSummaryText: string | null
  /** Genera il "biglietto preventivo": un'unica immagine (render + riepilogo + totale) pensata per Instagram. */
  onGenerateQuoteCard: () => void
  isGeneratingQuoteCard: boolean
  orderCode: string | null
  configUrl: string | null
  contact: ContactInfo
  onContactChange: (contact: ContactInfo) => void
  /** Dichiarazione sui diritti dell'immagine: finché è falsa, l'invio resta bloccato (solo se c'è un'immagine). */
  rightsAccepted: boolean
  onRightsAcceptedChange: (value: boolean) => void
  /** Condivisione nativa del render (disponibile quasi solo su telefono). */
  canShareRender: boolean
  onShareRender: () => void
  isSharing: boolean
  /** True se è attiva la modalità Taglio SVG sulle custodie 3D (ricorda di allegare anche il `.svg`). */
  svgAttachReminder?: boolean
  /**
   * Chiamata al clic su email, Instagram o WhatsApp, PRIMA che si apra
   * l'app: prepara e scarica il render aggiornato se serve, così il cliente
   * ha sempre in mano il file giusto da allegare.
   */
  onBeforeSend: (channel: SendChannel) => void
}

/**
 * Azione di invio verso un canale esterno (email, Instagram, WhatsApp).
 * Quando l'invio è bloccato viene reso un pulsante disattivato invece del
 * link: un tag `<a>` non si può disabilitare davvero.
 */
function SendAction({
  href,
  disabled,
  disabledTitle,
  onClick,
  className,
  style,
  external,
  children,
}: {
  href: string
  disabled: boolean
  disabledTitle: string
  onClick?: () => void
  className: string
  style?: CSSProperties
  external?: boolean
  children: ReactNode
}) {
  if (disabled) {
    return (
      <button type="button" disabled className={className} style={style} title={disabledTitle}>
        {children}
      </button>
    )
  }
  return (
    <a
      href={href}
      onClick={onClick}
      className={className}
      style={style}
      {...(external ? { target: '_blank', rel: 'noreferrer' } : {})}
    >
      {children}
    </a>
  )
}

const BRAND_GRADIENT = { backgroundImage: 'linear-gradient(90deg, #c1272d, #e8b04b)' }

/**
 * Pannello di invio: riepilogo dell'ordine e come far arrivare l'idea a
 * RetroAvia. Il sito non ha un backend, quindi la richiesta viaggia sempre
 * attraverso un canale scelto dal cliente, proposti in ordine di comodità:
 *
 *  1. CONDIVISIONE NATIVA (telefono): render + riepilogo direttamente nella
 *     chat scelta, senza scaricare e riallegare nulla.
 *  2. WHATSAPP, se configurato: l'unico canale con testo precompilato vero.
 *  3. EMAIL: testo precompilato, allegato da aggiungere a mano.
 *  4. INSTAGRAM: nessuna precompilazione possibile, quindi il "biglietto
 *     preventivo" (una sola immagine con render e riepilogo).
 *
 * In tutti i casi il messaggio contiene il CODICE RICHIESTA e il LINK alla
 * configurazione.
 */
function SendPanel({
  productName,
  hasImage,
  hasCurrentRender,
  isExporting,
  onGenerate,
  onDownloadPrintFile,
  isGeneratingPrintFile,
  baseLine,
  orderSummaryLines,
  total,
  notes,
  orderSummaryText,
  onGenerateQuoteCard,
  isGeneratingQuoteCard,
  orderCode,
  configUrl,
  contact,
  onContactChange,
  rightsAccepted,
  onRightsAcceptedChange,
  canShareRender,
  onShareRender,
  isSharing,
  svgAttachReminder = false,
  onBeforeSend,
}: SendPanelProps) {
  const { t, locale } = useLanguage()
  const [copied, setCopied] = useState<'summary' | 'link' | 'email' | null>(null)
  const [summaryOpen, setSummaryOpen] = useState(false)
  const [contactsOpen, setContactsOpen] = useState(() =>
    Boolean(contact.name || contact.email || contact.instagram),
  )

  const mailtoHref = buildMailtoHref(productName, orderSummaryText ?? undefined, hasImage)
  const instagramHref = buildInstagramDmHref()
  const whatsappHref = buildWhatsAppHref(productName, orderSummaryText ?? undefined)
  const animatedTotal = useAnimatedNumber(total ?? 0)
  const mailtoRisky = isMailtoRisky(mailtoHref)
  const visibleLines = orderSummaryLines ? visibleSummaryLines(orderSummaryLines) : null

  /** Senza immagine non c'è nessun diritto d'autore da dichiarare. */
  const sendBlocked = hasImage && !rightsAccepted

  const copy = async (kind: 'summary' | 'link' | 'email', text: string | null) => {
    playClick()
    if (!text) return
    if (await copyToClipboard(text)) {
      setCopied(kind)
      if (kind === 'summary') trackEvent('summary_copied', { product: productName })
      if (kind === 'link') trackEvent('config_link_copied', { product: productName })
      setTimeout(() => setCopied((current) => (current === kind ? null : current)), 2500)
    }
  }

  const updateContact = (patch: Partial<ContactInfo>) => onContactChange({ ...contact, ...patch })

  const primaryButtonClass =
    'inline-flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-bold text-white shadow-lg shadow-primary/20 transition-all hover:brightness-110 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-40'
  const secondaryButtonClass =
    'inline-flex items-center justify-center gap-2 rounded-xl border border-border bg-surface-2 px-4 py-3 text-sm font-bold text-ink transition-all hover:border-primary/60 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-40'
  const inputClass =
    'mt-1 w-full rounded-xl border border-border bg-surface px-3 py-2 text-sm text-ink placeholder:text-ink-muted focus:outline-none focus-visible:outline-2 focus-visible:outline-accent'
  const dashedButtonClass =
    'inline-flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-border px-4 py-2.5 text-xs font-semibold text-ink-muted transition-colors hover:border-primary/60 hover:text-ink'

  return (
    <div className="card-3d flex flex-col gap-4 rounded-3xl border border-border bg-surface p-5 sm:p-6">
      <div>
        <h2 className="text-sm font-semibold uppercase tracking-wide text-ink-muted">{t('sendPanel.heading')}</h2>
        <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
          {hasImage ? t('sendPanel.description') : t('sendPanel.noImageHint')}
        </p>
      </div>

      {visibleLines && visibleLines.length > 0 && (
        <div className="rounded-2xl border border-border bg-surface-2 p-4 shadow-[inset_0_1px_0_rgba(255,236,204,0.08)]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <p className="flex items-center gap-2 text-sm font-semibold text-ink">
                <ReceiptText className="h-4 w-4 text-accent" strokeWidth={1.75} aria-hidden="true" />
                {t('sendPanel.orderSummaryHeading')}
              </p>
              {orderCode && (
                <span className="rounded-full border border-accent/40 bg-accent/10 px-2.5 py-0.5 font-mono text-[11px] font-bold tracking-wide text-accent">
                  {orderCode}
                </span>
              )}
            </div>
            {total !== null && (
              <span className="font-mono text-lg font-extrabold text-accent">{formatTotal(animatedTotal, locale)}</span>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              playClick()
              setSummaryOpen((cur) => !cur)
            }}
            aria-expanded={summaryOpen}
            className="mt-2.5 flex w-full items-center justify-between rounded-xl border border-border/80 bg-surface px-3 py-2 text-xs font-semibold text-ink-muted transition-colors hover:border-accent/50 hover:text-ink"
          >
            <span>{t('sendPanel.toggleDetails', { count: visibleLines.length + (baseLine ? 1 : 0) })}</span>
            <ChevronDown
              className={`h-3.5 w-3.5 text-accent transition-transform duration-200 ${summaryOpen ? 'rotate-180' : ''}`}
              strokeWidth={2}
              aria-hidden="true"
            />
          </button>

          {summaryOpen && (
            <div className="mt-3 border-t border-border/80 pt-3">
              <ul className="flex flex-col gap-1.5">
                {baseLine && (
                  <li className="flex items-start justify-between gap-3 text-xs">
                    <span className="min-w-0 text-ink-muted">{baseLine.label}</span>
                    <span className="shrink-0 font-mono font-medium text-ink">{formatTotal(baseLine.price, locale)}</span>
                  </li>
                )}
                {visibleLines.map((line) => (
                  <li key={line.groupId} className="flex items-start justify-between gap-3 text-xs">
                    <span className="min-w-0 text-ink-muted">{line.groupTitle}</span>
                    <span className="text-right font-medium text-ink">
                      {line.optionLabel}
                      <span className="ml-1.5 whitespace-nowrap font-mono text-ink-muted">
                        {formatPriceDelta(line.priceDelta, locale)}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
              {notes.trim() && (
                <p className="mt-3 whitespace-pre-wrap border-t border-border pt-3 text-xs leading-relaxed text-ink-muted">
                  <span className="font-medium text-ink">{t('sendPanel.notesPrefix')}</span>
                  {notes.trim()}
                </p>
              )}
              {total !== null && (
                <div className="mt-3 flex items-center justify-between border-t border-border pt-3">
                  <span className="text-sm font-bold text-ink">{t('sendPanel.totalLabel')}</span>
                  <span className="font-mono text-base font-extrabold text-accent">
                    {formatTotal(animatedTotal, locale)}
                  </span>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Passaggio 1: il render (solo se c'è un'immagine) */}
      {hasImage && (
        <div className="rounded-2xl border border-border bg-surface-2 p-4">
          <p className="text-sm font-medium text-ink">{t('sendPanel.step1Heading')}</p>
          <p className="mt-1 text-xs text-ink-muted">{t('sendPanel.step1Description')}</p>
          {svgAttachReminder && (
            <p className="mt-2 rounded-xl border border-accent/40 bg-accent/10 px-3 py-2 text-[11px] font-medium leading-relaxed text-accent">
              {t('bambu.svgRememberAttach')}
            </p>
          )}
          <button
            type="button"
            onClick={() => {
              playClick()
              onGenerate()
            }}
            disabled={isExporting}
            className={`${primaryButtonClass} mt-3 py-2.5 disabled:opacity-60`}
            style={BRAND_GRADIENT}
          >
            {isExporting ? (
              t('sendPanel.generating')
            ) : (
              <>
                {hasCurrentRender ? (
                  <Download className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                ) : (
                  <Sparkles className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                )}
                {hasCurrentRender ? t('sendPanel.downloadAgain') : t('sendPanel.generateAndDownload')}
              </>
            )}
          </button>
          {hasCurrentRender && !isExporting && (
            <p className="animate-gentle-pop mt-2 flex items-center gap-1.5 text-xs font-medium text-success">
              <Check className="h-3.5 w-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />
              <span>{t('sendPanel.downloadedConfirm')}</span>
            </p>
          )}

          <div className="mt-3 border-t border-border pt-3">
            <button
              type="button"
              onClick={() => {
                playClick()
                onDownloadPrintFile()
              }}
              disabled={isGeneratingPrintFile}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent underline underline-offset-2 transition-colors hover:text-ink disabled:opacity-60"
            >
              <Printer className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
              {isGeneratingPrintFile ? t('sendPanel.generatingPrintFile') : t('sendPanel.printFile')}
            </button>
            <p className="mt-1 text-[11px] leading-relaxed text-ink-muted">{t('sendPanel.printFileHint')}</p>
          </div>
        </div>
      )}

      {/* Passaggio 2: invio */}
      <div className="rounded-2xl border border-border bg-surface-2 p-4">
        {hasImage && (
          <>
            <p className="text-sm font-medium text-ink">{t('sendPanel.step2Heading')}</p>
            <p className="mt-1 text-xs text-ink-muted">{t('sendPanel.step2Description')}</p>
          </>
        )}

        {/* Contatti facoltativi: compattati dietro un toggle per alleggerire la vista */}
        <div className={`${hasImage ? 'mt-3 ' : ''}rounded-xl border border-border bg-surface p-3`}>
          <button
            type="button"
            onClick={() => {
              playClick()
              setContactsOpen((cur) => !cur)
            }}
            aria-expanded={contactsOpen}
            className="flex w-full items-center justify-between gap-2 text-left text-xs font-semibold text-ink transition-colors hover:text-accent"
          >
            <span className="inline-flex items-center gap-1.5">
              <User className="h-3.5 w-3.5 text-accent" strokeWidth={1.75} aria-hidden="true" />
              {contactsOpen ? t('sendPanel.contactHeading') : t('sendPanel.toggleContacts')}
            </span>
            <ChevronDown
              className={`h-3.5 w-3.5 shrink-0 text-accent transition-transform duration-200 ${contactsOpen ? 'rotate-180' : ''}`}
              strokeWidth={2}
              aria-hidden="true"
            />
          </button>
          {contactsOpen && (
            <div className="mt-2.5 border-t border-border/70 pt-2.5">
              <p className="text-[11px] leading-relaxed text-ink-muted">{t('sendPanel.contactHint')}</p>
              <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3">
                <div>
                  <label htmlFor="contact-name" className="text-[11px] font-medium text-ink-muted">
                    {t('sendPanel.contactName')}
                  </label>
                  <input
                    id="contact-name"
                    type="text"
                    autoComplete="name"
                    maxLength={60}
                    value={contact.name}
                    onChange={(e) => updateContact({ name: e.target.value })}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="contact-email" className="text-[11px] font-medium text-ink-muted">
                    {t('sendPanel.contactEmail')}
                  </label>
                  <input
                    id="contact-email"
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    maxLength={120}
                    value={contact.email}
                    onChange={(e) => updateContact({ email: e.target.value })}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="contact-instagram" className="text-[11px] font-medium text-ink-muted">
                    {t('sendPanel.contactInstagram')}
                  </label>
                  <input
                    id="contact-instagram"
                    type="text"
                    maxLength={40}
                    placeholder="@nome"
                    value={contact.instagram}
                    onChange={(e) => updateContact({ instagram: e.target.value })}
                    className={inputClass}
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Dichiarazione sui diritti dell'immagine: chi realizza il pezzo è RetroAvia. */}
        {hasImage && (
          <label className="mt-3 flex cursor-pointer items-start gap-2.5 rounded-xl border border-border bg-surface p-3 text-xs leading-relaxed text-ink-muted">
            <input
              type="checkbox"
              checked={rightsAccepted}
              onChange={(e) => onRightsAcceptedChange(e.target.checked)}
              className="mt-0.5 h-4 w-4 shrink-0 accent-primary"
            />
            <span>{t('sendPanel.rightsLabel')}</span>
          </label>
        )}

        {/* Condivisione nativa: su telefono è il percorso più corto (render + testo nella chat scelta). */}
        {hasImage && canShareRender && (
          <div className="mt-3">
            <button
              type="button"
              onClick={() => {
                playClick()
                onShareRender()
              }}
              disabled={isSharing || sendBlocked}
              className={`${primaryButtonClass} w-full`}
              style={BRAND_GRADIENT}
            >
              <Share2 className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
              {isSharing ? t('sendPanel.sharing') : t('sendPanel.shareNative')}
            </button>
            <p className="mt-1.5 text-center text-[11px] text-ink-muted">{t('sendPanel.shareHint')}</p>
          </div>
        )}

        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <SendAction
            href={mailtoHref}
            disabled={sendBlocked}
            disabledTitle={t('sendPanel.rightsRequired')}
            onClick={() => {
              playClick()
              onBeforeSend('email')
              trackEvent('email_send_clicked', { product: productName })
            }}
            className={primaryButtonClass}
            style={BRAND_GRADIENT}
          >
            <Mail className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
            {t('sendPanel.sendEmail')}
          </SendAction>
          <SendAction
            href={instagramHref}
            external
            disabled={sendBlocked}
            disabledTitle={t('sendPanel.rightsRequired')}
            onClick={() => {
              playClick()
              onBeforeSend('instagram')
              trackEvent('instagram_send_clicked', { product: productName })
            }}
            className={secondaryButtonClass}
          >
            <InstagramIcon className="h-4 w-4" />
            {t('sendPanel.sendInstagram')}
          </SendAction>
        </div>

        {whatsappHref && (
          <SendAction
            href={whatsappHref}
            external
            disabled={sendBlocked}
            disabledTitle={t('sendPanel.rightsRequired')}
            onClick={() => {
              playClick()
              onBeforeSend('whatsapp')
              trackEvent('whatsapp_send_clicked', { product: productName })
            }}
            className={`${secondaryButtonClass} mt-3 w-full`}
          >
            <MessageCircle className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
            {t('sendPanel.sendWhatsapp')}
          </SendAction>
        )}

        {sendBlocked && (
          <p role="status" className="mt-2 text-center text-[11px] font-medium text-accent">
            {t('sendPanel.rightsRequired')}
          </p>
        )}

        {mailtoRisky && !sendBlocked && (
          <p className="mt-2 flex items-start gap-2 rounded-xl border border-warning/40 bg-warning/10 px-3 py-2 text-[11px] leading-relaxed text-ink-muted">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-warning" strokeWidth={1.75} aria-hidden="true" />
            <span>{t('sendPanel.mailtoWarning')}</span>
          </p>
        )}

        {orderSummaryLines && hasImage && (
          <div className="mt-3 rounded-xl border border-dashed border-accent/40 bg-accent/5 p-3">
            <p className="flex items-center gap-1.5 text-xs font-semibold text-ink">
              <Ticket className="h-4 w-4 text-accent" strokeWidth={1.75} aria-hidden="true" />
              {t('sendPanel.instagramRecommended')}
            </p>
            <p className="mt-1 text-xs leading-relaxed text-ink-muted">
              {t('sendPanel.instagramRecommendedDescription')}
            </p>
            <button
              type="button"
              onClick={() => {
                playClick()
                onGenerateQuoteCard()
              }}
              disabled={isGeneratingQuoteCard}
              className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-accent/50 bg-page px-4 py-2.5 text-sm font-bold text-accent transition-colors hover:bg-accent/10 disabled:pointer-events-none disabled:opacity-40"
            >
              <ImageIcon className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              {isGeneratingQuoteCard ? t('sendPanel.generatingQuoteCard') : t('sendPanel.generateQuoteCard')}
            </button>
          </div>
        )}

        <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
          {orderSummaryText && (
            <button type="button" onClick={() => copy('summary', orderSummaryText)} className={dashedButtonClass}>
              {copied === 'summary' ? (
                <Check className="h-3.5 w-3.5 text-success" strokeWidth={2} aria-hidden="true" />
              ) : (
                <Copy className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
              )}
              {copied === 'summary' ? t('sendPanel.copiedSummary') : t('sendPanel.copySummary')}
            </button>
          )}
          {configUrl && (
            <button type="button" onClick={() => copy('link', configUrl)} className={dashedButtonClass}>
              {copied === 'link' ? (
                <Check className="h-3.5 w-3.5 text-success" strokeWidth={2} aria-hidden="true" />
              ) : (
                <Link2 className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
              )}
              {copied === 'link' ? t('sendPanel.copiedLink') : t('sendPanel.copyLink')}
            </button>
          )}
        </div>

        {configUrl && (
          <p className="mt-2 text-center text-[11px] leading-relaxed text-ink-muted">{t('sendPanel.copyLinkHint')}</p>
        )}

        {/* Via d'uscita se l'app di posta non si apre (succede spesso su computer). */}
        <p className="mt-3 text-center text-xs leading-relaxed text-ink-muted">
          {t('sendPanel.noOpenFooter')}{' '}
          <a
            href={RETROAVIA_INSTAGRAM_PROFILE}
            target="_blank"
            rel="noreferrer"
            className="underline hover:text-accent"
          >
            {t('sendPanel.noOpenFooterLink')}
          </a>{' '}
          {t('sendPanel.orWriteTo')} <span className="font-medium text-ink">{RETROAVIA_EMAIL}</span>{' '}
          <button
            type="button"
            onClick={() => copy('email', RETROAVIA_EMAIL)}
            className="rounded-md border border-border px-1.5 py-0.5 text-[11px] font-semibold text-ink-muted transition-colors hover:border-primary/60 hover:text-ink"
          >
            {copied === 'email' ? t('sendPanel.copiedEmail') : t('sendPanel.copyEmail')}
          </button>
        </p>
      </div>
    </div>
  )
}

export default memo(SendPanel)
