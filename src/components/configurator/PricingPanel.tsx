import { memo, useMemo, useState } from 'react'
import type { CSSProperties } from 'react'
import { Check, ChevronDown, FileText, Lock, RotateCcw } from 'lucide-react'
import { DataIcon } from '../icons/UiIcon'
import type { OptionRequirement, ProductPricing } from '../../types/product'
type OptionGroup = ProductPricing['groups'][number]
import type { PricingSelections } from '../../utils/pricing'
import {
  computeTotal,
  describeRequirement,
  formatPriceDelta,
  formatTotal,
  getUnmetRequirements,
  hasBaseLine,
  isGroupAvailable,
  isOptionAvailable,
  resolveSelections,
} from '../../utils/pricing'
import { playClick } from '../../utils/sound'
import { useAnimatedNumber } from '../../hooks/useAnimatedNumber'
import { useLanguage } from '../../i18n/useLanguage'
import InfoTooltip from './InfoTooltip'

/** Lunghezza massima delle note libere: vedi il commento sul `maxLength` del campo. */
export const NOTES_MAX_LENGTH = 600

interface PricingPanelProps {
  pricing: ProductPricing
  selections: PricingSelections
  onSelect: (groupId: string, optionId: string) => void
  notes: string
  onNotesChange: (value: string) => void
  /** True se le scelte correnti provengono da una bozza salvata automaticamente (vedi `utils/pricingStorage.ts`), per mostrare un piccolo avviso. */
  draftRestored?: boolean
  /** Azzera la bozza e riparte dalle opzioni di default. */
  onDiscardDraft?: () => void
}

/**
 * Pallino colore mostrato al posto dell'emoji per i gruppi "colore" (scocca,
 * pulsanti). Le finiture trasparenti (`translucent`) usano un piccolo
 * effetto "vetro" ottenuto solo via CSS (vedi `.swatch-glass` in
 * `index.css`): gradiente + riflesso + ombra interna, senza bisogno di una
 * foto reale per ogni singola finitura.
 */
function ColorSwatch({ color, translucent }: { color: string; translucent?: boolean }) {
  if (translucent) {
    return (
      <span
        aria-hidden="true"
        className="swatch-glass h-5 w-5 shrink-0 rounded-full"
        style={{ ['--swatch-color' as string]: color } as CSSProperties}
      />
    )
  }
  return (
    <span
      aria-hidden="true"
      className="h-5 w-5 shrink-0 rounded-full"
      style={{
        backgroundColor: color,
        border: '1.5px solid rgba(255,255,255,0.18)',
        boxShadow: 'inset 0 1px 2px rgba(255,255,255,0.25)',
      }}
    />
  )
}

/**
 * Pannello "Opzioni e Prezzo": un gruppo di riquadri (uno per gruppo di
 * modifiche) che si comportano come radio button — sempre un'opzione
 * selezionata per gruppo — più un campo note libere e una barra con il
 * totale calcolato in tempo reale (animato: vedi `useAnimatedNumber`).
 *
 * Puramente informativo: le scelte non modificano il rendering del canvas
 * (che resta dedicato all'immagine/collage caricato dall'utente), ma
 * alimentano il riepilogo testuale/il biglietto preventivo inviati a
 * RetroAvia via email/Instagram (vedi `SendPanel`, `utils/pricing.ts` e
 * `utils/exportQuoteCard.ts`).
 */
