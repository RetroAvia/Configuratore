import type { ProductPricing } from '../../types/product'

/**
 * Configurazione prezzi condivisa per gli orologi Casio personalizzati.
 *
 * I 3 livelli box (Nessun box, Carta, Stampa 3D) e il campo note restano
 * identici fra tutti i modelli, variando solo il `basePrice`:
 * - 39,90 € per il Casio F-91W classico
 * - 49,90 € per le edizioni colorate / trasparenti (+10 €)
 * - 54,90 € per il Casio A158W in acciaio
 */
export function buildCasioPricing(basePrice: number): ProductPricing {
  return {
    basePrice,
    baseLabel: 'Immagine Personalizzata',
    baseLabelI18n: { en: 'Custom image', es: 'Imagen personalizada', fr: 'Image personnalisée' },
    groups: [
      {
        id: 'box',
        title: 'Box',
        icon: '📦',
        titleI18n: { en: 'Box', es: 'Caja', fr: 'Boîte' },
        options: [
          {
            id: 'no',
            label: 'Nessun box',
            icon: '🚫',
            priceDelta: 0,
            labelI18n: { en: 'No box', es: 'Sin caja', fr: 'Sans boîte' },
          },
          {
            id: 'carta',
            label: 'Box in carta personalizzato',
            icon: '📦',
            priceDelta: 5,
            labelI18n: {
              en: 'Custom paper box',
              es: 'Caja de papel personalizada',
              fr: 'Boîte papier personnalisée',
            },
          },
          {
            id: '3d',
            label: 'Box rigido stampato in 3D',
            icon: '🎁',
            priceDelta: 10,
            labelI18n: {
              en: 'Custom 3D-printed hard box',
              es: 'Caja rígida impresa en 3D',
              fr: 'Boîte rigide imprimée en 3D',
            },
          },
        ],
      },
    ],
    notesPlaceholder: 'Hai richieste particolari per la tua personalizzazione? Scrivile qui.',
    notesPlaceholderI18n: {
      en: 'Any special requests for your customization? Write them here.',
      es: '¿Tienes peticiones especiales para tu personalización? Escríbelas aquí.',
      fr: 'Des demandes particulières pour votre personnalisation ? Écrivez-les ici.',
    },
  }
}
