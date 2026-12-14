import type { ProductConfig } from '../../types/product'
import { buildCase3dPricing } from '../pricing/case3dOptions'

export const caseGbaAdvance: ProductConfig = {
  slug: 'case-gba-advance',
  name: 'Custodia 3D Game Boy Advance',
  categorySlug: 'custodie-3d',
  description:
    'Custodia rigida orizzontale stampata su Bambu A1 per Game Boy Advance: grafica fino a 4 colori (19,90 €) o taglio/incisione da file SVG (14,90 €) sul lato vuoto opposto alla scritta.',
  descriptionI18n: {
    en: 'Landscape 3D-printed hard case on Bambu A1 for Game Boy Advance: up to 4-color artwork (19.90 €) or SVG cut/engraving (14.90 €) on the blank side (opposite the logo).',
    es: 'Funda rígida horizontal impresa en 3D en Bambu A1 para Game Boy Advance: hasta 4 colores (19,90 €) o grabado SVG (14,90 €) en la cara lisa.',
    fr: 'Étui rigide horizontal imprimé en 3D sur Bambu A1 pour Game Boy Advance : jusqu’à 4 couleurs (19,90 €) ou gravure SVG (14,90 €) sur la face vierge.',
  },
  thumbnail: '/products/case-gba-advance/thumb.webp?v=2',
  baseImage: '/products/case-gba-advance/base.webp?v=2',
  shadingImage: '/products/case-gba-advance/shading.webp?v=2',
  socialImage: '/products/case-gba-advance/social.jpg?v=2',
  canvas: { width: 1531, height: 982 },
  clipArea: {
    type: 'polygon',
    points: [
      [439, 118], [1091, 118], [1372, 168], [1403, 181], [1421, 194], [1437, 211], [1452, 236],
      [1461, 267], [1495, 621], [1495, 699], [1491, 722], [1479, 755], [1465, 779], [1445, 800],
      [1413, 819], [1091, 915], [989, 946], [540, 946], [122, 821], [90, 804], [67, 782],
      [49, 751], [37, 715], [35, 702], [35, 618], [68, 272], [73, 248], [84, 224], [96, 207],
      [115, 189], [127, 181], [154, 169],
    ],
  },
  exportFileName: 'custodia-3d-gba-personalizzata.png',
  maxPrintColors: 4,
  allowSvgCut: true,
  supportsBaseTint: true,
  caseDimensionsMm: { width: 148.5, height: 94.7, depth: 26.0 },
  pricing: buildCase3dPricing(),
}
