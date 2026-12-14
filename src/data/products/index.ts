import type { ProductConfig } from '../../types/product'
import { casioF91w } from './casio-f91w'
import { casioF91wb7a } from './casio-f91wb-7a'
import { casioF91wb1a } from './casio-f91wb-1a'
import { casioF91wb2a1 } from './casio-f91wb-2a1'
import { casioF91ws2 } from './casio-f91ws-2'
import { casioF91ws4 } from './casio-f91ws-4'
import { casioF91ws7 } from './casio-f91ws-7'
import { casioA158w } from './casio-a158w'
import { gbaSp } from './gba-sp'
import { gbaColor } from './gba-color'
import { gbaAdvance } from './gba-advance'
import { gbPocket } from './gb-pocket'
import { caseGbaSp } from './case-gba-sp'
import { caseGbaColor } from './case-gba-color'
import { caseGbaAdvance } from './case-gba-advance'
import { caseGbPocket } from './case-gb-pocket'

/**
 * Elenco di tutti i prodotti configurabili disponibili nel sito.
 *
 * Per aggiungere un nuovo modello in futuro:
 *
 *  1. Crea un nuovo file in questa cartella (es. `casio-a168.ts`) che esporti
 *     un oggetto `ProductConfig` — usa uno dei file esistenti come esempio.
 *  2. Importalo e aggiungilo all'array `allProducts` qui sotto.
 *  3. Aggiungi le immagini necessarie in `public/products/<slug>/`.
 *
 * Non serve modificare nessun'altra parte del codice: pagine, router e
 * motore di editing leggono tutto da qui in modo generico.
 */
export const allProducts: ProductConfig[] = [
  casioF91w,
  casioF91wb7a,
  casioF91wb1a,
  casioF91wb2a1,
  casioF91ws2,
  casioF91ws4,
  casioF91ws7,
  casioA158w,
  gbaSp,
  gbaColor,
  gbaAdvance,
  gbPocket,
  caseGbaSp,
  caseGbaColor,
  caseGbaAdvance,
  caseGbPocket,
]

export function getProductsByCategory(categorySlug: string): ProductConfig[] {
  return allProducts.filter((product) => product.categorySlug === categorySlug)
}

export function getProduct(categorySlug: string, slug: string): ProductConfig | undefined {
  return allProducts.find((product) => product.categorySlug === categorySlug && product.slug === slug)
}
