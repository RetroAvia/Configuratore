import type { ProductConfig } from '../../types/product'
import { buildCasioPricing } from './casioPricing'

export const casioF91wb7a: ProductConfig = {
  slug: 'casio-f91wb-7a',
  name: 'Casio F-91WB Bianco',
  categorySlug: 'orologi',
  description:
    'Edizione minimal bianco opaco del leggendario F-91W. Carica la tua grafica e personalizza il quadrante mantenendo le cifre LCD nitide.',
  descriptionI18n: {
    en: 'Matte white minimalist edition of the iconic F-91W. Upload your artwork and customize the dial while keeping digits crisp.',
    es: 'Edición minimalista blanco mate del icónico F-91W. Sube tu diseño y personaliza la esfera manteniendo la lectura LCD.',
    fr: 'Édition minimaliste blanc mat de l’iconique F-91W. Importez votre visuel tout en gardant les chiffres LCD nets.',
  },
  thumbnail: '/products/casio-f91wb-7a/thumb.webp',
  baseImage: '/products/casio-f91wb-7a/base.webp',
  socialImage: '/products/casio-f91wb-7a/social.jpg',
  overlayImage: '/products/casio-f91wb-7a/overlay.webp',
  canvas: { width: 1000, height: 1847 },
  clipArea: { type: 'rect', x: 236, y: 779, width: 515, height: 253, radius: 18 },
  editorView: { x: 110, y: 475, width: 780, height: 842 },
  exportFileName: 'casio-f91wb-bianco-personalizzato.png',
  pricing: buildCasioPricing(49.9),
}
