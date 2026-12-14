import type { ProductConfig, SimpleClipShape } from '../types/product'
import type { LayerAdjustments } from '../types/layers'
import { getLayerAdjustments, toCanvasFilter } from '../types/layers'
import type { ImageTransform } from '../hooks/useImageTransform'
import { clipSimpleShape2D } from './clipShapes'

export interface CompositeLayer {
  element: HTMLImageElement
  /** Sorgente canvas alternativa pre-elaborata (es. quantizzata <=4 colori o incisione SVG). */
  sourceCanvas?: HTMLCanvasElement
  /** Dimensioni logiche del layer nel sistema dello stage (se diverse dalla sorgente elaborata). */
  drawWidth?: number
  drawHeight?: number
  transform: ImageTransform
  adjustments?: LayerAdjustments
}

interface RenderCompositeParams {
  product: ProductConfig
  baseImageEl: HTMLImageElement
  /** Tutti gli strati del collage, nell'ordine in cui vanno disegnati (il primo sotto, l'ultimo sopra). */
  layers: CompositeLayer[]
  overlayImageEl?: HTMLImageElement | null
  /** Mappa delle ombre della scocca (vedi `ProductConfig.shadingImage`). */
  shadingImageEl?: HTMLImageElement | null
  /** Colore esadecimale del filamento PLA da applicare su `baseImageEl` (custodie 3D). */
  baseTintColor?: string | null
}

/**
 * Crea una versione tinta di `baseImageEl` mantenendo ombre, rilievi PEI e
 * trasparenza esterna (usato dalle custodie 3D per mostrare dal vivo il PLA scelto).
 */
export function renderTintedBaseCanvas(
  baseImageEl: HTMLImageElement,
  width: number,
  height: number,
  hexColor: string,
): HTMLCanvasElement {
  const { canvas, ctx } = createCanvas(width, height)
  ctx.drawImage(baseImageEl, 0, 0, width, height)
  ctx.globalCompositeOperation = 'multiply'
  ctx.fillStyle = hexColor
  ctx.fillRect(0, 0, width, height)
  ctx.globalCompositeOperation = 'destination-in'
  ctx.drawImage(baseImageEl, 0, 0, width, height)
  ctx.globalCompositeOperation = 'source-over'
  return canvas
}

function createCanvas(width: number, height: number): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error("Impossibile creare il contesto di disegno per l'esportazione.")
  return { canvas, ctx }
}

function drawLayers(ctx: CanvasRenderingContext2D, layers: CompositeLayer[]) {
  for (const layer of layers) {
    const adj = getLayerAdjustments(layer.adjustments)
    const source: CanvasImageSource = layer.sourceCanvas ?? layer.element
    const w = layer.drawWidth ?? layer.element.naturalWidth
    const h = layer.drawHeight ?? layer.element.naturalHeight
    ctx.save()
    ctx.translate(layer.transform.x, layer.transform.y)
    ctx.rotate((layer.transform.rotation * Math.PI) / 180)
    ctx.scale(layer.transform.scale * (adj.flipX ? -1 : 1), layer.transform.scale * (adj.flipY ? -1 : 1))
    // Se la sorgente è già stata pre-elaborata in canvas (es. quantizzazione 4 colori), i filtri sono già inclusi
    ctx.filter = layer.sourceCanvas ? 'none' : toCanvasFilter(adj)
    ctx.drawImage(source, -w / 2, -h / 2, w, h)
    ctx.filter = 'none'
    ctx.restore()
  }
}

/**
 * Disegna gli strati del collage ritagliati sull'area personalizzabile, con
 * le ombre della scocca moltiplicate sopra SOLO dove c'è un'immagine del
 * cliente (dove l'area è scoperta resta la foto originale, intatta).
 *
 * Con la mappa delle ombre ogni strato viene preparato da solo, con gli
 * stessi passaggi dell'anteprima (`CollageLayerView` in
 * `ConfiguratorCanvas`): strato → ombre in "multiply" → ritaglio sulla
 * trasparenza dello strato stesso. Così anche i pixel semitrasparenti (loghi
 * PNG, bordi di un'immagine ruotata) escono identici all'anteprima.
 */
function renderCollage(
  width: number,
  height: number,
  outerShape: SimpleClipShape,
  layers: CompositeLayer[],
  shadingImageEl?: HTMLImageElement | null,
): HTMLCanvasElement {
  const { canvas, ctx } = createCanvas(width, height)
  ctx.save()
  clipSimpleShape2D(ctx, outerShape)

  if (!shadingImageEl) {
    drawLayers(ctx, layers)
  } else {
    const { canvas: layerCanvas, ctx: layerCtx } = createCanvas(width, height)
    for (const layer of layers) {
      layerCtx.globalCompositeOperation = 'source-over'
      layerCtx.clearRect(0, 0, width, height)
      drawLayers(layerCtx, [layer])
      // "multiply" scurisce dove la mappa è scura (bordi, rilievi, fessure) e
      // lascia invariato dove è bianca...
      layerCtx.globalCompositeOperation = 'multiply'
      layerCtx.drawImage(shadingImageEl, 0, 0, width, height)
      // ...ma rende opaco tutto il foglio: si riporta la trasparenza a quella
      // dello strato.
      layerCtx.globalCompositeOperation = 'destination-in'
      drawLayers(layerCtx, [layer])
      ctx.drawImage(layerCanvas, 0, 0)
    }
  }

  ctx.restore()
  return canvas
}

