import type { OptionRequirement, PriceOptionValue, ProductPricing } from '../../types/product'

/**
 * Opzioni e listino per le custodie rigide stampate in 3D su Bambu Lab A1:
 *  - Prezzo fisso personalizzato: 19,90 €
 *  - Due modalità: Immagine Multicolore (max 4 colori AMS) oppure Taglio /
 *    Incisione da file SVG (in incavo stile Pokémon o rilievo stile Zelda).
 */

export const RICHIEDE_TECNICA_SVG: OptionRequirement = {
  groupId: 'tecnica-stampa',
  optionIds: ['incisione-svg'],
}

export const plaBaseColors: PriceOptionValue[] = [
  { id: 'nero-opaco', label: 'Nero Opaco', color: '#242529', priceDelta: 0, labelI18n: { en: 'Matte Black', es: 'Negro Mate', fr: 'Noir Mat' } },
  { id: 'bianco-puro', label: 'Bianco Puro', color: '#f1f1ec', priceDelta: 0, labelI18n: { en: 'Pure White', es: 'Blanco Puro', fr: 'Blanc Pur' } },
  { id: 'blu-cobalto', label: 'Blu Cobalto', color: '#1d55b8', priceDelta: 0, labelI18n: { en: 'Cobalt Blue', es: 'Azul Cobalto', fr: 'Bleu Cobalt' } },
  { id: 'rosso-cremisi', label: 'Rosso Cremisi', color: '#b81d24', priceDelta: 0, labelI18n: { en: 'Crimson Red', es: 'Rojo Carmesí', fr: 'Rouge Cramoisi' } },
  { id: 'verde-smeraldo', label: 'Verde Smeraldo', color: '#22a854', priceDelta: 0, labelI18n: { en: 'Emerald Green', es: 'Verde Esmeralda', fr: 'Vert Émeraude' } },
  { id: 'oro-seta', label: 'Oro Seta', note: 'PLA Seta', color: '#d4a638', priceDelta: 0, labelI18n: { en: 'Silk Gold', es: 'Oro Seda', fr: 'Or Soie' }, noteI18n: { en: 'Silk PLA', es: 'PLA Seda', fr: 'PLA Soie' } },
  { id: 'giallo-sole', label: 'Giallo Sole', color: '#e6c32e', priceDelta: 0, labelI18n: { en: 'Sun Yellow', es: 'Amarillo Sol', fr: 'Jaune Soleil' } },
  { id: 'viola-ametista', label: 'Viola Ametista', color: '#6d3fa8', priceDelta: 0, labelI18n: { en: 'Amethyst Purple', es: 'Morado Amatista', fr: 'Violet Améthyste' } },
  { id: 'arancione', label: 'Arancione', color: '#e06c1f', priceDelta: 0, labelI18n: { en: 'Orange', es: 'Naranja', fr: 'Orange' } },
  { id: 'grigio-grafite', label: 'Grigio Grafite', color: '#6f747a', priceDelta: 0, labelI18n: { en: 'Graphite Grey', es: 'Gris Grafito', fr: 'Gris Graphite' } },
  { id: 'argento-seta', label: 'Argento Seta', note: 'PLA Seta', color: '#b8bec6', priceDelta: 0, labelI18n: { en: 'Silk Silver', es: 'Plata Seda', fr: 'Argent Soie' }, noteI18n: { en: 'Silk PLA', es: 'PLA Seda', fr: 'PLA Soie' } },
]

