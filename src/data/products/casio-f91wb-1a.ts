import type { ProductConfig } from '../../types/product'
import { buildCasioPricing } from './casioPricing'

export const casioF91wb1a: ProductConfig = {
  slug: 'casio-f91wb-1a',
  name: 'Casio F-91WB Nero',
  categorySlug: 'orologi',
  description:
    'Edizione minimal total-black del Casio F-91W: cassa pulita senza scritte colorate, ideale per quadranti ad alto contrasto.',
  descriptionI18n: {
    en: 'Stealth total-black minimal edition of the Casio F-91W: clean faceplate made for high-contrast custom dials.',
    es: 'Edición minimalista total-black del Casio F-91W: diseño limpio ideal para esferas de alto contraste.',
    fr: 'Édition minimaliste tout noir du Casio F-91W : cadran épuré idéal pour des visuels très contrastés.',
  },
  thumbnail: '/products/casio-f91wb-1a/thumb.webp',
  baseImage: '/products/casio-f91wb-1a/base.webp',
  socialImage: '/products/casio-f91wb-1a/social.jpg',
  overlayImage: '/products/casio-f91wb-1a/overlay.webp',
  canvas: { width: 1000, height: 1840 },
  clipArea: { type: 'rect', x: 235, y: 778, width: 518, height: 255, radius: 18 },
  editorView: { x: 110, y: 474, width: 780, height: 842 },
  exportFileName: 'casio-f91wb-nero-personalizzato.png',
  pricing: buildCasioPricing(49.9),
}
