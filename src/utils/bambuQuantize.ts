/**
 * Motore deterministico di quantizzazione colori per stampa multicolore
 * Bambu Lab A1 AMS (massimo 4 colori contemporaneamente).
 *
 * Riduce qualsiasi immagine o collage a K colori reali (2..4) tramite
 * k-means++ con campionamento rapido su griglia ridotta e rimappatura a
 * risoluzione piena, preservando la trasparenza (alpha).
 */

export interface BambuPaletteSwatch {
  hex: string
  r: number
  g: number
  b: number
  /** Percentuale dell'area opaca coperta da questo colore (0..100). */
  pct: number
}

export interface QuantizeResult {
  canvas: HTMLCanvasElement
  dataUrl: string
  palette: BambuPaletteSwatch[]
}

function toHex(r: number, g: number, b: number): string {
  const c = (n: number) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0')
  return `#${c(r)}${c(g)}${c(b)}`
}

function sqDist(r1: number, g1: number, b1: number, r2: number, g2: number, b2: number): number {
  // Distanza percettiva pesata (occhio umano più sensibile a G e R)
  const dr = r1 - r2
  const dg = g1 - g2
  const db = b1 - b2
  return 2 * dr * dr + 4 * dg * dg + 1.5 * db * db
}

/**
 * Estrae al massimo `k` centroidi colore (RGB) dai pixel campionati, con
 * inizializzazione deterministica farthest-first (variante deterministica di
 * k-means++: stesso input -> stessa palette, zero sfarfallio tra render).
 */
export function computeKMeansPalette(samples: Uint8ClampedArray, k: number): [number, number, number][] {
  const totalPixels = samples.length / 4
  const opaque: [number, number, number][] = []
  for (let i = 0; i < totalPixels; i++) {
    const off = i * 4
    if (samples[off + 3] >= 128) {
      opaque.push([samples[off], samples[off + 1], samples[off + 2]])
    }
  }
  if (opaque.length === 0) return [[255, 255, 255]]

  const targetK = Math.max(1, Math.min(4, Math.round(k)))
  // 1° centroide: il pixel più vicino al colore medio o il primo con luminanza mediana
  let sumR = 0
  let sumG = 0
  let sumB = 0
  for (const [r, g, b] of opaque) {
    sumR += r
    sumG += g
    sumB += b
  }
  const meanR = sumR / opaque.length
  const meanG = sumG / opaque.length
  const meanB = sumB / opaque.length

  // Scegli come primo seme il pixel più lontano dalla media (evita di collassare su grigi medi)
  let firstIdx = 0
  let maxD = -1
  for (let i = 0; i < opaque.length; i++) {
    const [r, g, b] = opaque[i]
    const d = sqDist(r, g, b, meanR, meanG, meanB)
    if (d > maxD) {
      maxD = d
      firstIdx = i
    }
  }

  const centroids: [number, number, number][] = [[...opaque[firstIdx]]]
  const minDists = new Float64Array(opaque.length).fill(Infinity)

  // Inizializzazione farthest-first fino a targetK
  while (centroids.length < targetK) {
    const last = centroids[centroids.length - 1]
    let farIdx = -1
    let farDist = -1
    for (let i = 0; i < opaque.length; i++) {
      const [r, g, b] = opaque[i]
      const d = sqDist(r, g, b, last[0], last[1], last[2])
      if (d < minDists[i]) minDists[i] = d
      if (minDists[i] > farDist) {
        farDist = minDists[i]
        farIdx = i
      }
    }
    if (farIdx === -1 || farDist < 12) break
    centroids.push([...opaque[farIdx]])
  }

  // Raffinamento k-means (10 iterazioni bastano su <= 4 colori)
  const actualK = centroids.length
  const accR = new Float64Array(actualK)
  const accG = new Float64Array(actualK)
  const accB = new Float64Array(actualK)
  const counts = new Int32Array(actualK)

  for (let iter = 0; iter < 10; iter++) {
    accR.fill(0)
    accG.fill(0)
    accB.fill(0)
    counts.fill(0)

    for (let i = 0; i < opaque.length; i++) {
      const [r, g, b] = opaque[i]
      let best = 0
      let bestD = Infinity
      for (let c = 0; c < actualK; c++) {
        const d = sqDist(r, g, b, centroids[c][0], centroids[c][1], centroids[c][2])
        if (d < bestD) {
          bestD = d
          best = c
        }
      }
      accR[best] += r
      accG[best] += g
      accB[best] += b
      counts[best] += 1
    }

    let moved = 0
    for (let c = 0; c < actualK; c++) {
      if (counts[c] === 0) continue
      const nr = accR[c] / counts[c]
      const ng = accG[c] / counts[c]
      const nb = accB[c] / counts[c]
      moved += Math.abs(nr - centroids[c][0]) + Math.abs(ng - centroids[c][1]) + Math.abs(nb - centroids[c][2])
      centroids[c] = [nr, ng, nb]
    }
    if (moved < 0.5) break
  }

  return centroids.map(([r, g, b]) => [Math.round(r), Math.round(g), Math.round(b)])
}

