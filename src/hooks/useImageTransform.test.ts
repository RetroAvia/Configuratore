import { describe, expect, it } from 'vitest'
import {
  clampScale,
  computeCoverTransform,
  getCoverScale,
  MAX_SCALE,
  MIN_SCALE,
  normalizeRotation,
  scaleToSliderValue,
  sliderValueToScale,
} from './useImageTransform'

const area = { type: 'rect' as const, x: 100, y: 100, width: 400, height: 200 }

/** True se l'immagine (w × h, trasformata) contiene tutti gli angoli dell'area. */
function coversArea(w: number, h: number, t: { x: number; y: number; scale: number; rotation: number }): boolean {
  const radians = (-t.rotation * Math.PI) / 180
  const corners = [
    [area.x, area.y],
    [area.x + area.width, area.y],
    [area.x + area.width, area.y + area.height],
    [area.x, area.y + area.height],
  ]
  return corners.every(([cx, cy]) => {
    const dx = cx - t.x
    const dy = cy - t.y
    const lx = dx * Math.cos(radians) - dy * Math.sin(radians)
    const ly = dx * Math.sin(radians) + dy * Math.cos(radians)
    return Math.abs(lx) <= (w * t.scale) / 2 + 1e-6 && Math.abs(ly) <= (h * t.scale) / 2 + 1e-6
  })
}

describe('copertura dell’area', () => {
  it('senza rotazione riempie l’area senza spazi vuoti', () => {
    const t = computeCoverTransform(area, 1000, 1000)
    expect(t.scale).toBeCloseTo(0.4, 6)
    expect(t.x).toBe(300)
    expect(t.y).toBe(200)
    expect(coversArea(1000, 1000, t)).toBe(true)
  })

  it('con l’immagine ruotata copre comunque tutti gli angoli', () => {
    for (const rotation of [15, 30, 45, 90, -60, 135]) {
      const t = computeCoverTransform(area, 1600, 900, rotation)
      expect(coversArea(1600, 900, t)).toBe(true)
    }
  })

  it('a 90° scambia il ruolo di larghezza e altezza', () => {
    expect(getCoverScale(area, 200, 400, 90)).toBeCloseTo(1, 6)
  })
})

describe('scala e slider', () => {
  it('i limiti permettono sia foto enormi sia icone piccole', () => {
    // Una foto da 8.000 px deve poter scendere sotto i 200 px...
    expect(8000 * MIN_SCALE).toBeLessThan(200)
    // ...e un'icona da 64 px deve poter coprire un display da 581 px.
    expect(64 * MAX_SCALE).toBeGreaterThan(581)
    expect(clampScale(100)).toBe(MAX_SCALE)
    expect(clampScale(0)).toBe(MIN_SCALE)
  })

  it('la slider logaritmica torna sulla stessa scala', () => {
    for (const scale of [0.02, 0.1, 0.5, 1, 3, 12]) {
      expect(sliderValueToScale(scaleToSliderValue(scale)) / scale).toBeCloseTo(1, 1)
    }
  })

  it('normalizza la rotazione in (-180, 180]', () => {
    expect(normalizeRotation(190)).toBe(-170)
    expect(normalizeRotation(-180)).toBe(180)
    expect(normalizeRotation(360)).toBe(0)
  })
})
