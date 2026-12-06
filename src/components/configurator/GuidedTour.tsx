import { useEffect, useState } from 'react'
import { Download, SlidersHorizontal, Sparkles, X } from 'lucide-react'
import { useLanguage } from '../../i18n/useLanguage'

export const TOUR_STORAGE_KEY = 'retroavia_lab_tour_v1'

interface GuidedTourProps {
  open: boolean
  hasPricing: boolean
  onClose: () => void
  onTryInspire: () => void
  onJumpToOptions: () => void
}

export default function GuidedTour({
  open,
  hasPricing,
  onClose,
  onTryInspire,
  onJumpToOptions,
}: GuidedTourProps) {
  const { t } = useLanguage()
  const [step, setStep] = useState(0)

  const steps = [
    {
      icon: Sparkles,
      title: t('guidedTour.step1Title'),
      desc: t('guidedTour.step1Desc'),
      actionLabel: t('guidedTour.step1Action'),
      onAction: () => {
        onTryInspire()
        setStep(1)
      },
    },
    ...(hasPricing
      ? [
          {
            icon: SlidersHorizontal,
            title: t('guidedTour.step2Title'),
            desc: t('guidedTour.step2Desc'),
            actionLabel: t('guidedTour.step2Action'),
            onAction: () => {
              onJumpToOptions()
              onClose()
            },
          },
        ]
      : []),
    {
      icon: Download,
      title: t('guidedTour.step3Title'),
      desc: t('guidedTour.step3Desc'),
      actionLabel: undefined,
      onAction: undefined,
    },
  ]

  useEffect(() => {
    if (!open) setStep(0)
  }, [open])

  if (!open) return null

  const current = steps[Math.min(step, steps.length - 1)]
  const Icon = current.icon
  const isLast = step >= steps.length - 1

  const dismissForever = () => {
    try {
      localStorage.setItem(TOUR_STORAGE_KEY, 'done')
    } catch {
      /* ignore */
    }
    onClose()
  }

  return (
    <aside
      aria-label={t('guidedTour.badge')}
      className="animate-toast-in fixed bottom-4 left-1/2 z-50 w-[calc(100vw-2rem)] max-w-md -translate-x-1/2 rounded-3xl border border-accent/45 bg-surface/95 p-4 shadow-2xl backdrop-blur-xl sm:p-5"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-accent/15 text-accent">
            <Icon className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
          </span>
          <div>
            <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-accent">
              {t('guidedTour.badge')} · {step + 1}/{steps.length}
            </p>
            <h3 className="text-sm font-bold text-ink">{current.title}</h3>
          </div>
        </div>
        <button
          type="button"
          onClick={dismissForever}
          aria-label={t('toast.dismiss')}
          className="rounded-full p-1 text-ink-muted transition-colors hover:bg-surface-2 hover:text-ink"
        >
          <X className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
        </button>
      </div>

      <p className="mt-2.5 text-xs leading-relaxed text-ink-muted">{current.desc}</p>

      {current.actionLabel && current.onAction && (
        <button
          type="button"
          onClick={current.onAction}
          className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-accent/50 bg-accent/15 px-3 py-1 text-xs font-semibold text-accent transition-colors hover:bg-accent/25"
        >
          <Sparkles className="h-3 w-3" strokeWidth={2} aria-hidden="true" />
          {current.actionLabel}
        </button>
      )}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-3">
        <button
          type="button"
          onClick={dismissForever}
          className="text-[11px] font-medium text-ink-muted underline underline-offset-2 hover:text-ink"
        >
          {t('guidedTour.dismissForever')}
        </button>

        <div className="flex items-center gap-2">
          {step > 0 && (
            <button
              type="button"
              onClick={() => setStep((s) => Math.max(0, s - 1))}
              className="rounded-full border border-border px-3 py-1 text-xs font-semibold text-ink-muted hover:text-ink"
            >
              {t('guidedTour.prev')}
            </button>
          )}
          {!isLast ? (
            <button
              type="button"
              onClick={() => setStep((s) => Math.min(steps.length - 1, s + 1))}
              className="rounded-full px-3.5 py-1 text-xs font-bold text-white shadow-md"
              style={{ backgroundImage: 'linear-gradient(90deg, #c1272d, #e8b04b)' }}
            >
              {t('guidedTour.next')}
            </button>
          ) : (
            <button
              type="button"
              onClick={dismissForever}
              className="rounded-full px-3.5 py-1 text-xs font-bold text-white shadow-md"
              style={{ backgroundImage: 'linear-gradient(90deg, #c1272d, #e8b04b)' }}
            >
              {t('guidedTour.done')}
            </button>
          )}
        </div>
      </div>
    </aside>
  )
}
