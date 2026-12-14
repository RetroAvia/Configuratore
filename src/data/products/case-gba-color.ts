import type { ProductConfig } from '../../types/product'
import { buildCase3dPricing } from '../pricing/case3dOptions'

export const caseGbaColor: ProductConfig = {
  slug: 'case-gba-color',
  name: 'Custodia 3D Game Boy Color',
  categorySlug: 'custodie-3d',
  description:
    'Custodia rigida stampata su Bambu A1 per Game Boy Color: personalizzabile con grafica fino a 4 colori o taglio/incisione da file SVG.',
  descriptionI18n: {
    en: '3D-printed hard case on Bambu A1 for Game Boy Color: customize with up to 4-color artwork or SVG cut/engraving.',
    es: 'Funda rígida impresa en 3D en Bambu A1 para Game Boy Color: personalizable hasta 4 colores o grabado SVG.',
    fr: 'Étui rigide imprimé en 3D sur Bambu A1 pour Game Boy Color : personnalisable jusqu’à 4 couleurs ou gravure SVG.',
  },
  thumbnail: '/products/case-gba-color/thumb.webp',
  baseImage: '/products/case-gba-color/base.webp',
  shadingImage: '/products/case-gba-color/shading.webp',
  socialImage: '/products/case-gba-color/social.jpg',
  canvas: { width: 1032, height: 1465 },
  clipArea: {
    type: 'polygon',
    points: [
      [424, 34], [523, 34], [600, 38], [749, 54], [812, 63], [836, 74], [860, 94], [878, 123],
      [885, 150], [885, 1407], [880, 1418], [873, 1425], [862, 1430], [522, 1430], [85, 1430],
      [75, 1426], [67, 1419], [61, 1405], [61, 153], [64, 136], [75, 110], [90, 90], [112, 73],
      [138, 62], [311, 41],
    ],
  },
  exportFileName: 'custodia-3d-gbc-personalizzata.png',
  maxPrintColors: 4,
  allowSvgCut: true,
  supportsBaseTint: true,
  caseDimensionsMm: { width: 96.8, height: 138.0, depth: 27.0 },
  pricing: buildCase3dPricing(),
}
