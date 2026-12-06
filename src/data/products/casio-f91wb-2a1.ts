import type { ProductConfig } from '../../types/product'
import { buildCasioPricing } from './casioPricing'

export const casioF91wb2a1: ProductConfig = {
  slug: 'casio-f91wb-2a1',
  name: 'Casio F-91WB Blu',
  categorySlug: 'orologi',
  description:
    'Edizione minimal blu navy del Casio F-91W. Carica un tema coordinato sul quadrante digitale mantenendo piena leggibilità dell’ora.',
  descriptionI18n: {
    en: 'Navy-blue minimal edition of the Casio F-91W. Upload a color-matched custom dial while preserving LCD clarity.',
    es: 'Edición minimalista azul marino del Casio F-91W. Personaliza la esfera manteniendo la nitidez digital.',
    fr: 'Édition minimaliste bleu marine du Casio F-91W. Personnalisez le cadran tout en gardant la lisibilité LCD.',
  },
  thumbnail: '/products/casio-f91wb-2a1/thumb.webp',
  baseImage: '/products/casio-f91wb-2a1/base.webp',
  socialImage: '/products/casio-f91wb-2a1/social.jpg',
  overlayImage: '/products/casio-f91wb-2a1/overlay.webp',
  canvas: { width: 1000, height: 1845 },
  clipArea: { type: 'rect', x: 274, y: 781, width: 441, height: 249, radius: 24 },
  editorView: { x: 110, y: 477, width: 780, height: 842 },
  exportFileName: 'casio-f91wb-blu-personalizzato.png',
  pricing: buildCasioPricing(49.9),
}
