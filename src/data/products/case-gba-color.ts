import type { ProductConfig } from '../../types/product'
import { buildCase3dPricing } from '../pricing/case3dOptions'

export const caseGbaColor: ProductConfig = {
  slug: 'case-gba-color',
  name: 'Custodia 3D Game Boy Color',
  categorySlug: 'custodie-3d',
  description:
    'Custodia rigida stampata su Bambu A1 per Game Boy Color: grafica fino a 4 colori (19,90 €) o taglio/incisione da file SVG (14,90 €) sul lato vuoto opposto alla scritta.',
  descriptionI18n: {
    en: '3D-printed hard case on Bambu A1 for Game Boy Color: up to 4-color artwork (19.90 €) or SVG cut/engraving (14.90 €) on the blank side (opposite the logo).',
    es: 'Funda rígida impresa en 3D en Bambu A1 para Game Boy Color: diseño hasta 4 colores (19,90 €) o grabado SVG (14,90 €) en la cara lisa.',
    fr: 'Étui rigide imprimé en 3D sur Bambu A1 pour Game Boy Color : visuel 4 couleurs max (19,90 €) ou gravure SVG (14,90 €) sur la face vierge.',
  },
  thumbnail: '/products/case-gba-color/thumb.webp?v=2',
  baseImage: '/products/case-gba-color/base.webp?v=2',
  shadingImage: '/products/case-gba-color/shading.webp?v=2',
  socialImage: '/products/case-gba-color/social.jpg?v=2',
  canvas: { width: 1000, height: 1465 },
  clipArea: {
    type: 'polygon',
    points: [
      [78, 34], [856, 34], [868, 40], [875, 48], [879, 58], [879, 1311], [872, 1340],
      [855, 1368], [840, 1383], [828, 1391], [802, 1402], [785, 1405], [594, 1426],
      [516, 1430], [417, 1430], [305, 1423], [136, 1403], [113, 1395], [95, 1384],
      [81, 1371], [68, 1353], [58, 1329], [55, 1313], [55, 57], [60, 46], [67, 39],
    ],
  },
  exportFileName: 'custodia-3d-gbc-personalizzata.png',
  maxPrintColors: 4,
  allowSvgCut: true,
  supportsBaseTint: true,
  caseDimensionsMm: { width: 93.7, height: 138.0, depth: 27.0 },
  pricing: buildCase3dPricing(),
}
