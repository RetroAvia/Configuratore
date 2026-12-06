import type { CSSProperties, PointerEvent as ReactPointerEvent } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import type { ProductConfig } from '../../types/product'
import { formatTotal, getStartingPrice } from '../../utils/pricing'
import { useLanguage } from '../../i18n/useLanguage'

interface ProductCardProps {
  product: ProductConfig
}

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

export default function ProductCard({ product }: ProductCardProps) {
  const { t, tr, locale } = useLanguage()
  const startingPrice = product.pricing ? getStartingPrice(product.pricing) : null

  return (
    <Link
      to={`/${product.categorySlug}/${product.slug}`}
      onPointerMove={handleTiltMove}
      onPointerLeave={handleTiltLeave}
      className="tilt-glare group flex flex-col overflow-hidden rounded-3xl border border-border bg-surface shadow-[inset_0_1px_0_rgba(255,255,255,0.06),0_18px_36px_-18px_rgba(0,0,0,0.75)] hover:border-primary/60 hover:shadow-[inset_0_1px_0_rgba(232,176,75,0.2),0_25px_50px_-12px_rgba(193,39,45,0.18)]"
      style={{ transition: 'transform 160ms ease-out, border-color 300ms ease, box-shadow 300ms ease' } as CSSProperties}
    >
      <div className="relative flex aspect-[4/5] items-center justify-center overflow-hidden bg-surface-2 p-6">
        {/* `width`/`height` non impostano la dimensione (ci pensano le classi):
            comunicano al browser le PROPORZIONI, così lo spazio viene riservato
            prima che l'immagine arrivi e la pagina non "salta" durante il
            caricamento — cosa che Google misura e penalizza. */}
        <img
          src={product.thumbnail}
          alt={product.name}
          width={480}
          height={600}
          className="h-full w-full object-contain transition-transform duration-500 ease-fluid group-hover:scale-110"
          loading="lazy"
          decoding="async"
        />
        {startingPrice !== null && (
          <span className="absolute right-3 top-3 rounded-full border border-border bg-page/80 px-3 py-1 text-xs font-bold text-accent shadow-lg backdrop-blur-sm">
            {t('productCard.fromPrice', { price: formatTotal(startingPrice, locale) })}
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col p-5">
        <h3 className="text-lg font-bold text-ink">{product.name}</h3>
        <p className="mt-1 flex-1 text-sm leading-relaxed text-ink-muted">{tr(product.description, product.descriptionI18n)}</p>
        <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-accent transition-transform duration-500 ease-fluid group-hover:translate-x-1.5">
          {t('productCard.customizeNow')}
          <ArrowRight className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
        </span>
      </div>
    </Link>
  )
}
