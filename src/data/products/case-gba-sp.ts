import type { ProductConfig } from '../../types/product'
import { buildCase3dPricing } from '../pricing/case3dOptions'

export const caseGbaSp: ProductConfig = {
  slug: 'case-gba-sp',
  name: 'Custodia 3D Game Boy Advance SP',
  categorySlug: 'custodie-3d',
  description:
    'Custodia rigida stampata su Bambu A1 per Game Boy Advance SP: personalizzabile con grafica fino a 4 colori o taglio/incisione da file SVG.',
  descriptionI18n: {
    en: '3D-printed hard case on Bambu A1 for Game Boy Advance SP: customize with up to 4-color artwork or SVG cut/engraving.',
    es: 'Funda rígida impresa en 3D en Bambu A1 para Game Boy Advance SP: personalizable hasta 4 colores o grabado SVG.',
    fr: 'Étui rigide imprimé en 3D sur Bambu A1 pour Game Boy Advance SP : personnalisable jusqu’à 4 couleurs ou gravure SVG.',
  },
  thumbnail: '/products/case-gba-sp/thumb.webp',
  baseImage: '/products/case-gba-sp/base.webp',
  shadingImage: '/products/case-gba-sp/shading.webp',
  socialImage: '/products/case-gba-sp/social.jpg',
  canvas: { width: 1218, height: 1377 },
  clipArea: {
    type: 'polygon',
    points: [
      [116, 212], [1140, 212], [1149, 215], [1158, 223], [1162, 232], [1162, 1266], [1157, 1277],
      [1150, 1283], [1143, 1286], [1124, 1286], [110, 1286], [98, 1283], [84, 1276], [72, 1266],
      [59, 1246], [54, 1223], [54, 276], [58, 255], [69, 236], [85, 222], [103, 214],
    ],
  },
  exportFileName: 'custodia-3d-gba-sp-personalizzata.png',
  maxPrintColors: 4,
  allowSvgCut: true,
  supportsBaseTint: true,
  caseDimensionsMm: { width: 89.0, height: 100.8, depth: 25.0 },
  pricing: buildCase3dPricing(),
}
