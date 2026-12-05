import { ImagePlus, UploadCloud } from 'lucide-react'
import { useLanguage } from '../../i18n/useLanguage'

interface UploadPromptProps {
  isDraggingFile: boolean
  errorMessage?: string | null
  /**
   * Quando true, mostra un badge compatto e flottante invece di un overlay a
   * tutto schermo. Serve per i prodotti con area di ritaglio "composta"
   * (es. Game Boy Color/Advance, dove l'immagine copre l'intera scocca): in
   * quei casi coprire tutta l'area con un overlay pieno nasconderebbe la
   * vera foto del prodotto prima ancora che l'utente carichi qualcosa —
   * l'invito a caricare deve restare un piccolo suggerimento sopra alla
   * scocca ben visibile, non una tinta unita che la sostituisce.
   */
  compact?: boolean
}

/**
 * Messaggio mostrato all'interno dell'area di ritaglio prima che l'utente
 * carichi un'immagine. Eredita automaticamente la forma esatta dello
 * schermo/quadrante perché viene renderizzato come figlio del contenitore
 * già ritagliato (`clip-path`) in ConfiguratorCanvas.
 */
export default function UploadPrompt({ isDraggingFile, errorMessage, compact = false }: UploadPromptProps) {
  const { t } = useLanguage()
  if (compact) {
    return (
      <div className="absolute inset-0 flex items-center justify-center p-3">
        <div
          className={`flex flex-col items-center gap-1 rounded-2xl px-4 py-3 text-center shadow-xl backdrop-blur-sm transition-colors ${
            isDraggingFile ? 'bg-primary/70' : 'bg-black/55'
          }`}
        >
          {isDraggingFile ? (
            <UploadCloud className="h-6 w-6 text-accent" strokeWidth={1.75} aria-hidden="true" />
          ) : (
            <ImagePlus className="h-6 w-6 text-accent" strokeWidth={1.75} aria-hidden="true" />
          )}
          <p className="text-[0.8em] font-semibold leading-tight text-white">
            {isDraggingFile ? t('uploadPrompt.compactDrop') : t('uploadPrompt.compactTap')}
          </p>
          <p className="text-[0.62em] leading-tight text-white/70">{t('uploadPrompt.formats')}</p>
          {errorMessage && (
            <p role="alert" className="mt-1 max-w-[16em] text-[0.62em] font-medium leading-tight text-danger">
              {errorMessage}
            </p>
          )}
        </div>
      </div>
    )
  }

  return (
    <div
      className={`absolute inset-0 flex flex-col items-center justify-center gap-2 p-3 text-center transition-colors ${
        isDraggingFile ? 'bg-primary/30' : 'bg-black/45'
      }`}
    >
      {isDraggingFile ? (
        <UploadCloud className="h-8 w-8 text-accent" strokeWidth={1.75} aria-hidden="true" />
      ) : (
        <ImagePlus className="h-8 w-8 text-accent" strokeWidth={1.75} aria-hidden="true" />
      )}
      <p className="text-[0.85em] font-semibold leading-tight text-white">
        {isDraggingFile ? t('uploadPrompt.fullDrop') : t('uploadPrompt.fullDrag')}
      </p>
      <p className="text-[0.7em] leading-tight text-white/75">{t('uploadPrompt.orTap')}</p>
      <p className="text-[0.6em] leading-tight text-white/55">{t('uploadPrompt.formats')}</p>
      {errorMessage && (
        <p role="alert" className="mt-1 max-w-[90%] text-[0.65em] font-medium leading-tight text-danger">
          {errorMessage}
        </p>
      )}
    </div>
  )
}
