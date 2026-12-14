import type { ProductConfig } from '../../types/product'
import { buildCase3dPricing } from '../pricing/case3dOptions'

export const caseGbPocket: ProductConfig = {
  slug: 'case-gb-pocket',
  name: 'Custodia 3D Game Boy Pocket',
  categorySlug: 'custodie-3d',
  description:
    'Custodia rigida stampata su Bambu A1 per Game Boy Pocket: grafica fino a 4 colori (19,90 €) o taglio/incisione da file SVG (14,90 €) sul lato vuoto opposto alla scritta.',
  descriptionI18n: {
    en: '3D-printed hard case on Bambu A1 for Game Boy Pocket: up to 4-color artwork (19.90 €) or SVG cut/engraving (14.90 €) on the blank side (opposite the logo).',
    es: 'Funda rígida impresa en 3D en Bambu A1 para Game Boy Pocket: diseño hasta 4 colores (19,90 €) o grabado SVG (14,90 €) en la cara lisa.',
    fr: 'Étui rigide imprimé en 3D sur Bambu A1 pour Game Boy Pocket : visuel 4 couleurs max (19,90 €) ou gravure SVG (14,90 €) sur la face vierge.',
  },
  thumbnail: '/products/case-gb-pocket/thumb.webp?v=2',
  baseImage: '/products/case-gb-pocket/base.webp?v=2',
  shadingImage: '/products/case-gb-pocket/shading.webp?v=2',
  socialImage: '/products/case-gb-pocket/social.jpg?v=2',
  canvas: { width: 1012, height: 1442 },
  clipArea: {
    type: 'polygon',
    points: [
      [81, 35], [863, 35], [876, 41], [883, 49], [887, 58], [887, 1375], [886, 1386],
      [879, 1397], [861, 1406], [207, 1406], [172, 1400], [135, 1384], [108, 1364],
      [92, 1347], [80, 1330], [63, 1293], [56, 1251], [56, 63], [62, 47], [71, 39],
    ],
  },
  exportFileName: 'custodia-3d-gb-pocket-personalizzata.png',
  maxPrintColors: 4,
  allowSvgCut: true,
  supportsBaseTint: true,
  caseDimensionsMm: { width: 92.2, height: 132.0, depth: 24.5 },
  pricing: buildCase3dPricing(),
}
