import type { Localized } from '../i18n/locale'

export interface GalleryItem {
  image: string
  alt: string
  altI18n?: Localized
  caption: string
  captionI18n?: Localized
  /** Rotta diretta al configuratore del modello mostrato nella foto. */
  productPath?: string
}

/**
 * Foto reali di lavori consegnati ai clienti, mostrate in home come prova
 * sociale. Per aggiungere un nuovo lavoro basta aggiungere un oggetto a
 * questo array (immagine in `public/gallery/`, formato consigliato: JPEG,
 * lato lungo ~1400px).
 */
export const galleryItems: GalleryItem[] = [
  {
    // La foto mostra il modello in acciaio con bracciale (A158W), non l'F-91W
    // in resina: didascalia e testo alternativo sono stati corretti, il nome
    // del file è rimasto quello originale.
    image: '/gallery/casio-f91w-spiderman-watch.jpg',
    alt: 'Casio A158W personalizzato con display a tema Spider-Man',
    altI18n: {
      en: 'Casio A158W customized with a Spider-Man themed display',
      es: 'Casio A158W personalizado con pantalla temática de Spider-Man',
      fr: 'Casio A158W personnalisée avec un écran sur le thème de Spider-Man',
    },
    caption: 'Casio A158W — tema Spider-Man',
    captionI18n: {
      en: 'Casio A158W — Spider-Man theme',
      es: 'Casio A158W — tema Spider-Man',
      fr: 'Casio A158W — thème Spider-Man',
    },
    productPath: '/orologi/casio-a158w',
  },
  {
    image: '/gallery/box-3d-spiderman.jpg',
    alt: 'Box 3D personalizzato Casio x Spider-Man',
    altI18n: {
      en: 'Custom 3D box, Casio x Spider-Man',
      es: 'Caja 3D personalizada Casio x Spider-Man',
      fr: 'Boîte 3D personnalisée Casio x Spider-Man',
    },
    caption: 'Box 3D su misura, abbinato all’orologio',
    captionI18n: {
      en: 'Custom 3D box, matched to the watch',
      es: 'Caja 3D a medida, a juego con el reloj',
      fr: 'Boîte 3D sur mesure, assortie à la montre',
    },
    productPath: '/orologi/casio-f91w',
  },
  {
    image: '/gallery/gba-sp-gameboy-boot.jpg',
    alt: 'Game Boy Advance SP con scocca viola trasparente',
    altI18n: {
      en: 'Game Boy Advance SP with a clear purple shell',
      es: 'Game Boy Advance SP con carcasa morada transparente',
      fr: 'Game Boy Advance SP avec coque violette transparente',
    },
    caption: 'Game Boy Advance SP — scocca trasparente',
    captionI18n: {
      en: 'Game Boy Advance SP — clear shell',
      es: 'Game Boy Advance SP — carcasa transparente',
      fr: 'Game Boy Advance SP — coque transparente',
    },
    productPath: '/console/gba-sp',
  },
  {
    image: '/gallery/gba-advance-dragonite.jpg',
    alt: 'Game Boy personalizzato con grafica Dragonite Pokémon',
    altI18n: {
      en: 'Game Boy customized with Pokémon Dragonite artwork',
      es: 'Game Boy personalizada con diseño de Dragonite de Pokémon',
      fr: 'Game Boy personnalisée avec un visuel Dracolosse de Pokémon',
    },
    caption: 'Game Boy — tema Pokémon Dragonite',
    captionI18n: {
      en: 'Game Boy — Pokémon Dragonite theme',
      es: 'Game Boy — tema Pokémon Dragonite',
      fr: 'Game Boy — thème Pokémon Dracolosse',
    },
    productPath: '/console/gba-advance',
  },
  {
    image: '/gallery/pokemon-3d-cases-trio.jpg',
    alt: 'Tre custodie stampate in 3D con incisioni Pokémon',
    altI18n: {
      en: 'Three 3D-printed cases with Pokémon engravings',
      es: 'Tres fundas impresas en 3D con grabados de Pokémon',
      fr: 'Trois étuis imprimés en 3D avec gravures Pokémon',
    },
    caption: 'Custodie 3D su misura',
    captionI18n: {
      en: 'Custom 3D-printed cases',
      es: 'Fundas impresas en 3D a medida',
      fr: 'Étuis imprimés en 3D sur mesure',
    },
    productPath: '/console/gba-sp',
  },
]
