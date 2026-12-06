import type { ProductConfig } from '../../types/product'
import { buildCasioPricing } from './casioPricing'

export const casioF91ws2: ProductConfig = {
  slug: 'casio-f91ws-2',
  name: 'Casio F-91WS Azzurro',
  categorySlug: 'orologi',
  description:
    'Edizione speciale con cinturino azzurro ghiaccio semitrasparente. Perfetta per grafiche anime, Pokémon acqua o temi cyber.',
  descriptionI18n: {
    en: 'Special translucent ice-blue strap edition. Ideal for anime, water-type, or retro-cyber custom dials.',
    es: 'Edición especial con correa azul cielo semitransparente. Perfecta para temáticas anime o retro-cyber.',
    fr: 'Édition spéciale bracelet bleu glacier translucide. Idéale pour des cadrans anime, Pokémon Eau ou rétro.',
  },
  thumbnail: '/products/casio-f91ws-2/thumb.webp',
  baseImage: '/products/casio-f91ws-2/base.webp',
  socialImage: '/products/casio-f91ws-2/social.jpg',
  overlayImage: '/products/casio-f91ws-2/overlay.webp',
  canvas: { width: 1000, height: 1831 },
  clipArea: { type: 'rect', x: 274, y: 777, width: 452, height: 248, radius: 24 },
  editorView: { x: 110, y: 473, width: 780, height: 842 },
  exportFileName: 'casio-f91ws-azzurro-personalizzato.png',
  pricing: buildCasioPricing(49.9),
}
