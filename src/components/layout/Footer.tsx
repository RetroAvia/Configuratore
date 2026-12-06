import InstagramIcon from '../icons/InstagramIcon'
import { useLanguage } from '../../i18n/useLanguage'
import {
  RETROAVIA_EBAY_URL,
  RETROAVIA_GALLERY_URL,
  RETROAVIA_GAME_URL,
  RETROAVIA_HOME_URL,
  RETROAVIA_INSTAGRAM_HANDLE,
  RETROAVIA_INSTAGRAM_PROFILE,
  RETROAVIA_WALLAPOP_URL,
} from '../../config/site'
import { playClick } from '../../utils/sound'

export default function Footer() {
  const { t } = useLanguage()
  return (
    <footer className="border-t border-border/80 py-14">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div
          className="relative overflow-hidden rounded-3xl border border-border p-8 sm:p-10"
          style={{ backgroundImage: 'linear-gradient(135deg, rgba(193,39,45,0.14), rgba(232,176,75,0.08))' }}
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-10 -top-16 h-48 w-48 rounded-full opacity-40 blur-3xl"
            style={{ backgroundImage: 'linear-gradient(135deg, rgba(193,39,45,0.5), rgba(232,176,75,0.4))' }}
          />
          <div className="relative flex flex-col items-center gap-5 text-center sm:flex-row sm:justify-between sm:text-left">
            <div className="flex items-center gap-4">
              <img
                src="/logo-128.webp"
                alt="RetroAvia"
                width={64}
                height={64}
                loading="lazy"
                className="h-16 w-16 rounded-2xl shadow-[0_0_0_1px_rgba(255,255,255,0.08)]"
              />
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-accent">{t('footer.eyebrow')}</p>
                <h2 className="text-xl font-extrabold tracking-tight text-ink">RetroAvia</h2>
                <p className="mt-1 text-sm text-ink-muted">{t('footer.subtitle')}</p>
              </div>
            </div>
            <a
              href={RETROAVIA_INSTAGRAM_PROFILE}
              target="_blank"
              rel="noreferrer"
              onClick={() => playClick()}
              className="inline-flex shrink-0 items-center gap-2 rounded-full px-5 py-3 text-sm font-bold text-white shadow-lg shadow-primary/20 transition-all hover:brightness-110 active:scale-[0.98]"
              style={{ backgroundImage: 'linear-gradient(90deg, #c1272d, #e8b04b)' }}
            >
              <InstagramIcon className="h-4 w-4" />@{RETROAVIA_INSTAGRAM_HANDLE}
            </a>
          </div>
        </div>

        <nav
          aria-label="RetroAvia Ecosystem"
          className="mt-8 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs font-medium text-ink-muted"
        >
          <a href={RETROAVIA_HOME_URL} target="_blank" rel="noreferrer" className="transition-colors hover:text-accent">
            {t('footer.ecosystemHome')}
          </a>
          <span aria-hidden="true" className="text-border">•</span>
          <a href={RETROAVIA_GALLERY_URL} target="_blank" rel="noreferrer" className="transition-colors hover:text-accent">
            {t('footer.ecosystemGallery')}
          </a>
          <span aria-hidden="true" className="text-border">•</span>
          <a href={RETROAVIA_GAME_URL} target="_blank" rel="noreferrer" className="transition-colors hover:text-accent">
            {t('footer.ecosystemGame')}
          </a>
          <span aria-hidden="true" className="text-border">•</span>
          <a href={RETROAVIA_EBAY_URL} target="_blank" rel="noreferrer" className="transition-colors hover:text-accent">
            eBay
          </a>
          <span aria-hidden="true" className="text-border">•</span>
          <a href={RETROAVIA_WALLAPOP_URL} target="_blank" rel="noreferrer" className="transition-colors hover:text-accent">
            Wallapop
          </a>
        </nav>

        <div className="mt-5 text-center text-sm text-ink-muted">
          <p>{t('footer.hobbyNote')}</p>
          <p className="mt-1">{t('footer.privacyNote')}</p>
          <p className="mt-1">{t('footer.copyright', { year: new Date().getFullYear() })}</p>
        </div>
      </div>
    </footer>
  )
}
