import type { ImageTransform } from '../hooks/useImageTransform'

/** Immagine dell'utente decodificata e pronta per essere disegnata (su schermo o su canvas). */
export interface LoadedUserImage {
  /** Identificativo dell'immagine (il suo URL oggetto locale): cambia solo quando viene caricato un nuovo file. */
  key: string
  element: HTMLImageElement
  width: number
  height: number
  /** True se lo strato proviene da un file vettoriale `.svg` (usato per taglio/incisione 3D). */
  isSvg?: boolean
}

/** Regolazioni visive non distruttive applicate allo strato (anteprima + render + file di stampa). */
export interface LayerAdjustments {
  /** Luminosità in percentuale (50–150, default 100). */
  brightness: number
  /** Contrasto in percentuale (50–150, default 100). */
  contrast: number
  /** Saturazione in percentuale (0–200, default 100). */
  saturation: number
  /** Specchia orizzontalmente. */
  flipX: boolean
  /** Specchia verticalmente. */
  flipY: boolean
}

export const DEFAULT_ADJUSTMENTS: LayerAdjustments = {
  brightness: 100,
  contrast: 100,
  saturation: 100,
  flipX: false,
  flipY: false,
}

export type TextLayerFont = 'sans' | 'mono' | 'display'

/** Metadati di un livello di testo personalizzato (rasterizzato su canvas trasparente). */
export interface TextLayerMeta {
  text: string
  color: string
  font: TextLayerFont
  outline: boolean
}

/**
 * Un singolo "strato" immagine posizionabile all'interno dell'area
 * personalizzabile del prodotto. Il configuratore supporta più strati
 * contemporaneamente (un vero e proprio collage): ognuno ha la propria
 * immagine, trasformazione e regolazioni indipendenti.
 */
export interface ImageLayer {
  /** Identificativo univoco dello strato, stabile per tutta la sua vita anche se l'immagine viene sostituita. */
  id: string
  image: LoadedUserImage
  transform: ImageTransform
  adjustments?: LayerAdjustments
  textMeta?: TextLayerMeta
}

export function getLayerAdjustments(adjustments?: LayerAdjustments): LayerAdjustments {
  return adjustments ?? DEFAULT_ADJUSTMENTS
}

export function sameAdjustments(a?: LayerAdjustments, b?: LayerAdjustments): boolean {
  const la = getLayerAdjustments(a)
  const lb = getLayerAdjustments(b)
  return (
    la.brightness === lb.brightness &&
    la.contrast === lb.contrast &&
    la.saturation === lb.saturation &&
    la.flipX === lb.flipX &&
    la.flipY === lb.flipY
  )
}

export function hasCustomAdjustments(adjustments?: LayerAdjustments): boolean {
  return !sameAdjustments(adjustments, DEFAULT_ADJUSTMENTS)
}

/** Stringa `filter` valida sia in CSS sia in `CanvasRenderingContext2D.filter`. */
export function toCanvasFilter(adjustments?: LayerAdjustments): string {
  const { brightness, contrast, saturation } = getLayerAdjustments(adjustments)
  if (brightness === 100 && contrast === 100 && saturation === 100) return 'none'
  return `brightness(${brightness}%) contrast(${contrast}%) saturate(${saturation}%)`
}
