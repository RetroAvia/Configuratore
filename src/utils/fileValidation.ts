/**
 * Caricamento e validazione delle immagini del cliente: tutto avviene nel
 * browser, il file non viene mai inviato altrove.
 */

import { sanitizeSvgText } from './svgCut'

/** Formati accettati senza riserve. */
const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/gif']
const SVG_TYPE = 'image/svg+xml'
const SVG_EXTENSION = /\.svg$/i

/**
 * Formati delle foto di iPhone. Safari (Mac e iPhone) li sa decodificare,
 * Chrome e Firefox no: si prova comunque, e se il browser non ce la fa si
 * mostra un messaggio dedicato invece di un generico "file danneggiato".
 * Dalla galleria dell'iPhone il problema non si pone: con l'`accept` del
 * campo file il telefono converte già la foto in JPEG.
 */
const HEIC_TYPES = ['image/heic', 'image/heif', 'image/heic-sequence', 'image/heif-sequence']
const HEIC_EXTENSION = /\.(heic|heif)$/i

/** Formati che possono contenere trasparenza (da conservare quando l'immagine viene ridotta). */
const ALPHA_TYPES = ['image/png', 'image/webp', 'image/avif', 'image/gif']
/** Estensioni usate per riconoscere un'immagine quando il sistema non ne dichiara il tipo (succede con alcune gallerie Android). */
const IMAGE_EXTENSION = /\.(jpe?g|png|webp|avif|gif|heic|heif)$/i

const MAX_FILE_SIZE_BYTES = 25 * 1024 * 1024 // 25 MB

/**
 * Lato lungo massimo dell'immagine tenuta in memoria per l'editing.
 *
 * Le foto dei telefoni moderni arrivano a 8.000 px e oltre (48 megapixel):
 * tenerne sei a piena risoluzione rallentava i telefoni, e su iPhone
 * "Duplica" falliva perché Safari non crea canvas oltre 16,7 megapixel.
 * 4.000 px sono comunque molto più di quanto serva sull'area più grande del
 * catalogo (la scocca del Game Boy Color, 2.519 px di altezza).
 */
export const MAX_IMAGE_DIMENSION = 4000

export class ImageLoadError extends Error {
  code: 'unsupported-type' | 'too-large' | 'decode-error' | 'heic-unsupported'
  /** Dati utili per ricostruire il messaggio nella lingua corrente (vedi `i18n/translations.ts`). */
  meta?: { fileType?: string; sizeMB?: string; maxMB?: string }
  constructor(code: ImageLoadError['code'], message: string, meta?: ImageLoadError['meta']) {
    super(message)
    this.code = code
    this.meta = meta
    this.name = 'ImageLoadError'
  }
}

function formatMegabytes(bytes: number): string {
  return (bytes / (1024 * 1024)).toFixed(1)
}

function isHeic(file: File): boolean {
  return HEIC_TYPES.includes(file.type) || HEIC_EXTENSION.test(file.name)
}

export function isSvgFile(file: File): boolean {
  return file.type === SVG_TYPE || SVG_EXTENSION.test(file.name)
}

export interface LoadImageOptions {
  allowSvg?: boolean
}

/** Verifica che il file sia un'immagine di un formato/dimensione supportati, lanciando un errore descrittivo altrimenti. */
export function assertValidImageFile(file: File, options: LoadImageOptions = {}): void {
  const knownType = ACCEPTED_TYPES.includes(file.type) || isHeic(file) || (Boolean(options.allowSvg) && isSvgFile(file))
  const untypedImage = file.type === '' && IMAGE_EXTENSION.test(file.name)
  if (!knownType && !untypedImage) {
    throw new ImageLoadError(
      'unsupported-type',
      options.allowSvg
        ? `Formato non supportato${file.type ? ` (${file.type})` : ''}. Usa JPG, PNG, WEBP o SVG.`
        : `Formato non supportato${file.type ? ` (${file.type})` : ''}. Usa un'immagine JPG, PNG o WEBP.`,
      { fileType: file.type },
    )
  }
  if (file.size > MAX_FILE_SIZE_BYTES) {
    throw new ImageLoadError(
      'too-large',
      `Il file è troppo grande (${formatMegabytes(file.size)} MB). Il limite è ${formatMegabytes(MAX_FILE_SIZE_BYTES)} MB.`,
      { sizeMB: formatMegabytes(file.size), maxMB: formatMegabytes(MAX_FILE_SIZE_BYTES) },
    )
  }
}

