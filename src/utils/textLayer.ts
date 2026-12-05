import type { LoadedUserImage, TextLayerFont, TextLayerMeta } from '../types/layers'

const FONT_FAMILIES: Record<TextLayerFont, string> = {
  sans: '"Inter", system-ui, -apple-system, sans-serif',
  mono: '"JetBrains Mono", ui-monospace, monospace',
  display: 'Impact, "Arial Black", "Inter", sans-serif',
}

export const TEXT_COLOR_SWATCHES = ['#ffffff', '#e8b04b', '#c1272d', '#38bdf8', '#4ade80', '#111111'] as const

/**
 * Rasterizza un testo personalizzato su un canvas trasparente ad alta risoluzione
 * restituendo una `LoadedUserImage` compatibile con tutto il motore collage,
 * con il calcolo delle ombre e con il file di stampa a 4000 px.
 */
export async function renderTextLayerImage(meta: TextLayerMeta): Promise<LoadedUserImage> {
  const clean = meta.text.trim()
  if (!clean) {
    throw new Error('Inserisci un testo prima di aggiungerlo.')
  }

  const fontSize = 148
  const padX = 48
  const padY = 44
  const fontSpec = `800 ${fontSize}px ${FONT_FAMILIES[meta.font]}`

  const measureCanvas = document.createElement('canvas')
  const measureCtx = measureCanvas.getContext('2d')
  if (!measureCtx) throw new Error('Impossibile creare il contesto di testo.')
  measureCtx.font = fontSpec
  const metrics = measureCtx.measureText(clean)

  const textWidth = Math.ceil(metrics.width)
  const ascent = Math.ceil(metrics.actualBoundingBoxAscent || fontSize * 0.8)
  const descent = Math.ceil(metrics.actualBoundingBoxDescent || fontSize * 0.22)
  const width = Math.max(220, textWidth + padX * 2)
  const height = Math.max(160, ascent + descent + padY * 2)

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Impossibile creare il contesto di testo.')

  ctx.font = fontSpec
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.lineJoin = 'round'

  const cx = width / 2
  const cy = height / 2

  if (meta.outline) {
    const isDarkFill = meta.color.toLowerCase() === '#111111'
    ctx.strokeStyle = isDarkFill ? 'rgba(255, 255, 255, 0.92)' : 'rgba(12, 10, 9, 0.92)'
    ctx.lineWidth = Math.round(fontSize * 0.12)
    ctx.strokeText(clean, cx, cy)
  }

  ctx.fillStyle = meta.color
  ctx.fillText(clean, cx, cy)

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((result) => {
      if (result) resolve(result)
      else reject(new Error('Impossibile generare il livello di testo.'))
    }, 'image/png')
  })

  const url = URL.createObjectURL(blob)
  const element = await new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('Impossibile decodificare il livello di testo.'))
    }
    img.src = url
  })

  return {
    key: url,
    element,
    width: element.naturalWidth || width,
    height: element.naturalHeight || height,
  }
}