function PricingPanel({
  pricing,
  selections,
  onSelect,
  notes,
  onNotesChange,
  draftRestored,
  onDiscardDraft,
}: PricingPanelProps) {
  const { t, tr, locale } = useLanguage()

  // Le selezioni vengono sempre "risolte" prima di essere mostrate: una
  // combinazione impossibile (es. display IPS senza scocca nuova) non deve
  // mai comparire come selezionata, nemmeno per un istante.
  const resolved = useMemo(() => resolveSelections(pricing, selections), [pricing, selections])

  const total = computeTotal(pricing, resolved)
  const animatedTotal = useAnimatedNumber(total)

  /** Spiegazione leggibile del perché un'opzione o un gruppo sono disattivati. */
  const explainRequirements = (requirements: OptionRequirement[]): string | null => {
    const described = requirements
      .map((requirement) => describeRequirement(pricing, requirement, locale))
      .filter((value): value is NonNullable<typeof value> => value !== null)
      .map((value) => `${value.groupTitle}: ${value.optionLabels.join(' / ')}`)
    if (described.length === 0) return null
    return t('pricingPanel.requiresHint', { requirements: described.join(' · ') })
  }
  // Traccia l'ultima opzione scelta DALL'UTENTE (non quella selezionata di
  // default al primo render), per far comparire l'anello di conferma solo
  // su un vero cambio, non su ogni riquadro già selezionato al caricamento.
  const [justSelected, setJustSelected] = useState<string | null>(null)
  const [viewMode, setViewMode] = useState<'guided' | 'all'>('guided')
  const [activeStep, setActiveStep] = useState(0)
  const [notesOpen, setNotesOpen] = useState(() => notes.trim().length > 0)

  const groups = pricing.groups
  const safeStep = Math.min(activeStep, Math.max(0, groups.length - 1))

  const stepNeighbor = (dir: -1 | 1): number => {
    for (let i = safeStep + dir; i >= 0 && i < groups.length; i += dir) {
      if (isGroupAvailable(groups[i], resolved)) return i
    }
    return safeStep + dir
  }

  const nextIdx = stepNeighbor(1)
  const prevIdx = stepNeighbor(-1)
  const hasPrev = prevIdx >= 0 && prevIdx < groups.length && prevIdx !== safeStep
  const hasNext = nextIdx >= 0 && nextIdx < groups.length && nextIdx !== safeStep

  const renderGroupCard = (group: OptionGroup, stepIndex?: number) => {
    const selectedId = resolved[group.id] ?? group.options[0]?.id
    const selectedOption = group.options.find((o) => o.id === selectedId)
    const groupAvailable = isGroupAvailable(group, resolved)
    const groupReason = groupAvailable ? null : explainRequirements(getUnmetRequirements(group, resolved))
    const groupHintId = `${group.id}-requires`
    const isColorGroup = group.options.every((option) => option.color !== undefined)
    const activeGlowColor = isColorGroup && selectedOption?.color ? selectedOption.color : null

    const cardStyle: CSSProperties | undefined = activeGlowColor
      ? {
          backgroundImage: `radial-gradient(420px circle at 50% -18%, ${activeGlowColor}2e, transparent 66%), linear-gradient(180deg, rgba(255, 232, 198, 0.05) 0%, rgba(255, 232, 198, 0) 45%)`,
          borderColor: `${activeGlowColor}7a`,
          boxShadow: `inset 0 1px 0 rgba(255, 236, 204, 0.2), 0 22px 48px -14px rgba(0, 0, 0, 0.92), 0 0 28px -8px ${activeGlowColor}55`,
        }
      : undefined

    return (
      <div
        key={group.id}
        style={cardStyle}
        className={`card-3d rounded-2xl border p-4 transition-all duration-300 sm:p-5 ${
          typeof stepIndex === 'number' ? 'animate-wizard-step' : ''
        } ${
          group.highlighted ? 'border-success/55 bg-success/10' : 'border-border bg-surface-2'
        } ${groupAvailable ? '' : 'opacity-65'}`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <DataIcon icon={group.icon} className="h-4 w-4 shrink-0 text-accent" strokeWidth={1.75} />
            <h3 className={`text-sm font-bold ${group.highlighted ? 'text-success' : 'text-ink'}`}>
              {tr(group.title, group.titleI18n)}
            </h3>
            {group.info && <InfoTooltip text={tr(group.info, group.infoI18n)} />}
          </div>
          {typeof stepIndex === 'number' && (
            <span className="rounded-full border border-border bg-surface px-2.5 py-0.5 font-mono text-[10px] font-semibold text-accent">
              {t('pricingPanel.stepOf', { current: stepIndex + 1, total: groups.length })}
            </span>
          )}
        </div>
        {group.helperText && (
          <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">
            {tr(group.helperText, group.helperTextI18n)}
          </p>
        )}
        {groupReason && (
          <p
            id={groupHintId}
            className="mt-2.5 flex items-start gap-1.5 rounded-xl border border-border bg-surface px-3 py-2 text-[11px] leading-relaxed text-ink-muted"
          >
            <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ink-muted" strokeWidth={1.75} aria-hidden="true" />
            <span>{groupReason}</span>
          </p>
        )}

        {groupAvailable && (
          <div className={`mt-3.5 ${isColorGroup ? 'grid grid-cols-2 gap-2 sm:grid-cols-3' : 'flex flex-col gap-2'}`}>
            {group.options.map((option) => {
              const isSelected = option.id === selectedId
              const available = isOptionAvailable(group, option, resolved)
              const optionReason =
                available || !groupAvailable ? null : explainRequirements(getUnmetRequirements(option, resolved))
              const optionHintId = `${group.id}-${option.id}-requires`

              return (
                <label
                  key={option.id}
                  title={optionReason ?? undefined}
                  className={`relative flex items-center justify-between overflow-hidden rounded-xl border transition-all duration-200 ease-fluid ${
                    isColorGroup ? 'gap-2 px-3 py-2.5 text-xs' : 'gap-3 px-3.5 py-2.5 text-sm'
                  } ${available ? 'cursor-pointer active:scale-[0.985]' : 'cursor-not-allowed opacity-50'} ${
                    isSelected
                      ? '-translate-y-0.5 border-accent bg-accent/15 text-ink shadow-[0_12px_28px_-12px_rgba(242,188,82,0.45),inset_0_1px_0_rgba(255,235,200,0.24)]'
                      : available
                        ? 'border-border/90 bg-surface text-ink-muted shadow-[inset_0_1px_0_rgba(255,255,255,0.06),0_6px_16px_-10px_rgba(0,0,0,0.85)] hover:-translate-y-0.5 hover:border-accent/60 hover:bg-surface-2 hover:text-ink hover:shadow-[0_14px_26px_-12px_rgba(0,0,0,0.9),0_0_18px_-6px_rgba(242,188,82,0.26)]'
                        : 'border-border bg-surface text-ink-muted'
                  }`}
                >
                  {justSelected === `${group.id}:${option.id}` && (
                    <span
                      aria-hidden="true"
                      onAnimationEnd={() => setJustSelected(null)}
                      className="animate-option-select pointer-events-none absolute inset-0 rounded-xl"
                    />
                  )}
                  <span className="flex min-w-0 items-center gap-2.5">
                    <input
                      type="radio"
                      name={group.id}
                      checked={isSelected}
                      disabled={!available}
                      aria-describedby={optionReason ? optionHintId : groupReason ? groupHintId : undefined}
                      onChange={() => {
                        if (!available) return
                        if (!isSelected) {
                          playClick()
                          setJustSelected(`${group.id}:${option.id}`)
                        }
                        onSelect(group.id, option.id)
                      }}
                      className="sr-only"
                    />
                    <span
                      aria-hidden="true"
                      className={`inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full border transition-colors ${
                        isSelected ? 'border-accent bg-accent text-[#2a1d04]' : 'border-border bg-surface-2'
                      }`}
                    >
                      {isSelected && <Check className="h-2.5 w-2.5" strokeWidth={3} />}
                    </span>
                    {option.color ? (
                      <ColorSwatch color={option.color} translucent={option.translucent} />
                    ) : (
                      <DataIcon icon={option.icon} className="h-4 w-4 shrink-0 text-ink-muted" strokeWidth={1.75} />
                    )}
                    <span className="min-w-0 break-words font-medium">
                      {tr(option.label, option.labelI18n)}
                      {option.note && (
                        <span className="ml-1 font-normal text-ink-muted">
                          ({tr(option.note, option.noteI18n)})
                        </span>
                      )}
                    </span>
                  </span>
                  <span
                    className={`shrink-0 font-mono text-xs font-semibold ${
                      option.priceDelta >= 0 ? 'text-success' : 'text-accent'
                    }`}
                  >
                    {formatPriceDelta(option.priceDelta, locale)}
                  </span>
                  {optionReason && (
                    <span id={optionHintId} className="sr-only">
                      {optionReason}
                    </span>
                  )}
                </label>
              )
            })}
          </div>
        )}
      </div>
    )
  }

  return (
    <div
      id="opzioni-e-prezzo"
      className="card-3d scroll-mt-24 flex flex-col gap-5 rounded-3xl border border-border bg-surface p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold uppercase tracking-wide text-ink-muted">{t('pricingPanel.heading')}</h2>
          <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">{t('pricingPanel.description')}</p>
          {hasBaseLine(pricing) && (
            <p className="mt-2 text-xs font-medium text-ink">
              {t('pricingPanel.startingFrom', {
                label: tr(pricing.baseLabel, pricing.baseLabelI18n),
                price: formatTotal(pricing.basePrice, locale),
              })}
            </p>
          )}
        </div>

        <div className="inline-flex rounded-full border border-border bg-surface-2 p-1">
          <button
            type="button"
            onClick={() => setViewMode('guided')}
            className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
              viewMode === 'guided' ? 'bg-accent text-[#2a1d04] shadow-sm' : 'text-ink-muted hover:text-ink'
            }`}
          >
            {t('pricingPanel.modeGuided')}
          </button>
          <button
            type="button"
            onClick={() => setViewMode('all')}
            className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
              viewMode === 'all' ? 'bg-accent text-[#2a1d04] shadow-sm' : 'text-ink-muted hover:text-ink'
            }`}
          >
            {t('pricingPanel.modeAll')}
          </button>
        </div>
      </div>

      {draftRestored && (
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-xl border border-accent/30 bg-accent/10 px-3 py-2 text-xs text-ink">
          <RotateCcw className="h-3.5 w-3.5 shrink-0 text-accent" strokeWidth={1.75} aria-hidden="true" />
          {t('pricingPanel.draftRestored')}
          {onDiscardDraft && (
            <button
              type="button"
              onClick={onDiscardDraft}
              className="font-semibold text-accent underline underline-offset-2 hover:text-ink"
            >
              {t('pricingPanel.discardDraft')}
            </button>
          )}
        </p>
      )}

      {viewMode === 'guided' && groups.length > 0 ? (
        <div className="flex flex-col gap-3.5">
          <div className="flex gap-1.5 overflow-x-auto pb-1">
            {groups.map((group, idx) => {
              const avail = isGroupAvailable(group, resolved)
              const active = idx === safeStep
              return (
                <button
                  key={group.id}
                  type="button"
                  onClick={() => setActiveStep(idx)}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-all ${
                    active
                      ? 'border-accent bg-accent/15 text-accent shadow-sm'
                      : avail
                        ? 'border-border bg-surface-2 text-ink-muted hover:border-primary/50 hover:text-ink'
                        : 'border-border/60 bg-surface text-ink-muted/60'
                  }`}
                >
                  <span className="font-mono text-[10px] opacity-80">{idx + 1}.</span>
                  <span>{tr(group.title, group.titleI18n)}</span>
                  {avail ? (
                    <Check className={`h-3 w-3 ${active ? 'text-accent' : 'text-success'}`} strokeWidth={2.5} aria-hidden="true" />
                  ) : (
                    <Lock className="h-3 w-3 opacity-60" strokeWidth={2} aria-hidden="true" />
                  )}
                </button>
              )
            })}
          </div>

          <div
            aria-hidden="true"
            className="h-1.5 w-full overflow-hidden rounded-full bg-page/85 ring-1 ring-border/75"
          >
            <div
              className="h-full rounded-full transition-all duration-500 ease-fluid"
              style={{
                width: `${((safeStep + 1) / groups.length) * 100}%`,
                backgroundImage: 'linear-gradient(90deg, #d92d34, #f2bc52)',
                boxShadow: '0 0 14px rgba(242, 188, 82, 0.55)',
              }}
            />
          </div>

          {renderGroupCard(groups[safeStep], safeStep)}

          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              disabled={!hasPrev}
              onClick={() => hasPrev && setActiveStep(prevIdx)}
              className="rounded-full border border-border bg-surface-2 px-3.5 py-1.5 text-xs font-semibold text-ink transition-colors hover:border-accent disabled:cursor-not-allowed disabled:opacity-40"
            >
              {t('pricingPanel.prevStep')}
            </button>
            <span className="font-mono text-[11px] text-ink-muted">
              {t('pricingPanel.stepOf', { current: safeStep + 1, total: groups.length })}
            </span>
            {hasNext ? (
              <button
                type="button"
                onClick={() => setActiveStep(nextIdx)}
                className="rounded-full px-4 py-1.5 text-xs font-bold text-white shadow-md transition-transform active:scale-95"
                style={{ backgroundImage: 'linear-gradient(90deg, #c1272d, #e8b04b)' }}
              >
                {t('pricingPanel.nextStep')}
              </button>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full border border-success/50 bg-success/15 px-3 py-1 text-xs font-semibold text-success">
                {t('pricingPanel.finishSteps')}
              </span>
            )}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {groups.map((group) => renderGroupCard(group))}
        </div>
      )}

      {/* Live selections summary chips */}
      <div className="flex flex-wrap items-center gap-1.5 rounded-2xl border border-border/80 bg-surface-2/70 p-3">
        <span className="mr-1 font-mono text-[11px] font-semibold text-ink-muted">
          {t('pricingPanel.summaryHeading')}
        </span>
        {groups.map((group, idx) => {
          if (!isGroupAvailable(group, resolved)) return null
          const optId = resolved[group.id] ?? group.options[0]?.id
          const opt = group.options.find((o) => o.id === optId)
          if (!opt) return null
          return (
            <button
              key={group.id}
              type="button"
              onClick={() => {
                setViewMode('guided')
                setActiveStep(idx)
              }}
              className="inline-flex items-center gap-1 rounded-full border border-border bg-surface px-2.5 py-0.5 text-[11px] font-medium text-ink transition-colors hover:border-accent"
            >
              <span className="text-ink-muted">{tr(group.title, group.titleI18n)}:</span>
              <span className="font-semibold text-accent">{tr(opt.label, opt.labelI18n)}</span>
            </button>
          )
        })}
      </div>

      {/* Collapsible notes */}
      <div className="rounded-2xl border border-border bg-surface-2 px-4 py-3">
        <button
          type="button"
          onClick={() => setNotesOpen((cur) => !cur)}
          aria-expanded={notesOpen}
          className="flex w-full items-center justify-between gap-2 text-xs font-semibold text-ink"
        >
          <span className="inline-flex items-center gap-2">
            <FileText className="h-4 w-4 text-accent" strokeWidth={1.75} aria-hidden="true" />
            {t('pricingPanel.addNotesToggle')}
          </span>
          <ChevronDown
            className={`h-4 w-4 text-ink-muted transition-transform ${notesOpen ? 'rotate-180' : ''}`}
            strokeWidth={2}
            aria-hidden="true"
          />
        </button>
        {notesOpen && (
          <div className="mt-2.5">
            <textarea
              id="pricing-notes"
              value={notes}
              onChange={(e) => onNotesChange(e.target.value)}
              placeholder={tr(pricing.notesPlaceholder, pricing.notesPlaceholderI18n)}
              rows={3}
              maxLength={NOTES_MAX_LENGTH}
              className="w-full resize-none rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted focus:outline-none focus-visible:outline-2 focus-visible:outline-accent"
            />
            {notes.length > NOTES_MAX_LENGTH * 0.8 && (
              <p className="mt-1.5 text-right text-[11px] text-ink-muted">
                {t('pricingPanel.notesCounter', { used: notes.length, max: NOTES_MAX_LENGTH })}
              </p>
            )}
          </div>
        )}
      </div>

      <div
        className="flex items-center justify-between rounded-2xl px-5 py-4 shadow-lg shadow-primary/20"
        style={{ backgroundImage: 'linear-gradient(90deg, #c1272d, #e8b04b)' }}
      >
        <span className="text-sm font-bold uppercase tracking-wide text-white/90">{t('pricingPanel.totalLabel')}</span>
        {/* `aria-live` fa annunciare il nuovo totale da uno screen reader a ogni
            cambio di opzione: senza, chi non vede lo schermo sceglie alla cieca.
            Il valore annunciato è quello reale, non quello in mezzo all'animazione. */}
        <span className="sr-only" aria-live="polite">
          {formatTotal(total, locale)}
        </span>
        <span aria-hidden="true" className="font-mono text-2xl font-extrabold text-white">
          {formatTotal(animatedTotal, locale)}
        </span>
      </div>
    </div>
  )
}

/**
 * `memo`: durante il trascinamento di un'immagine sul canvas il componente
 * padre si ri-renderizza decine di volte al secondo. Senza questa memoizzazione
 * l'intero pannello (fino a 11 gruppi e una trentina di radio) verrebbe
 * ricalcolato a ogni singolo movimento del dito, con uno scatto ben visibile
 * sui telefoni di fascia media.
 */
export default memo(PricingPanel)
