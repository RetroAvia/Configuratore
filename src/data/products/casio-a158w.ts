import type { ProductConfig } from '../../types/product'

/**
 * Configurazione del Casio A158W (il modello con cassa in acciaio).
 *
 * Stesso principio del Casio F-91W: l'immagine dell'utente viene ritagliata
 * nello schermo LCD e le cifre/icone del display (`overlayImage`, estratte
 * dalla foto reale) vengono ridisegnate sopra per restare sempre leggibili.
 */
export const casioA158w: ProductConfig = {
  slug: 'casio-a158w',
  name: 'Casio A158W',
  categorySlug: 'orologi',
  description:
    "Il classico Casio in acciaio con display digitale. Personalizza il quadrante con una tua immagine.",
  descriptionI18n: {
    en: 'The classic steel Casio with a digital display. Customize the dial with your own image.',
    es: 'El clásico Casio de acero con pantalla digital. Personaliza la esfera con tu propia imagen.',
    fr: 'La Casio classique en acier à affichage digital. Personnalisez le cadran avec votre propre image.',
  },
  thumbnail: '/products/casio-a158w/thumb.webp',
  baseImage: '/products/casio-a158w/base.webp',
  socialImage: '/products/casio-a158w/social.jpg',
  overlayImage: '/products/casio-a158w/overlay.webp',
  canvas: {
    width: 1208,
    height: 2224,
  },
  // Tutto il display LCD, compresa la fascia più scura in alto e a sinistra
  // (l'ombra della cornice): lì prima restava visibile il grigio della foto.
  clipArea: {
    type: 'rect',
    x: 266,
    y: 924,
    width: 646,
    height: 323,
    radius: 28,
  },
  // L'editor parte ingrandito sulla cassa: il display è circa il 7% della foto.
  editorView: { x: 110, y: 590, width: 970, height: 930 },
  exportFileName: 'casio-a158w-personalizzato.png',
  pricing: {
    basePrice: 54.9,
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
  },
}
