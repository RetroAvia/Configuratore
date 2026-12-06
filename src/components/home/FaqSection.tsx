import { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import Reveal from '../common/Reveal'
import { useLanguage } from '../../i18n/useLanguage'
import { playClick } from '../../utils/sound'

export default function FaqSection() {
  const { t } = useLanguage()
  const [openIndex, setOpenIndex] = useState<number | null>(0)

  const items = [2, 3, 4, 5].map((n) => ({
    q: t(`faq.q${n}` as Parameters<typeof t>[0]),
    a: t(`faq.a${n}` as Parameters<typeof t>[0]),
  }))

  return (
    <section className="mt-24">
      <Reveal>
        <h2 className="text-sm font-semibold uppercase tracking-wide text-ink-muted">{t('faq.eyebrow')}</h2>
        <p className="mt-2 text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">{t('faq.title')}</p>
      </Reveal>

      <div className="mt-8 space-y-3">
        {items.map((item, idx) => {
          const isOpen = openIndex === idx
          return (
            <div
              key={item.q}
              className="card-3d overflow-hidden rounded-2xl border border-border bg-surface transition-all duration-300 hover:border-accent/55"
            >
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => {
                  playClick()
                  setOpenIndex((cur) => (cur === idx ? null : idx))
                }}
                className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-bold text-ink sm:text-base"
              >
                <span>{item.q}</span>
                <ChevronDown
                  className={`h-4 w-4 shrink-0 text-accent transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`}
                  strokeWidth={2}
                  aria-hidden="true"
                />
              </button>
              {isOpen && (
                <div className="border-t border-border/70 px-5 py-4 text-sm leading-relaxed text-ink-muted">
                  {item.a}
                </div>
              )}
            </div>
          )
        })}
      </div>
    </section>
  )
}
