import type { ProductConfig } from '../../types/product'
import { buildCase3dPricing } from '../pricing/case3dOptions'

export const caseGbaAdvance: ProductConfig = {
  slug: 'case-gba-advance',
  name: 'Custodia 3D Game Boy Advance',
  categorySlug: 'custodie-3d',
  description:
    'Custodia rigida orizzontale stampata su Bambu A1 per Game Boy Advance: grafica fino a 4 colori o taglio/incisione da file SVG.',
  descriptionI18n: {
    en: 'Landscape 3D-printed hard case on Bambu A1 for Game Boy Advance: up to 4-color artwork or SVG cut/engraving.',
    es: 'Funda rígida horizontal impresa en 3D en Bambu A1 para Game Boy Advance: hasta 4 colores o grabado SVG.',
    fr: 'Étui rigide horizontal imprimé en 3D sur Bambu A1 pour Game Boy Advance : jusqu’à 4 couleurs ou gravure SVG.',
  },
  thumbnail: '/products/case-gba-advance/thumb.webp',
  baseImage: '/products/case-gba-advance/base.webp',
  shadingImage: '/products/case-gba-advance/shading.webp',
  socialImage: '/products/case-gba-advance/social.jpg',
  canvas: { width: 1531, height: 1008 },
  clipArea: {
    type: 'polygon',
    points: [
      [436, 145], [1094, 145], [1374, 195], [1404, 208], [1425, 224], [1435, 235], [1453, 265],
      [1461, 293], [1495, 648], [1494, 734], [1490, 752], [1480, 779], [1472, 795], [1458, 814],
      [1439, 831], [1414, 845], [1094, 941], [987, 973], [542, 973], [118, 846], [92, 832],
      [70, 812], [51, 782], [37, 741], [35, 728], [35, 645], [68, 298], [72, 278], [83, 252],
      [98, 231], [114, 216], [131, 205], [152, 196],
    ],
  },
  exportFileName: 'custodia-3d-gba-personalizzata.png',
  maxPrintColors: 4,
  allowSvgCut: true,
  supportsBaseTint: true,
  caseDimensionsMm: { width: 148.5, height: 97.3, depth: 26.0 },
  pricing: buildCase3dPricing(),
}
