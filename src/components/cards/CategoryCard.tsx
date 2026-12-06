import type { CSSProperties, PointerEvent as ReactPointerEvent } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import type { CategoryConfig } from '../../types/product'
import { useLanguage } from '../../i18n/useLanguage'
import { getProductsByCategory } from '../../data/products'
import { DataIcon } from '../icons/UiIcon'

interface CategoryCardProps {
  category: CategoryConfig
}

const BRAND_GRADIENT = 'linear-gradient(135deg, #c1272d, #e8b04b)'

function handleTiltMove(e: ReactPointerEvent<HTMLAnchorElement>) {
  if (e.pointerType !== 'mouse') return
  const el = e.currentTarget
  const r = el.getBoundingClientRect()
  const px = (e.clientX - r.left) / r.width
  const py = (e.clientY - r.top) / r.height
  const rx = (0.5 - py) * 7
  const ry = (px - 0.5) * 7
  el.style.setProperty('--glare-x', `${(px * 100).toFixed(1)}%`)
  el.style.setProperty('--glare-y', `${(py * 100).toFixed(1)}%`)
  el.style.transform = `perspective(900px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateY(-5px)`
}

function handleTiltLeave(e: ReactPointerEvent<HTMLAnchorElement>) {
  e.currentTarget.style.transform = ''
}

export default function CategoryCard({ category }: CategoryCardProps) {
  const { t, tr } = useLanguage()
  const products = getProductsByCategory(category.slug)
  const modelsCount = products.length

  return (
    <Link
      to={`/${category.slug}`}
      onPointerMove={handleTiltMove}
      onPointerLeave={handleTiltLeave}
      className="tilt-glare group relative flex flex-col overflow-hidden rounded-3xl border border-border bg-surface p-7 shadow-[inset_0_1px_0_rgba(255,255,255,0.06),0_18px_36px_-18px_rgba(0,0,0,0.75)] transition-[border-color,box-shadow] duration-300 ease-fluid hover:border-primary/60 hover:shadow-[inset_0_1px_0_rgba(232,176,75,0.22),0_25px_50px_-12px_rgba(193,39,45,0.18)] sm:p-8"
      style={{ transition: 'transform 160ms ease-out, border-color 300ms ease, box-shadow 300ms ease' } as CSSProperties}
    >
      {/* Alone di colore sempre leggermente visibile (non solo in hover): dà profondità al riquadro anche a riposo, invece di un unico piano di colore piatto. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-10 -top-14 h-44 w-44 rounded-full opacity-[0.14] blur-3xl transition-opacity duration-500 ease-fluid group-hover:opacity-40"
        style={{ backgroundImage: BRAND_GRADIENT }}
      />

      {/* I modelli veri della categoria, al posto di una sola emoji: si capisce
          subito cosa si può personalizzare. */}
      <div aria-hidden="true" className="mb-5 flex items-end gap-3">
        <span
          className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl text-white shadow-lg shadow-primary/20 ring-1 ring-white/10 transition-transform duration-500 ease-fluid group-hover:scale-105 group-hover:-rotate-3"
          style={{ backgroundImage: BRAND_GRADIENT }}
        >
          <DataIcon icon={category.icon} className="h-7 w-7 text-white" strokeWidth={1.75} />
        </span>
        {products.slice(0, 3).map((product) => (
          <img
            key={product.slug}
            src={product.thumbnail}
            alt=""
            width={64}
            height={64}
            loading="lazy"
            decoding="async"
            className="h-16 w-16 rounded-2xl bg-surface-2 object-contain p-1.5 ring-1 ring-white/5 transition-transform duration-500 ease-fluid group-hover:-translate-y-1"
          />
        ))}
      </div>

      <h2 className="text-xl font-bold text-ink">{tr(category.name, category.nameI18n)}</h2>
      <p className="mt-2 flex-1 text-sm leading-relaxed text-ink-muted">
        {tr(category.description, category.descriptionI18n)}
      </p>

      <div className="mt-6 flex items-center justify-between border-t border-border/70 pt-4">
        <span className="text-xs font-medium text-ink-muted">{t('categoryCard.modelsCount', { count: modelsCount })}</span>
        <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-accent transition-transform duration-500 ease-fluid group-hover:translate-x-1.5">
          {t('categoryCard.explore')}
          <ArrowRight className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
        </span>
      </div>
    </Link>
  )
}
