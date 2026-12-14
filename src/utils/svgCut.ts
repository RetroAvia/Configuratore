/**
 * Sanitizzazione sicura di file SVG caricati dall'utente e simulazione
 * visiva in tempo reale del taglio/incisione 3D (in incavo stile Pokémon
 * oppure rilievo sporgente stile Scudo Zelda) sul filamento PLA scelto.
 */

export type SvgCutEffect = 'incavo' | 'rilievo'

export interface SvgCutPreset {
  id: string
  name: string
  nameI18n: { en: string; es: string; fr: string }
  svg: string
}

/**
 * 3 stemmi SVG vettoriali pronti da provare subito nella modalità Taglio SVG,
 * così l'utente può vedere l'effetto incavo/rilievo in 1 clic anche senza
 * avere ancora il proprio `.svg` sottomano.
 */
export const SVG_CUT_PRESETS: SvgCutPreset[] = [
  {
    id: 'svg-shield',
    name: 'Stemma Scudo',
    nameI18n: { en: 'Shield Crest', es: 'Escudo Heráldico', fr: 'Blason Bouclier' },
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 280" width="900" height="1050"><path d="M120 14 L218 48 V132 C218 196 174 242 120 266 C66 242 22 196 22 132 V48 Z M120 42 L48 67 V132 C48 181 80 217 120 237 C160 217 192 181 192 132 V67 Z M120 74 L154 134 H86 Z M90 146 L120 198 L150 146 Z" fill="#111111" fill-rule="evenodd"/></svg>`,
  },
  {
    id: 'svg-bolt',
    name: 'Saetta Retro',
    nameI18n: { en: 'Retro Bolt', es: 'Rayo Retro', fr: 'Éclair Rétro' },
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" width="900" height="900"><path d="M138 18 L52 132 H112 L94 222 L188 104 H126 Z" fill="#111111"/></svg>`,
  },
  {
    id: 'svg-heart',
    name: 'Cuore 8-Bit',
    nameI18n: { en: '8-Bit Heart', es: 'Corazón 8-Bit', fr: 'Cœur 8-Bit' },
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 200" width="900" height="818"><path d="M40 20 H80 V40 H100 V60 H120 V40 H140 V20 H180 V40 H200 V100 H180 V120 H160 V140 H140 V160 H120 V180 H100 V160 H80 V140 H60 V120 H40 V100 H20 V40 H40 Z" fill="#111111"/></svg>`,
  },
]

/**
 * Rimuove tag/script pericolosi da un `.svg` caricato dall'utente e garantisce
 * dimensioni esplicite in px per una rasterizzazione nitida su tutti i browser.
 */
export function sanitizeSvgText(rawSvg: string): string {
  const parser = new DOMParser()
  const doc = parser.parseFromString(rawSvg, 'image/svg+xml')
  const parserErr = doc.querySelector('parsererror')
  const svgEl = doc.documentElement
  if (parserErr || !svgEl || svgEl.tagName.toLowerCase() !== 'svg') {
    throw new Error('SVG non valido.')
  }

  // Elimina elementi attivi/esterni non sicuri
  doc.querySelectorAll('script, foreignObject, iframe, object, embed, audio, video').forEach((n) => n.remove())

  // Ripulisci attributi on* e href pericolosi
  doc.querySelectorAll('*').forEach((el) => {
    for (const attr of Array.from(el.attributes)) {
      const name = attr.name.toLowerCase()
      const val = attr.value.trim().toLowerCase()
      if (name.startsWith('on')) {
        el.removeAttribute(attr.name)
      } else if ((name === 'href' || name === 'xlink:href') && (val.startsWith('javascript:') || val.startsWith('data:text'))) {
        el.removeAttribute(attr.name)
      }
    }
  })

  // Calcola proporzioni dal viewBox se width/height mancano o sono in %
  const vb = svgEl.getAttribute('viewBox')
  let targetW = 1000
  let targetH = 1000
  if (vb) {
    const parts = vb.trim().split(/[\s,]+/).map(Number)
    if (parts.length === 4 && parts[2] > 0 && parts[3] > 0) {
      const aspect = parts[2] / parts[3]
      if (aspect >= 1) {
        targetW = 1000
        targetH = Math.max(1, Math.round(1000 / aspect))
      } else {
        targetH = 1000
        targetW = Math.max(1, Math.round(1000 * aspect))
      }
    }
  } else {
    const wNum = parseFloat(svgEl.getAttribute('width') || '')
    const hNum = parseFloat(svgEl.getAttribute('height') || '')
    if (wNum > 0 && hNum > 0) {
      svgEl.setAttribute('viewBox', `0 0 ${wNum} ${hNum}`)
    }
  }
  svgEl.setAttribute('width', String(targetW))
  svgEl.setAttribute('height', String(targetH))
  if (!svgEl.getAttribute('xmlns')) {
    svgEl.setAttribute('xmlns', 'http://www.w3.org/2000/svg')
  }

  return new XMLSerializer().serializeToString(svgEl)
}