export interface LoadedFileImage {
  element: HTMLImageElement
  /** URL oggetto locale (blob:) — va rilasciato con URL.revokeObjectURL quando non serve più. */
  url: string
  width: number
  height: number
  isSvg?: boolean
}

function decodeImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('decode'))
    img.src = url
  })
}

/** Dimensioni ridotte in proporzione, con il lato lungo pari al massimo a `maxSide`. */
export function fitWithin(width: number, height: number, maxSide: number): { width: number; height: number } {
  const longest = Math.max(width, height)
  if (longest <= maxSide) return { width, height }
  const factor = maxSide / longest
  return { width: Math.max(1, Math.round(width * factor)), height: Math.max(1, Math.round(height * factor)) }
}

/**
 * Riduce un'immagine troppo grande ridisegnandola su un canvas. Restituisce
 * `null` se la riduzione non è necessaria o non riesce: in quel caso si
 * continua con l'originale, che funziona comunque.
 */
async function downscale(img: HTMLImageElement, file: File): Promise<LoadedFileImage | null> {
  const target = fitWithin(img.naturalWidth, img.naturalHeight, MAX_IMAGE_DIMENSION)
  if (target.width === img.naturalWidth && target.height === img.naturalHeight) return null

  const canvas = document.createElement('canvas')
  canvas.width = target.width
  canvas.height = target.height
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(img, 0, 0, target.width, target.height)

  // PNG, WEBP, AVIF e GIF possono avere trasparenza: restano PNG. Le foto
  // diventano JPEG di alta qualità. Se il browser non dichiara il tipo (succede
  // con alcune gallerie Android) si guarda l'estensione del nome.
  const keepsAlpha = file.type ? ALPHA_TYPES.includes(file.type) : /\.(png|webp|avif|gif)$/i.test(file.name)
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, keepsAlpha ? 'image/png' : 'image/jpeg', 0.92),
  )
  // Libera subito la memoria del canvas (su iPhone conta).
  canvas.width = 0
  canvas.height = 0
  if (!blob) return null

  const url = URL.createObjectURL(blob)
  try {
    const element = await decodeImage(url)
    return { element, url, width: element.naturalWidth, height: element.naturalHeight }
  } catch {
    URL.revokeObjectURL(url)
    return null
  }
}

/**
 * Carica un file immagine nel browser (senza mai inviarlo altrove) e ne
 * restituisce l'elemento `<img>` decodificato, pronto per essere disegnato
 * su canvas o mostrato a schermo. Le immagini oltre `MAX_IMAGE_DIMENSION`
 * vengono ridotte.
 *
 * Gli errori arrivano sempre come rifiuto della Promise (mai come eccezione
 * sincrona), così i `.catch(...)` di chi chiama li intercettano tutti.
 */
export async function loadImageFromFile(file: File, options: LoadImageOptions = {}): Promise<LoadedFileImage> {
  assertValidImageFile(file, options)

  if (options.allowSvg && isSvgFile(file)) {
    let cleanSvg: string
    try {
      const raw = await file.text()
      cleanSvg = sanitizeSvgText(raw)
    } catch {
      throw new ImageLoadError(
        'decode-error',
        "Impossibile leggere questo file SVG: verifica che sia un SVG valido.",
      )
    }
    const svgBlob = new Blob([cleanSvg], { type: SVG_TYPE })
    const url = URL.createObjectURL(svgBlob)
    try {
      const element = await decodeImage(url)
      return {
        element,
        url,
        width: element.naturalWidth || 1000,
        height: element.naturalHeight || 1000,
        isSvg: true,
      }
    } catch {
      URL.revokeObjectURL(url)
      throw new ImageLoadError('decode-error', 'Impossibile renderizzare questo file SVG.')
    }
  }

  const url = URL.createObjectURL(file)
  let element: HTMLImageElement
  try {
    element = await decodeImage(url)
  } catch {
    URL.revokeObjectURL(url)
    if (isHeic(file)) {
      throw new ImageLoadError(
        'heic-unsupported',
        'Questo browser non sa leggere le foto HEIC: convertila in JPG e riprova.',
      )
    }
    throw new ImageLoadError(
      'decode-error',
      "Impossibile leggere questa immagine: il file potrebbe essere danneggiato o non è realmente un'immagine.",
    )
  }

  const reduced = await downscale(element, file)
  if (reduced) {
    URL.revokeObjectURL(url)
    return reduced
  }
  return { element, url, width: element.naturalWidth, height: element.naturalHeight }
}
