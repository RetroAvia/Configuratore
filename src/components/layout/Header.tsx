import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Volume2, VolumeX, ExternalLink } from 'lucide-react'
import InstagramIcon from '../icons/InstagramIcon'
import LanguageSwitcher from './LanguageSwitcher'
import { useLanguage } from '../../i18n/useLanguage'
import { RETROAVIA_GALLERY_URL, RETROAVIA_HOME_URL, RETROAVIA_INSTAGRAM_PROFILE } from '../../config/site'
import { isSoundMuted, onSoundMutedChange, playClick, toggleSoundMuted } from '../../utils/sound'

export default function Header() {
  // Lo stato iniziale è già quello salvato: partendo da "attivo" l'icona
  // cambiava visibilmente subito dopo il caricamento.
  const [muted, setMuted] = useState(isSoundMuted)
  const { t } = useLanguage()

  useEffect(() => onSoundMutedChange(setMuted), [])

  return (
    <header className="glass-surface sticky top-0 z-40 border-b border-border/60">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link
          to="/"
          onClick={() => playClick()}
          className="flex items-center gap-2.5 rounded-lg text-lg font-extrabold tracking-tight text-ink transition-opacity hover:opacity-80"
        >
          {/* Il logo a piena risoluzione (512px, 256 KB) veniva scaricato su
              ogni pagina per essere mostrato in 36 pixel: questa versione
              ridotta pesa circa quaranta volte meno. */}
          <img
            src="/logo-128.webp"
            alt="RetroAvia"
            width={36}
            height={36}
            className="h-9 w-9 rounded-xl object-cover shadow-[0_0_0_1px_rgba(255,255,255,0.06)]"
          />
          <span>
            RetroAvia <span className="text-accent">Lab</span>
          </span>
        </Link>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <a
            href={RETROAVIA_HOME_URL}
            target="_blank"
            rel="noreferrer"
            className="hidden items-center gap-1.5 rounded-full border border-border/80 bg-surface-2/60 px-3 py-1.5 text-xs font-medium text-ink-muted transition-colors hover:border-accent/50 hover:text-ink md:inline-flex"
          >
            {t('header.homeSite')}
            <ExternalLink className="h-3 w-3 opacity-70" aria-hidden="true" />
          </a>
          <a
            href={RETROAVIA_GALLERY_URL}
            target="_blank"
            rel="noreferrer"
            className="hidden items-center gap-1.5 rounded-full border border-border/80 bg-surface-2/60 px-3 py-1.5 text-xs font-medium text-ink-muted transition-colors hover:border-accent/50 hover:text-ink sm:inline-flex"
          >
            {t('header.gallery')}
            <ExternalLink className="h-3 w-3 opacity-70" aria-hidden="true" />
          </a>
          <a
            href={RETROAVIA_INSTAGRAM_PROFILE}
            target="_blank"
            rel="noreferrer"
            aria-label={t('header.instagramAria')}
            title={t('header.instagramTitle')}
            className="grid h-10 w-10 place-items-center rounded-full border border-border text-ink-muted transition-colors hover:border-primary/60 hover:text-primary"
          >
            <InstagramIcon className="h-5 w-5" />
          </a>
          <button
            type="button"
            onClick={() => setMuted(toggleSoundMuted())}
            aria-label={muted ? t('header.unmute') : t('header.mute')}
            title={muted ? t('header.unmute') : t('header.mute')}
            className="grid h-10 w-10 place-items-center rounded-full border border-border text-ink-muted transition-colors hover:border-primary/60 hover:text-primary"
          >
            {muted ? (
              <VolumeX className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            ) : (
              <Volume2 className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            )}
          </button>
          <LanguageSwitcher />
        </div>
      </div>
    </header>
  )
}