/**
 * Quantizza un buffer RGBA `ImageData` in-place sui centroidi calcolati e
 * restituisce la palette ordinata per area coperta decrescente.
 */
export function quantizeImageData(
  data: Uint8ClampedArray,
  centroids: [number, number, number][],
): BambuPaletteSwatch[] {
  const k = centroids.length
  const counts = new Int32Array(k)
  let opaqueTotal = 0

  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 24) continue
    const r = data[i]
    const g = data[i + 1]
    const b = data[i + 2]
    let best = 0
    let bestD = Infinity
    for (let c = 0; c < k; c++) {
      const d = sqDist(r, g, b, centroids[c][0], centroids[c][1], centroids[c][2])
      if (d < bestD) {
        bestD = d
        best = c
      }
    }
    data[i] = centroids[best][0]
    data[i + 1] = centroids[best][1]
    data[i + 2] = centroids[best][2]
    counts[best] += 1
    opaqueTotal += 1
  }

  const denom = Math.max(1, opaqueTotal)
  return centroids
    .map(([r, g, b], idx) => ({
      hex: toHex(r, g, b),
      r,
      g,
      b,
      pct: Math.round((counts[idx] / denom) * 100),
    }))
    .filter((s) => s.pct > 0)
    .sort((a, b) => b.pct - a.pct)
}

const quantizeCache = new Map<string, QuantizeResult>()

export function quantizeImageElement(
  img: HTMLImageElement,
  cacheKey: string,
  maxColors: number,
  filterCss = 'none',
): QuantizeResult {
  const clampedK = Math.max(2, Math.min(4, Math.round(maxColors)))
  const fullKey = `${cacheKey}|k=${clampedK}|f=${filterCss}`
  const cached = quantizeCache.get(fullKey)
  if (cached) return cached

  const natW = img.naturalWidth || img.width || 1
  const natH = img.naturalHeight || img.height || 1
  // Limita a max 1200px sul lato lungo per mantenere reattivo l'editing live
  const maxSide = 1200
  const scale = Math.min(1, maxSide / Math.max(natW, natH))
  const w = Math.max(1, Math.round(natW * scale))
  const h = Math.max(1, Math.round(natH * scale))

  // 1. Campionamento veloce a ~160px per calcolare i K centroidi
  const sampleScale = Math.min(1, 160 / Math.max(w, h))
  const sw = Math.max(1, Math.round(w * sampleScale))
  const sh = Math.max(1, Math.round(h * sampleScale))
  const sampleCanvas = document.createElement('canvas')
  sampleCanvas.width = sw
  sampleCanvas.height = sh
  const sctx = sampleCanvas.getContext('2d')!
  sctx.filter = filterCss
  sctx.drawImage(img, 0, 0, sw, sh)
  const samplePixels = sctx.getImageData(0, 0, sw, sh).data
  const centroids = computeKMeansPalette(samplePixels, clampedK)

  // 2. Rimappatura pulita alla risoluzione di lavoro
  const outCanvas = document.createElement('canvas')
  outCanvas.width = w
  outCanvas.height = h
  const octx = outCanvas.getContext('2d')!
  octx.filter = filterCss
  octx.drawImage(img, 0, 0, w, h)
  octx.filter = 'none'
  const imgData = octx.getImageData(0, 0, w, h)
  const palette = quantizeImageData(imgData.data, centroids)
  octx.putImageData(imgData, 0, 0)

  const dataUrl = outCanvas.toDataURL('image/png')
  const result: QuantizeResult = { canvas: outCanvas, dataUrl, palette }

  if (quantizeCache.size > 24) {
    const oldest = quantizeCache.keys().next().value
    if (oldest) quantizeCache.delete(oldest)
  }
  quantizeCache.set(fullKey, result)
  return result
}
