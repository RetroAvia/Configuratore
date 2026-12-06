import type { ProductConfig } from '../../types/product'
import { buildCasioPricing } from './casioPricing'

export const casioF91ws7: ProductConfig = {
  slug: 'casio-f91ws-7',
  name: 'Casio F-91WS Crystal',
  categorySlug: 'orologi',
  description:
    'Edizione speciale trasparente Crystal del Casio F-91W: effetto ghiaccio scheletrato con quadrante personalizzabile a tutta nitidezza.',
  descriptionI18n: {
    en: 'Special translucent Crystal skeleton edition of the Casio F-91W with crystal-clear LCD customization.',
    es: 'Edición especial Crystal transparente del Casio F-91W con esfera personalizable totalmente nítida.',
    fr: 'Édition spéciale Crystal transparente de la Casio F-91W avec cadran personnalisable ultra net.',
  },
  thumbnail: '/products/casio-f91ws-7/thumb.webp',
  baseImage: '/products/casio-f91ws-7/base.webp',
  socialImage: '/products/casio-f91ws-7/social.jpg',
  overlayImage: '/products/casio-f91ws-7/overlay.webp',
  canvas: { width: 1000, height: 1846 },
  clipArea: { type: 'rect', x: 230, y: 787, width: 521, height: 258, radius: 18 },
  editorView: { x: 110, y: 483, width: 780, height: 842 },
  exportFileName: 'casio-f91ws-crystal-personalizzato.png',
  pricing: buildCasioPricing(49.9),
}
