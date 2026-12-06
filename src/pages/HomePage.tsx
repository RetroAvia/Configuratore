import { ArrowDown, PackageCheck, ShieldCheck, Star } from 'lucide-react'
import { categories } from '../data/categories'
import CategoryCard from '../components/cards/CategoryCard'
import Gallery from '../components/gallery/Gallery'
import HowItWorks from '../components/home/HowItWorks'
import ReviewsSection from '../components/home/ReviewsSection'
import FaqSection from '../components/home/FaqSection'
import Reveal from '../components/common/Reveal'
import { usePageMeta } from '../hooks/usePageMeta'
import { useLanguage } from '../i18n/useLanguage'

export default function HomePage() {
  const { t } = useLanguage()
  usePageMeta({
    title: t('home.metaTitle'),
    description: t('home.metaDescription'),
    path: '/',
  })

  return (
    <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
      <div className="relative overflow-hidden">
        {/*
          Alone di colore ambientale dietro al testo dell'hero: solo
          decorativo, ignorato dagli screen reader. Ogni macchia è un
          gradiente radiale con dimensione `closest-side`, che per
          definizione arriva a trasparenza ESATTA (zero, non "quasi zero")
          esattamente al bordo più vicino di questo riquadro — un fatto
          matematico del gradiente, non un'approssimazione visiva. Per
          questo si fonde sempre con lo sfondo della pagina, qualunque sia
          l'altezza reale dell'hero: il tentativo precedente (cerchi sfocati
          con `blur` + `overflow-hidden`, poi una maschera) tagliava invece
          il colore di netto proprio sul bordo, lasciando uno spigolo
          visibile.
        */}
        <div
          aria-hidden="true"
          className="animate-drift-a pointer-events-none absolute inset-0 -z-10"
          style={{ backgroundImage: 'radial-gradient(ellipse closest-side at 20% 20%, rgba(193,39,45,0.32), transparent)' }}
        />
        <div
          aria-hidden="true"
          className="animate-drift-b pointer-events-none absolute inset-0 -z-10"
          style={{ backgroundImage: 'radial-gradient(ellipse closest-side at 82% 60%, rgba(232,176,75,0.26), transparent)' }}
        />

        <div className="mx-auto max-w-2xl text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-4 py-1.5 text-xs font-semibold uppercase tracking-wide text-accent">
            {t('home.badge')}
          </span>
          <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-ink sm:text-5xl">
            {t('home.heroTitlePrefix')}{' '}
            <span
              className="animate-text-shimmer bg-clip-text text-transparent"
              style={{ backgroundImage: 'linear-gradient(90deg, #c1272d, #e8b04b, #f6efe4, #e8b04b, #c1272d)' }}
            >
              {t('home.heroTitleHighlight')}
            </span>
          </h1>
          <p className="mt-5 text-lg leading-relaxed text-ink-muted">{t('home.heroSubtitle')}</p>
          <a
            href="#categorie"
            className="mt-8 inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-bold text-white shadow-lg shadow-primary/20 transition-all hover:brightness-110 active:scale-[0.98]"
            style={{ backgroundImage: 'linear-gradient(90deg, #c1272d, #e8b04b)' }}
          >
            {t('home.cta')}
            <ArrowDown className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
          </a>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs font-medium text-ink-muted">
            <span className="inline-flex items-center gap-1.5">
              <PackageCheck className="h-3.5 w-3.5 text-accent" strokeWidth={1.75} aria-hidden="true" />
              {t('home.trustOrders')}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Star className="h-3.5 w-3.5 text-accent" strokeWidth={1.75} aria-hidden="true" />
              {t('home.trustRating')}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-accent" strokeWidth={1.75} aria-hidden="true" />
              {t('home.trustShipping')}
            </span>
          </div>
        </div>
      </div>

      <Reveal className="mt-16">
        <h2 id="categorie" className="scroll-mt-24 text-sm font-semibold uppercase tracking-wide text-ink-muted">
          {t('home.chooseCategory')}
        </h2>
        {/* Due colonne: con tre la griglia lasciava una colonna vuota. */}
        <div className="mt-4 grid grid-cols-1 gap-6 sm:grid-cols-2">
          {categories.map((category) => (
            <CategoryCard key={category.slug} category={category} />
          ))}
        </div>
      </Reveal>

      <HowItWorks />

      <Gallery />

      <ReviewsSection />

      <FaqSection />
    </div>
  )
}
