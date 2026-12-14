import type { ProductConfig } from '../../types/product'
import {
  livelloDiModificaGroup,
  etichettaGroup,
  batteriaUsbCGroup,
  audioGroup,
  displayGroup,
  kitLedGroup,
  boxPersonalizzatoGroup,
  coverTrasparenteGroup,
  gameBoyFornitoGroup,
  buttonColorGroup,
  buildColoreScoccaGroup,
} from '../pricing/consoleOptions'
import { gbPocketColors } from '../pricing/shellColors'

/**
 * Configurazione del Nintendo Game Boy Pocket (1996).
 *
 * Stesso listino e opzioni del Game Boy Color (`livelloDiModificaGroup` incl.
 * `Solo scocca personalizzata` a 45 €, `batteriaUsbCGroup`, colori dedicati).
 * `clipArea` è una forma "compound" che copre l'intera scocca frontale
 * escludendo l'intero pannello lente (schermo + scritta GAME BOY pocket),
 * il D-pad, A, B, Select e Start con tolleranza sub-pixel verificata.
 */
export const gbPocket: ProductConfig = {
  slug: 'gb-pocket',
  name: 'Game Boy Pocket',
  categorySlug: 'console',
  description:
    'Il compatto Game Boy del 1996. Personalizza la scocca (o ordina solo la scocca custom), lasciando invariati display e tasti.',
  descriptionI18n: {
    en: 'The compact 1996 Game Boy. Customize the shell (or order the custom shell alone), keeping the display and buttons unchanged.',
    es: 'La compacta Game Boy de 1996. Personaliza la carcasa (o pide solo la carcasa custom), manteniendo intactos pantalla y botones.',
    fr: 'La Game Boy compacte de 1996. Personnalisez la coque (ou commandez la coque seule), en gardant écran et boutons intacts.',
  },
  thumbnail: '/products/gb-pocket/thumb.webp',
  baseImage: '/products/gb-pocket/base.webp',
  socialImage: '/products/gb-pocket/social.jpg',
  shadingImage: '/products/gb-pocket/shading.webp',
  canvas: {
    width: 1153,
    height: 1888,
  },
  clipArea: {
    type: 'compound',
    outer: {
      type: 'polygon',
      points: [
        [194, 3], [206, 3], [212, 4], [218, 8], [232, 9], [811, 14], [1097, 21], [1112, 24],
        [1120, 28], [1130, 37], [1134, 45], [1137, 86], [1138, 166], [1138, 328], [1147, 1132], [1147, 1421],
        [1150, 1552], [1150, 1630], [1147, 1695], [1137, 1735], [1118, 1775], [1093, 1809], [1076, 1826], [1054, 1843],
        [1016, 1863], [980, 1874], [950, 1878], [897, 1878], [56, 1884], [42, 1883], [26, 1878], [8, 1859],
        [4, 1845], [2, 1822], [5, 385], [6, 101], [8, 39], [14, 25], [20, 19], [28, 14],
        [39, 11], [58, 9], [174, 10],
      ],
    },
    holes: [
      // Intero pannello lente (schermo LCD + cornice + scritta "GAME BOY pocket")
      {
        type: 'polygon',
        points: [
          [79, 139], [81, 130], [88, 123], [97, 121], [1054, 121], [1063, 123], [1070, 130], [1072, 139],
          [1072, 852], [1071, 869], [1067, 886], [1060, 902], [1051, 917], [1040, 930], [1027, 941], [1012, 950],
          [996, 957], [979, 961], [962, 962], [97, 962], [88, 960], [81, 953], [79, 944],
        ],
      },
      // Croce direzionale (D-pad)
      {
        type: 'polygon',
        points: [
          [192.2, 1127.0], [193.4, 1120.9], [196.9, 1115.7], [202.1, 1112.2], [208.2, 1111.0], [281.8, 1111.0],
          [287.9, 1112.2], [293.1, 1115.7], [296.6, 1120.9], [297.8, 1127.0], [297.8, 1211.9], [382.0, 1211.9],
          [388.1, 1213.1], [393.3, 1216.6], [396.8, 1221.7], [398.0, 1227.9], [398.0, 1302.1], [396.8, 1308.3],
          [393.3, 1313.4], [388.1, 1316.9], [382.0, 1318.1], [297.8, 1318.1], [297.8, 1403.0], [296.6, 1409.1],
          [293.1, 1414.3], [287.9, 1417.8], [281.8, 1419.0], [208.2, 1419.0], [202.1, 1417.8], [196.9, 1414.3],
          [193.4, 1409.1], [192.2, 1403.0], [192.2, 1318.1], [108.0, 1318.1], [101.9, 1316.9], [96.7, 1313.4],
          [93.2, 1308.3], [92.0, 1302.1], [92.0, 1227.9], [93.2, 1221.7], [96.7, 1216.6], [101.9, 1213.1],
          [108.0, 1211.9], [192.2, 1211.9],
        ],
      },
      // Tasto B
      { type: 'ellipse', cx: 781.5, cy: 1299, rx: 74.5, ry: 76 },
      // Tasto A
      { type: 'ellipse', cx: 988, cy: 1230, rx: 74, ry: 77 },
      // Tasto SELECT
      { type: 'rect', x: 430, y: 1557, width: 132, height: 54, radius: 24 },
      // Tasto START
      { type: 'rect', x: 601, y: 1556, width: 131, height: 54, radius: 24 },
    ],
  },
  exportFileName: 'game-boy-pocket-personalizzato.png',
  pricing: {
    basePrice: 0,
    baseLabel: 'Livello di Modifica (base)',
    groups: [
      livelloDiModificaGroup,
      etichettaGroup,
      batteriaUsbCGroup,
      audioGroup,
      displayGroup,
      kitLedGroup,
      boxPersonalizzatoGroup,
      coverTrasparenteGroup,
      gameBoyFornitoGroup,
      buildColoreScoccaGroup(gbPocketColors),
      buttonColorGroup,
    ],
    notesPlaceholder:
      'Vuoi pulsanti di un colore diverso dalla scocca o hai altre richieste particolari? Scrivile qui.',
    notesPlaceholderI18n: {
      en: 'Want the buttons in a different color than the shell, or have other special requests? Write them here.',
      es: '¿Quieres los botones de un color diferente a la carcasa o tienes otras peticiones especiales? Escríbelas aquí.',
      fr: 'Vous voulez des boutons d’une couleur différente de la coque, ou d’autres demandes particulières ? Écrivez-les ici.',
    },
  },
}
