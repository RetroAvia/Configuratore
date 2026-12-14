import { describe, expect, it } from 'vitest'
import { computeKMeansPalette, quantizeImageData } from './bambuQuantize'

describe('bambuQuantize (Bambu Lab A1 AMS max 4 colori)', () => {
  it('riduce un buffer multi-colore ad al massimo 4 colori reali', () => {
    // 10 pixel RGBA: rosso, blu, verde, oro, arancione, rosa (6 colori distinti)
    const pixels = new Uint8ClampedArray([
      220, 30, 30, 255,
      215, 35, 35, 255,
      30, 90, 210, 255,
      35, 95, 205, 255,
      40, 170, 75, 255,
      235, 185, 50, 255,
      240, 130, 40, 255,
      210, 70, 160, 255,
      0, 0, 0, 0, // trasparente: ignorato
      255, 255, 255, 0,
    ])
    const centroids = computeKMeansPalette(pixels, 4)
    expect(centroids.length).toBeLessThanOrEqual(4)
    expect(centroids.length).toBeGreaterThanOrEqual(2)

    const out = new Uint8ClampedArray(pixels)
    const palette = quantizeImageData(out, centroids)
    expect(palette.length).toBeLessThanOrEqual(4)
    const pctSum = palette.reduce((acc, s) => acc + s.pct, 0)
    expect(pctSum).toBeGreaterThanOrEqual(98)
    expect(pctSum).toBeLessThanOrEqual(101)
    // I pixel trasparenti restano trasparenti
    expect(out[8 * 4 + 3]).toBe(0)
  })

  it('rispetta il limite inferiore di 2 colori quando richiesto', () => {
    const pixels = new Uint8ClampedArray([
      20, 20, 20, 255,
      240, 240, 240, 255,
      120, 40, 40, 255,
      40, 120, 200, 255,
    ])
    const centroids = computeKMeansPalette(pixels, 2)
    expect(centroids.length).toBe(2)
  })
})
