import type { ProductConfig } from '../../types/product'
import { buildCase3dPricing } from '../pricing/case3dOptions'

export const caseGbaSp: ProductConfig = {
  slug: 'case-gba-sp',
  name: 'Custodia 3D Game Boy Advance SP',
  categorySlug: 'custodie-3d',
  description:
    'Custodia rigida stampata su Bambu A1 per Game Boy Advance SP: grafica fino a 4 colori (19,90 €) o taglio/incisione da file SVG (14,90 €) sul lato vuoto opposto alla scritta.',
  descriptionI18n: {
    en: '3D-printed hard case on Bambu A1 for Game Boy Advance SP: up to 4-color artwork (19.90 €) or SVG cut/engraving (14.90 €) on the blank side (opposite the logo).',
    es: 'Funda rígida impresa en 3D en Bambu A1 para Game Boy Advance SP: diseño hasta 4 colores (19,90 €) o grabado SVG (14,90 €) en la cara lisa.',
    fr: 'Étui rigide imprimé en 3D sur Bambu A1 pour Game Boy Advance SP : visuel 4 couleurs max (19,90 €) ou gravure SVG (14,90 €) sur la face vierge.',
  },
  thumbnail: '/products/case-gba-sp/thumb.webp?v=2',
  baseImage: '/products/case-gba-sp/base.webp?v=2',
  shadingImage: '/products/case-gba-sp/shading.webp?v=2',
  socialImage: '/products/case-gba-sp/social.jpg?v=2',
  canvas: { width: 1218, height: 1321 },
  clipArea: {
    type: 'polygon',
    points: [
      [75, 165], [1103, 165], [1114, 167], [1130, 174], [1146, 187], [1158, 207], [1162, 222],
      [1162, 1182], [1157, 1200], [1147, 1216], [1135, 1227], [1118, 1236], [1105, 1239],
      [75, 1239], [67, 1236], [59, 1229], [54, 1215], [54, 189], [59, 175], [67, 168],
    ],
  },
  exportFileName: 'custodia-3d-gba-sp-personalizzata.png',
  maxPrintColors: 4,
  allowSvgCut: true,
  supportsBaseTint: true,
  caseDimensionsMm: { width: 89.0, height: 96.7, depth: 25.0 },
  pricing: buildCase3dPricing(),
}