function toPngBlob(canvas: HTMLCanvasElement, errorMessage: string): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob)
      else reject(new Error(errorMessage))
    }, 'image/png')
  })
}

/**
 * Compone l'immagine finale ad alta risoluzione: sfondo del prodotto + TUTTI
 * gli strati del collage (nello stesso ordine dell'anteprima) ritagliati
 * sull'area personalizzabile + ombre della scocca + eventuale livello sopra
 * (es. cifre del display). Tutto avviene su un canvas offscreen, alla
 * risoluzione nativa della foto del prodotto.
 *
 * Per i prodotti con area "compound" (contorno + fori) gli strati vengono
 * ritagliati sul solo contorno esterno, poi per ogni foro si ridisegna sopra
 * un ritaglio della foto originale — la stessa tecnica dell'anteprima dal
 * vivo in `ConfiguratorCanvas`, così render e anteprima coincidono.
 */
export async function renderProductComposite({
  product,
  baseImageEl,
  layers,
  overlayImageEl,
  shadingImageEl,
  baseTintColor,
}: RenderCompositeParams): Promise<Blob> {
  const { width, height } = product.canvas
  const { canvas, ctx } = createCanvas(width, height)

  const baseSource: CanvasImageSource =
    baseTintColor && product.supportsBaseTint
      ? renderTintedBaseCanvas(baseImageEl, width, height, baseTintColor)
      : baseImageEl

  // 1. Foto del prodotto (eventualmente tinta col PLA scelto).
  ctx.drawImage(baseSource, 0, 0, width, height)

  // 2. Collage del cliente con le ombre della scocca.
  const outerShape = product.clipArea.type === 'compound' ? product.clipArea.outer : product.clipArea
  ctx.drawImage(renderCollage(width, height, outerShape, layers, shadingImageEl), 0, 0)

  // 3. Fori (schermo, tasti): si ridisegna sopra la foto originale.
  if (product.clipArea.type === 'compound') {
    for (const hole of product.clipArea.holes) {
      ctx.save()
      clipSimpleShape2D(ctx, hole)
      ctx.drawImage(baseSource, 0, 0, width, height)
      ctx.restore()
    }
  }

  // 4. Eventuale livello sopra (es. cifre del display LCD).
  if (overlayImageEl) {
    ctx.drawImage(overlayImageEl, 0, 0, width, height)
  }

  return toPngBlob(canvas, "L'esportazione dell'immagine non è riuscita.")
}

/**
 * Lato lungo massimo del file di stampa. Il file viene esportato fino a 4
 * volte la risoluzione della foto del prodotto (le immagini del cliente sono
 * spesso molto più definite), senza superare i limiti dei canvas su iPhone.
 */
const PRINT_MAX_SIDE = 4000

/**
 * File di stampa: SOLO la grafica del cliente, ritagliata sull'area
 * personalizzabile, con trasparenza fuori dall'area e nei fori (schermo,
 * tasti), senza foto del prodotto, senza ombre e senza cifre del display.
 * È il file che serve a RetroAvia per realizzare il pezzo: il render è
 * un'anteprima, questo è il materiale di lavoro.
 */
export async function renderPrintFile(product: ProductConfig, layers: CompositeLayer[]): Promise<Blob> {
  const outer = product.clipArea.type === 'compound' ? product.clipArea.outer : product.clipArea
  const bounds = simpleShapeBounds(outer)
  const factor = Math.max(1, Math.min(4, PRINT_MAX_SIDE / Math.max(bounds.width, bounds.height)))
  const width = Math.round(bounds.width * factor)
  const height = Math.round(bounds.height * factor)
  const { canvas, ctx } = createCanvas(width, height)

  ctx.scale(factor, factor)
  ctx.translate(-bounds.x, -bounds.y)
  ctx.imageSmoothingQuality = 'high'

  ctx.save()
  clipSimpleShape2D(ctx, outer)
  drawLayers(ctx, layers)
  ctx.restore()

  if (product.clipArea.type === 'compound') {
    ctx.globalCompositeOperation = 'destination-out'
    for (const hole of product.clipArea.holes) {
      ctx.save()
      clipSimpleShape2D(ctx, hole)
      ctx.fillRect(bounds.x, bounds.y, bounds.width, bounds.height)
      ctx.restore()
    }
    ctx.globalCompositeOperation = 'source-over'
  }

  return toPngBlob(canvas, 'La generazione del file di stampa non è riuscita.')
}

/** Rettangolo che racchiude una forma semplice, in pixel della foto del prodotto. */
function simpleShapeBounds(shape: SimpleClipShape): { x: number; y: number; width: number; height: number } {
  switch (shape.type) {
    case 'rect':
      return { x: shape.x, y: shape.y, width: shape.width, height: shape.height }
    case 'ellipse':
      return { x: shape.cx - shape.rx, y: shape.cy - shape.ry, width: shape.rx * 2, height: shape.ry * 2 }
    case 'polygon': {
      const xs = shape.points.map((point) => point[0])
      const ys = shape.points.map((point) => point[1])
      const x = Math.min(...xs)
      const y = Math.min(...ys)
      return { x, y, width: Math.max(...xs) - x, height: Math.max(...ys) - y }
    }
  }
}

/** Avvia il download di un Blob nel browser dell'utente, con il nome file indicato. */
export function downloadBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  document.body.appendChild(link)
  link.click()
  link.remove()
  // Rilascia l'URL oggetto dopo un istante, per dare tempo al browser di avviare il download.
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
