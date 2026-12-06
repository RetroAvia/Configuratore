import { Award, CheckCircle2, PackageCheck, ShieldCheck, Star } from 'lucide-react'
import Reveal from '../common/Reveal'
import { useLanguage } from '../../i18n/useLanguage'

/**
 * Sezione prova sociale basata sui numeri reali dei marketplace RetroAvia
 * (Wallapop 100+ vendite 4,9/5 ed eBay 100% feedback positivi), senza
 * recensioni inventate.
 */
export default function ReviewsSection() {
  const { t } = useLanguage()

  const stats = [
    { value: '76+', label: t('reviews.statSales'), icon: PackageCheck },
    { value: '4,9 / 5', label: t('reviews.statWallapop'), icon: Star },
    { value: '100%', label: t('reviews.statEbay'), icon: Award },
    { value: '2D / 3D', label: t('reviews.statShipping'), icon: ShieldCheck },
  ]

  const highlights = [
    { title: t('reviews.card1Title'), body: t('reviews.card1Body') },
    { title: t('reviews.card3Title'), body: t('reviews.card3Body') },
  ]

  return (
    <section className="mt-24">
      <Reveal>
        <h2 className="text-sm font-semibold uppercase tracking-wide text-ink-muted">{t('reviews.eyebrow')}</h2>
        <p className="mt-2 text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">{t('reviews.title')}</p>
      </Reveal>

      <Reveal className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map(({ value, label, icon: Icon }) => (
          <div
            key={label}
            className="card-3d flex flex-col justify-between rounded-2xl border border-border bg-surface p-5 transition-all duration-300 hover:-translate-y-0.5 hover:border-accent/50"
          >
            <Icon className="h-5 w-5 text-accent" strokeWidth={1.75} aria-hidden="true" />
            <div className="mt-4">
              <p className="font-mono text-2xl font-extrabold text-ink sm:text-3xl">{value}</p>
              <p className="mt-1 text-xs leading-relaxed text-ink-muted">{label}</p>
            </div>
          </div>
        ))}
      </Reveal>

      <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
        {highlights.map((item, idx) => (
          <Reveal key={item.title} delayMs={idx * 80}>
            <div className="card-3d flex h-full flex-col rounded-2xl border border-border bg-surface-2/85 p-5 transition-all duration-300 hover:-translate-y-0.5 hover:border-accent/50">
              <div className="flex items-center gap-2 text-sm font-bold text-ink">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-success" strokeWidth={2} aria-hidden="true" />
                <span>{item.title}</span>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-ink-muted">{item.body}</p>
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  )
}
