import type { ProductConfig } from '../../types/product'

/**
 * Configurazione del Casio F-91W.
 *
 * L'immagine caricata dall'utente viene inserita SOLO nel rettangolo dello
 * schermo LCD (`clipArea`). Sopra di essa viene poi ridisegnata `overlayImage`,
 * un ritaglio con trasparenza delle cifre/icone del display estratto dalla
 * foto reale del prodotto: in questo modo l'ora "88:88", i giorni della
 * settimana e le icone restano sempre perfettamente leggibili sopra alla
 * foto personalizzata dell'utente, invece di sparire sotto di essa.
 */
export const casioF91w: ProductConfig = {
  slug: 'casio-f91w',
  name: 'Casio F-91W',
  categorySlug: 'orologi',
  description:
    "L'iconico orologio digitale Casio. Carica una tua immagine e personalizza il quadrante a modo tuo.",
  descriptionI18n: {
    en: 'The iconic Casio digital watch. Upload your own image and customize the dial your way.',
    es: 'El icónico reloj digital de Casio. Sube tu propia imagen y personaliza la esfera a tu gusto.',
    fr: 'La montre digitale iconique de Casio. Importez votre image et personnalisez le cadran à votre façon.',
  },
  thumbnail: '/products/casio-f91w/thumb.webp',
  baseImage: '/products/casio-f91w/base.webp',
  socialImage: '/products/casio-f91w/social.jpg',
  overlayImage: '/products/casio-f91w/overlay.webp',
  canvas: {
    width: 1114,
    height: 2021,
  },
  // Il display LCD, con gli angoli arrotondati come quelli reali.
  clipArea: {
    type: 'rect',
    x: 248,
    y: 803,
    width: 585,
    height: 293,
    radius: 36,
  },
  // L'editor parte ingrandito sulla cassa: il display è circa il 7% della foto.
  editorView: { x: 140, y: 470, width: 835, height: 910 },
  exportFileName: 'casio-f91w-personalizzato.png',
  pricing: {
    basePrice: 39.9,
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