export function buildCase3dPricing(): ProductPricing {
  return {
    basePrice: 19.9,
    baseLabel: 'Custodia 3D personalizzata',
    baseLabelI18n: {
      en: 'Custom 3D-printed case',
      es: 'Funda 3D personalizada',
      fr: 'Étui 3D personnalisé',
    },
    groups: [
      {
        id: 'tecnica-stampa',
        title: 'Tecnica di Stampa (Bambu A1)',
        icon: '🖨️',
        titleI18n: {
          en: 'Print Method (Bambu A1)',
          es: 'Técnica de Impresión (Bambu A1)',
          fr: 'Technique d’Impression (Bambu A1)',
        },
        info: 'Con Bambu Lab A1 AMS puoi stampare grafiche fino a 4 colori sul coperchio, oppure caricare un file vettoriale .SVG da incidere in incavo o rilievo.',
        infoI18n: {
          en: 'With Bambu Lab A1 AMS you can print artwork with up to 4 filament colors on the lid, or upload an .SVG vector file for recessed or embossed engraving.',
          es: 'Con Bambu Lab A1 AMS puedes imprimir diseños de hasta 4 colores en la tapa, o subir un archivo vectorial .SVG para grabar en bajorrelieve o relieve.',
          fr: 'Avec Bambu Lab A1 AMS, imprimez jusqu’à 4 couleurs sur le couvercle, ou importez un fichier vectoriel .SVG pour une gravure en creux ou en relief.',
        },
        options: [
          {
            id: 'multicolor-4',
            label: 'Immagine Multicolore (max 4 colori AMS)',
            icon: '🎨',
            priceDelta: 0,
            labelI18n: {
              en: 'Multicolor Image (max 4 AMS colors)',
              es: 'Imagen Multicolor (máx. 4 colores AMS)',
              fr: 'Image Multicouleur (max 4 couleurs AMS)',
            },
          },
          {
            id: 'incisione-svg',
            label: 'Incisione / Taglio da file SVG',
            icon: '✂️',
            priceDelta: 0,
            labelI18n: {
              en: 'Engraving / Cut from SVG file',
              es: 'Grabado / Corte desde archivo SVG',
              fr: 'Gravure / Découpe depuis fichier SVG',
            },
          },
        ],
      },
      {
        id: 'colore-pla-base',
        title: 'Colore PLA Coperchio',
        icon: '🎨',
        titleI18n: {
          en: 'Lid PLA Filament Color',
          es: 'Color PLA de la Tapa',
          fr: 'Couleur PLA du Couvercle',
        },
        helperText: 'Il colore scelto tinge in tempo reale la custodia nell’anteprima 2D/3D.',
        helperTextI18n: {
          en: 'The chosen filament color tints the 3D case live in the 2D/3D preview.',
          es: 'El color elegido tiñe la funda en tiempo real en la vista previa 2D/3D.',
          fr: 'La couleur choisie teinte le boîtier en temps réel dans l’aperçu 2D/3D.',
        },
        options: plaBaseColors,
      },
      {
        id: 'stile-svg',
        title: 'Effetto Taglio SVG',
        icon: '✨',
        titleI18n: {
          en: 'SVG Cut Effect',
          es: 'Efecto Corte SVG',
          fr: 'Effet Découpe SVG',
        },
        requires: [RICHIEDE_TECNICA_SVG],
        options: [
          {
            id: 'incavo',
            label: 'Incisione in incavo (stile Pokémon)',
            icon: '🛡️',
            priceDelta: 0,
            labelI18n: {
              en: 'Recessed engraving (Pokémon style)',
              es: 'Grabado en bajorrelieve (estilo Pokémon)',
              fr: 'Gravure en creux (style Pokémon)',
            },
          },
          {
            id: 'rilievo',
            label: 'Rilievo sporgente (stile Scudo Zelda)',
            icon: '✨',
            priceDelta: 0,
            labelI18n: {
              en: 'Raised emboss (Zelda Shield style)',
              es: 'Relieve sobresaliente (estilo Escudo Zelda)',
              fr: 'Relief saillant (style Bouclier Zelda)',
            },
          },
        ],
      },
      {
        id: 'colore-pla-retro',
        title: 'Colore Base & Cerniera',
        icon: '📦',
        titleI18n: {
          en: 'Base & Hinge Color',
          es: 'Color Base y Bisagra',
          fr: 'Couleur Base & Charnière',
        },
        options: [
          {
            id: 'monocolore',
            label: 'Monocolore (uguale al coperchio)',
            icon: '📦',
            priceDelta: 0,
            labelI18n: {
              en: 'Single color (same as lid)',
              es: 'Monocolor (igual que la tapa)',
              fr: 'Monocouleur (identique au couvercle)',
            },
          },
          {
            id: 'bicolore',
            label: 'Bicolore (indica il 2° colore nelle note)',
            icon: '🖌️',
            priceDelta: 0,
            labelI18n: {
              en: 'Two-tone (specify 2nd color in notes)',
              es: 'Bicolor (indica el 2.º color en las notas)',
              fr: 'Bicolore (précisez la 2e couleur en notes)',
            },
          },
        ],
      },
    ],
    notesPlaceholder:
      'Indica eventuali colori specifici dei filamenti, se vuoi la custodia bicolore, o allega il file .SVG originale quando invii la bozza.',
    notesPlaceholderI18n: {
      en: 'Specify exact filament colors, two-tone base preferences, or remember to attach your original .SVG file when sending.',
      es: 'Indica colores exactos de filamento, si la quieres bicolor, o recuerda adjuntar tu archivo .SVG original al enviar.',
      fr: 'Précisez les couleurs de filament, une base bicolore, ou pensez à joindre votre fichier .SVG d’origine lors de l’envoi.',
    },
  }
}
