import type { ProductConfig } from '../../types/product'
import { buildCase3dPricing } from '../pricing/case3dOptions'

export const caseGbPocket: ProductConfig = {
  slug: 'case-gb-pocket',
  name: 'Custodia 3D Game Boy Pocket',
  categorySlug: 'custodie-3d',
  description:
    'Custodia rigida stampata su Bambu A1 per Game Boy Pocket: personalizzabile con grafica fino a 4 colori o taglio/incisione da file SVG.',
  descriptionI18n: {
    en: '3D-printed hard case on Bambu A1 for Game Boy Pocket: customize with up to 4-color artwork or SVG cut/engraving.',
    es: 'Funda rígida impresa en 3D en Bambu A1 para Game Boy Pocket: personalizable hasta 4 colores o grabado SVG.',
    fr: 'Étui rigide imprimé en 3D sur Bambu A1 pour Game Boy Pocket : personnalisable jusqu’à 4 couleurs ou gravure SVG.',
  },
  thumbnail: '/products/case-gb-pocket/thumb.webp',
  baseImage: '/products/case-gb-pocket/base.webp',
  shadingImage: '/products/case-gb-pocket/shading.webp',
  socialImage: '/products/case-gb-pocket/social.jpg',
  canvas: { width: 1083, height: 1442 },
  clipArea: {
    type: 'polygon',
    points: [
      [212, 35], [995, 35], [1009, 42], [1016, 51], [1019, 59], [1019, 1260], [1014, 1288],
      [998, 1326], [981, 1350], [958, 1372], [937, 1386], [913, 1397], [896, 1402], [868, 1406],
      [215, 1406], [200, 1400], [191, 1389], [188, 1379], [188, 61], [194, 47], [201, 40],
    ],
  },
  exportFileName: 'custodia-3d-gb-pocket-personalizzata.png',
  maxPrintColors: 4,
  allowSvgCut: true,
  supportsBaseTint: true,
  caseDimensionsMm: { width: 98.8, height: 132.0, depth: 24.5 },
  pricing: buildCase3dPricing(),
}
