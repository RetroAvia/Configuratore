import { describe, expect, it } from 'vitest'
import { DEFAULT_ADJUSTMENTS, hasCustomAdjustments, sameAdjustments, toCanvasFilter } from './layers'
import { DEMO_PRESETS } from '../data/presets'

describe('regolazioni strato immagine', () => {
  it('restituisce filtro none per i valori predefiniti', () => {
    expect(toCanvasFilter()).toBe('none')
    expect(toCanvasFilter(DEFAULT_ADJUSTMENTS)).toBe('none')
    expect(hasCustomAdjustments(DEFAULT_ADJUSTMENTS)).toBe(false)
  })

  it('costruisce la stringa CSS/Canvas filter quando i parametri cambiano', () => {
    const custom = { ...DEFAULT_ADJUSTMENTS, brightness: 115, contrast: 110, saturation: 90 }
    expect(hasCustomAdjustments(custom)).toBe(true)
    expect(toCanvasFilter(custom)).toBe('brightness(115%) contrast(110%) saturate(90%)')
  })

  it('rileva la specchiatura come regolazione attiva', () => {
    const flipped = { ...DEFAULT_ADJUSTMENTS, flipX: true }
    expect(hasCustomAdjustments(flipped)).toBe(true)
    expect(sameAdjustments(flipped, DEFAULT_ADJUSTMENTS)).toBe(false)
  })
})

describe('preset demo', () => {
  it('include 6 preset originali con anteprima SVG valida', () => {
    expect(DEMO_PRESETS).toHaveLength(6)
    for (const preset of DEMO_PRESETS) {
      expect(preset.id.length).toBeGreaterThan(0)
      expect(preset.previewUrl).toMatch(/^data:image\/svg\+xml/)
    }
  })
})
