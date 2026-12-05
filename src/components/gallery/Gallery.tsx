import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, ChevronLeft, ChevronRight, Expand, X } from 'lucide-react'
import { galleryItems } from '../../data/gallery'
import Reveal from '../common/Reveal'
import { useLanguage } from '../../i18n/useLanguage'
import { playClick } from '../../utils/sound'

/**
 * Galleria di lavori realizzati, mostrata in home come prova sociale: foto
 * reali di prodotti consegnati ai clienti con lightbox cliccabile e CTA
 * diretta verso il modello corrispondente.
 */
export default function Gallery() {
  const { t, tr } = useLanguage()
  const [activeIndex, setActiveIndex] = useState<number | null>(null)
  const activeItem = activeIndex !== null ? galleryItems[activeIndex] : null

  useEffect(() => {
    if (activeIndex === null) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setActiveIndex(null)
      } else if (e.key === 'ArrowRight') {
        setActiveIndex((prev) => (prev === null ? null : (prev + 1) % galleryItems.length))
      } else if (e.key === 'ArrowLeft') {
        setActiveIndex((prev) => (prev === null ? null : (prev - 1 + galleryItems.length) % galleryItems.length))
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [activeIndex])

  return (
    <section className="mt-24">
      <Reveal>
        <h2 className="text-sm font-semibold uppercase tracking-wide text-ink-muted">{t('gallery.eyebrow')}</h2>
        <p className="mt-2 text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">{t('gallery.title')}</p>
      </Reveal>

      <div className="mt-8 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-5">
        {galleryItems.map((item, index) => (
          <Reveal key={item.image} delayMs={index * 70}>
            <button
              type="button"
              onClick={() => {
                playClick()
                setActiveIndex(index)
              }}
              aria-label={t('gallery.openItemAria', { caption: tr(item.caption, item.captionI18n) })}
              className="group relative block w-full overflow-hidden rounded-2xl border border-border bg-surface text-left transition-colors hover:border-primary/60"
            >
              <figure className="relative aspect-[4/5] w-full">
                <img
                  src={item.image}
                  alt={tr(item.alt, item.altI18n)}
                  width={400}
                  height={500}
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover transition-transform duration-700 ease-fluid group-hover:scale-110"
                />
                <span
                  aria-hidden="true"
                  className="glass-surface absolute right-2.5 top-2.5 grid h-8 w-8 place-items-center rounded-full border border-white/15 text-ink opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                >
                  <Expand className="h-3.5 w-3.5" strokeWidth={1.75} />
                </span>
                <div className="absolute inset-0 bg-gradient-to-t from-page/95 via-page/10 to-transparent opacity-70 transition-opacity duration-500 ease-fluid group-hover:opacity-90" />
                <figcaption className="absolute inset-x-0 bottom-0 translate-y-1 p-3 text-xs font-medium text-ink transition-transform duration-500 ease-fluid group-hover:translate-y-0">
                  {tr(item.caption, item.captionI18n)}
                </figcaption>
              </figure>
            </button>
          </Reveal>
        ))}
      </div>

      {activeItem && activeIndex !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={tr(activeItem.caption, activeItem.captionI18n)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
          onClick={() => setActiveIndex(null)}
        >
          <div
            className="relative flex w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-border bg-surface shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative flex max-h-[70vh] items-center justify-center bg-page">
              <img
                src={activeItem.image}
                alt={tr(activeItem.alt, activeItem.altI18n)}
                className="max-h-[70vh] w-auto object-contain"
              />
              <button
                type="button"
                onClick={() => setActiveIndex(null)}
                aria-label={t('toast.dismiss')}
                className="glass-surface absolute right-3 top-3 grid h-10 w-10 place-items-center rounded-full border border-border/70 text-ink transition-colors hover:border-primary/60"
              >
                <X className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setActiveIndex((activeIndex - 1 + galleryItems.length) % galleryItems.length)}
                aria-label={t('gallery.prevAria')}
                className="glass-surface absolute left-3 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full border border-border/70 text-ink transition-colors hover:border-primary/60"
              >
                <ChevronLeft className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setActiveIndex((activeIndex + 1) % galleryItems.length)}
                aria-label={t('gallery.nextAria')}
                className="glass-surface absolute right-3 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full border border-border/70 text-ink transition-colors hover:border-primary/60"
              >
                <ChevronRight className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
              </button>
            </div>

            <div className="flex flex-col gap-3 border-t border-border p-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-accent">
                  {activeIndex + 1} / {galleryItems.length}
                </p>
                <p className="mt-0.5 text-base font-bold text-ink">{tr(activeItem.caption, activeItem.captionI18n)}</p>
              </div>
              {activeItem.productPath && (
                <Link
                  to={activeItem.productPath}
                  onClick={() => {
                    playClick()
                    setActiveIndex(null)
                  }}
                  className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-primary/20 transition-all hover:brightness-110"
                  style={{ backgroundImage: 'linear-gradient(90deg, #c1272d, #e8b04b)' }}
                >
                  {t('gallery.customizeModel')}
                  <ArrowRight className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                </Link>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