function parseHex(hex: string): [number, number, number] {
  const clean = hex.replace('#', '')
  if (clean.length === 3) {
    return [
      parseInt(clean[0] + clean[0], 16),
      parseInt(clean[1] + clean[1], 16),
      parseInt(clean[2] + clean[2], 16),
    ]
  }
  const n = parseInt(clean.slice(0, 6), 16)
  if (Number.isNaN(n)) return [200, 200, 200]
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

function adjustChannel(c: number, mult: number, add = 0): number {
  return Math.max(0, Math.min(255, Math.round(c * mult + add)))
}

const svgEffectCache = new Map<string, { canvas: HTMLCanvasElement; dataUrl: string }>()

/**
 * Converte una sagoma/SVG in un layer visivo con effetto 3D di incisione
 * (`incavo`) oppure rilievo (`rilievo`) coerente col colore PLA del coperchio.
 */
export function renderEngravedSvg(
  img: HTMLImageElement,
  cacheKey: string,
  effect: SvgCutEffect,
  baseHex: string,
): { canvas: HTMLCanvasElement; dataUrl: string } {
  const fullKey = `${cacheKey}|fx=${effect}|hex=${baseHex}`
  const cached = svgEffectCache.get(fullKey)
  if (cached) return cached

  const natW = img.naturalWidth || img.width || 1
  const natH = img.naturalHeight || img.height || 1
  const maxSide = 1000
  const scale = Math.min(1, maxSide / Math.max(natW, natH))
  const w = Math.max(1, Math.round(natW * scale))
  const h = Math.max(1, Math.round(natH * scale))

  // Maschera alfa pulita dalla sagoma (supporta sia SVG trasparenti che loghi neri su bianco)
  const maskCanvas = document.createElement('canvas')
  maskCanvas.width = w
  maskCanvas.height = h
  const mctx = maskCanvas.getContext('2d')!
  mctx.drawImage(img, 0, 0, w, h)
  const mData = mctx.getImageData(0, 0, w, h)
  const px = mData.data
  let transparentCount = 0
  for (let i = 3; i < px.length; i += 4) {
    if (px[i] < 128) transparentCount++
  }
  const hasTransparency = transparentCount > (w * h) * 0.05
  if (!hasTransparency) {
    // Se il file non ha trasparenza (es. PNG nero su bianco), usa la scurezza come maschera
    for (let i = 0; i < px.length; i += 4) {
      const lum = 0.2126 * px[i] + 0.7152 * px[i + 1] + 0.0722 * px[i + 2]
      px[i + 3] = lum < 210 ? Math.min(255, Math.round((210 - lum) * 2.2)) : 0
    }
    mctx.putImageData(mData, 0, 0)
  }

  const [br, bg, bb] = parseHex(baseHex)
  const out = document.createElement('canvas')
  out.width = w
  out.height = h
  const ctx = out.getContext('2d')!
  const shift = Math.max(2, Math.round(Math.min(w, h) * 0.008))

  if (effect === 'incavo') {
    // Bordo inferiore-destro illuminato dal taglio + ombra interna superiore-sinistra + fondo inciso più scuro
    const fillCol = `rgb(${adjustChannel(br, 0.52)}, ${adjustChannel(bg, 0.52)}, ${adjustChannel(bb, 0.52)})`
    const darkRim = `rgb(${adjustChannel(br, 0.28)}, ${adjustChannel(bg, 0.28)}, ${adjustChannel(bb, 0.28)})`
    const lightRim = `rgb(${adjustChannel(br, 1.18, 28)}, ${adjustChannel(bg, 1.18, 28)}, ${adjustChannel(bb, 1.18, 28)})`

    const layer = document.createElement('canvas')
    layer.width = w
    layer.height = h
    const lctx = layer.getContext('2d')!

    // Riempimento base incavo
    lctx.fillStyle = fillCol
    lctx.fillRect(0, 0, w, h)
    lctx.globalCompositeOperation = 'destination-in'
    lctx.drawImage(maskCanvas, 0, 0)

    // Ombra interna sul bordo alto/sx dell'incavo
    lctx.globalCompositeOperation = 'source-atop'
    lctx.shadowColor = darkRim
    lctx.shadowBlur = shift * 1.4
    lctx.shadowOffsetX = shift
    lctx.shadowOffsetY = shift
    lctx.strokeStyle = darkRim
    lctx.lineWidth = shift * 1.5
    // Disegna la maschera invertita intorno per proiettare ombra verso l'interno
    ctx.save()
    ctx.drawImage(maskCanvas, shift, shift)
    ctx.globalCompositeOperation = 'source-out'
    ctx.fillStyle = lightRim
    ctx.fillRect(0, 0, w, h)
    ctx.restore()

    // Composizione finale: micro-bordo luce in basso-dx + corpo inciso
    const rimCanvas = document.createElement('canvas')
    rimCanvas.width = w
    rimCanvas.height = h
    const rctx = rimCanvas.getContext('2d')!
    rctx.fillStyle = lightRim
    rctx.fillRect(0, 0, w, h)
    rctx.globalCompositeOperation = 'destination-in'
    rctx.drawImage(maskCanvas, 0, 0)

    ctx.clearRect(0, 0, w, h)
    ctx.globalAlpha = 0.55
    ctx.drawImage(rimCanvas, Math.max(1, Math.round(shift * 0.7)), Math.max(1, Math.round(shift * 0.7)))
    ctx.globalAlpha = 1
    ctx.drawImage(layer, 0, 0)

    // Aggiungi bordo scuro netto in alto-sx dentro l'incavo
    const innerShadow = document.createElement('canvas')
    innerShadow.width = w
    innerShadow.height = h
    const isctx = innerShadow.getContext('2d')!
    isctx.drawImage(maskCanvas, 0, 0)
    isctx.globalCompositeOperation = 'source-out'
    isctx.fillStyle = darkRim
    isctx.fillRect(0, 0, w, h)
    // Maschera sul taglio interno
    const clippedShadow = document.createElement('canvas')
    clippedShadow.width = w
    clippedShadow.height = h
    const csctx = clippedShadow.getContext('2d')!
    csctx.drawImage(maskCanvas, 0, 0)
    csctx.globalCompositeOperation = 'source-in'
    csctx.drawImage(innerShadow, shift, shift)
    ctx.globalAlpha = 0.75
    ctx.drawImage(clippedShadow, 0, 0)
    ctx.globalAlpha = 1
  } else {
    // Rilievo sporgente (stile Scudo Zelda): ombra proiettata in basso-dx + faccia superiore leggermente più chiara e brillante
    const topCol = `rgb(${adjustChannel(br, 1.08, 16)}, ${adjustChannel(bg, 1.08, 16)}, ${adjustChannel(bb, 1.08, 16)})`
    const dropCol = `rgba(0, 0, 0, 0.52)`
    const hiCol = `rgba(255, 255, 255, 0.34)`

    const body = document.createElement('canvas')
    body.width = w
    body.height = h
    const bctx = body.getContext('2d')!
    bctx.fillStyle = topCol
    bctx.fillRect(0, 0, w, h)
    bctx.globalCompositeOperation = 'destination-in'
    bctx.drawImage(maskCanvas, 0, 0)

    const hi = document.createElement('canvas')
    hi.width = w
    hi.height = h
    const hctx = hi.getContext('2d')!
    hctx.fillStyle = hiCol
    hctx.fillRect(0, 0, w, h)
    hctx.globalCompositeOperation = 'destination-in'
    hctx.drawImage(maskCanvas, 0, 0)

    ctx.save()
    ctx.shadowColor = dropCol
    ctx.shadowBlur = shift * 1.8
    ctx.shadowOffsetX = shift
    ctx.shadowOffsetY = shift
    ctx.drawImage(body, 0, 0)
    ctx.restore()

    // Sottile bisello di luce sul lato alto-sx
    ctx.globalAlpha = 0.65
    ctx.drawImage(hi, -Math.max(1, Math.round(shift * 0.45)), -Math.max(1, Math.round(shift * 0.45)))
    ctx.globalAlpha = 1
    ctx.drawImage(body, 0, 0)
  }

  const dataUrl = out.toDataURL('image/png')
  if (svgEffectCache.size > 24) {
    const oldest = svgEffectCache.keys().next().value
    if (oldest) svgEffectCache.delete(oldest)
  }
  svgEffectCache.set(fullKey, { canvas: out, dataUrl })
  return { canvas: out, dataUrl }
}
