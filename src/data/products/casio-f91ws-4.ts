import type { ProductConfig } from '../../types/product'
import { buildCasioPricing } from './casioPricing'

export const casioF91ws4: ProductConfig = {
  slug: 'casio-f91ws-4',
  name: 'Casio F-91WS Rosa',
  categorySlug: 'orologi',
  description:
    'Edizione speciale rosa jelly semitrasparente. Carica una tua grafica sul display per un pezzo unico d’impatto.',
  descriptionI18n: {
    en: 'Special translucent pink jelly edition. Drop your artwork on the LCD dial for a standout one-of-one piece.',
    es: 'Edición especial rosa translúcido. Añade tu diseño a la esfera LCD para crear una pieza única.',
    fr: 'Édition spéciale rose translucide. Placez votre visuel sur l’écran LCD pour une pièce unique.',
  },
  thumbnail: '/products/casio-f91ws-4/thumb.webp',
  baseImage: '/products/casio-f91ws-4/base.webp',
  socialImage: '/products/casio-f91ws-4/social.jpg',
  overlayImage: '/products/casio-f91ws-4/overlay.webp',
  canvas: { width: 1000, height: 1827 },
  clipArea: { type: 'rect', x: 274, y: 780, width: 444, height: 246, radius: 24 },
  editorView: { x: 110, y: 476, width: 780, height: 842 },
  exportFileName: 'casio-f91ws-rosa-personalizzato.png',
  pricing: buildCasioPricing(49.9),
}
