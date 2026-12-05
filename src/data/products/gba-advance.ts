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
import { gbaAdvanceColors } from '../pricing/shellColors'

/**
 * Configurazione del Nintendo Game Boy Advance (originale).
 *
 * Stesso principio del Game Boy Color: `clipArea` è una forma "compound"
 * che copre l'intera scocca escludendo schermo, D-pad, A, B, Start e
 * Select — vedi il commento in `gba-color.ts` per i dettagli.
 */
export const gbaAdvance: ProductConfig = {
  slug: 'gba-advance',
  name: 'Game Boy Advance',
  categorySlug: 'console',
  description:
    'La storica console portatile Nintendo. Personalizza la scocca con una tua immagine, lasciando invariati schermo e tasti.',
  descriptionI18n: {
    en: 'The historic Nintendo handheld console. Customize the shell with your own image, keeping the screen and buttons unchanged.',
    es: 'La histórica consola portátil de Nintendo. Personaliza la carcasa con tu propia imagen, dejando intactos la pantalla y los botones.',
    fr: 'La console portable historique de Nintendo. Personnalisez la coque avec votre propre image, en laissant l’écran et les boutons inchangés.',
  },
  thumbnail: '/products/gba-advance/thumb.webp',
  baseImage: '/products/gba-advance/base.webp',
  socialImage: '/products/gba-advance/social.jpg',
  // Ombre e rilievi della scocca, moltiplicati sopra all'immagine del cliente
  // (generata con scripts/genera-ombre.py).
  shadingImage: '/products/gba-advance/shading.webp',
  canvas: {
    width: 2440,
    height: 1434,
  },
  clipArea: {
    type: 'compound',
    // Contorno della scocca ricavato dalla trasparenza della foto (a piena
    // risoluzione, poi semplificato): segue il bordo reale senza "scalini".
    outer: {
      type: 'polygon',
      points: [
        [82, 203], [72, 231], [71, 246], [87, 255], [87, 268], [82, 296], [66, 301], [60, 307],
        [57, 317], [39, 450], [23, 596], [6, 833], [0, 1034], [4, 1073], [10, 1099], [22, 1131],
        [33, 1151], [54, 1181], [75, 1203], [105, 1225], [126, 1235], [151, 1240], [160, 1239], [176, 1232],
        [280, 1263], [421, 1299], [461, 1311], [500, 1325], [576, 1357], [618, 1371], [669, 1384], [735, 1396],
        [907, 1417], [1078, 1429], [1199, 1433], [1284, 1433], [1405, 1429], [1498, 1423], [1597, 1414], [1712, 1400],
        [1802, 1385], [1875, 1366], [1906, 1355], [2003, 1314], [2265, 1232], [2273, 1236], [2292, 1239], [2310, 1236],
        [2339, 1222], [2373, 1194], [2391, 1173], [2403, 1155], [2424, 1112], [2433, 1081], [2438, 1049], [2439, 1015],
        [2436, 912], [2424, 685], [2409, 533], [2409, 506], [2403, 450], [2403, 431], [2406, 425], [2406, 397],
        [2401, 357], [2396, 336], [2395, 316], [2393, 307], [2387, 301], [2378, 298], [2373, 293], [2372, 287],
        [2369, 283], [2364, 255], [2379, 241], [2379, 226], [2373, 207], [2361, 184], [2344, 160], [2328, 147],
        [2309, 128], [2285, 111], [2255, 97], [2228, 89], [2185, 81], [2006, 55], [1946, 44], [1929, 43],
        [1896, 25], [1865, 14], [1823, 5], [1784, 1], [691, 1], [650, 5], [615, 12], [577, 25],
        [544, 43], [534, 43], [446, 58], [263, 83], [205, 95], [165, 112], [146, 124], [130, 137],
        [102, 168],
      ],
    },
    holes: [
      // Pannello anteriore (schermo e logo "GAME BOY ADVANCE"): un unico pezzo
      // incassato nella scocca, escluso per intero. Il contorno è ricavato dalla
      // foto (lato sinistro) e specchiato, perché il pannello è simmetrico.
      {
        type: 'polygon',
        points: [
          [617, 1173], [602, 1151], [590, 1126], [584, 1099], [582, 1085], [581, 1056],
          [582, 909], [586, 743], [597, 536], [610, 371], [618, 284], [623, 255],
          [629, 242], [636, 231], [654, 210], [665, 202], [677, 195], [706, 186],
          [842, 172], [932, 165], [1047, 159], [1181, 155], [1299, 155], [1433, 159],
          [1548, 165], [1638, 172], [1758, 184], [1789, 190], [1803, 195], [1815, 202],
          [1826, 210], [1844, 231], [1851, 242], [1857, 255], [1862, 284], [1870, 371],
          [1883, 536], [1894, 743], [1897, 896], [1899, 1056], [1896, 1099], [1890, 1126],
          [1885, 1139], [1871, 1162], [1863, 1173], [1844, 1192], [1820, 1207], [1807, 1213],
          [1779, 1222], [1654, 1250], [1580, 1263], [1499, 1275], [1391, 1285], [1310, 1289],
          [1220, 1290], [1150, 1289], [1047, 1282], [981, 1275], [924, 1267], [826, 1250],
          [716, 1226], [687, 1218], [673, 1213], [647, 1200], [636, 1192],
        ],
      },
      // Croce direzionale: segue il bordo esterno della fessura scura attorno al
      // tasto (l'ombra sotto al tasto la ricrea la mappa delle ombre).
      {
        type: 'polygon',
        points: [
          [265.5, 456.5], [267.3, 447.3], [272.5, 439.5], [280.3, 434.3], [289.5, 432.5], [369.5, 432.5],
          [378.7, 434.3], [386.5, 439.5], [391.7, 447.3], [393.5, 456.5], [393.5, 538.5], [475.5, 538.5],
          [484.7, 540.3], [492.5, 545.5], [497.7, 553.3], [499.5, 562.5], [499.5, 642.5], [497.7, 651.7],
          [492.5, 659.5], [484.7, 664.7], [475.5, 666.5], [393.5, 666.5], [393.5, 748.5], [391.7, 757.7],
          [386.5, 765.5], [378.7, 770.7], [369.5, 772.5], [289.5, 772.5], [280.3, 770.7], [272.5, 765.5],
          [267.3, 757.7], [265.5, 748.5], [265.5, 666.5], [183.5, 666.5], [174.3, 664.7], [166.5, 659.5],
          [161.3, 651.7], [159.5, 642.5], [159.5, 562.5], [161.3, 553.3], [166.5, 545.5], [174.3, 540.3],
          [183.5, 538.5], [265.5, 538.5],
        ],
      },
      // Tasto B.
      { type: 'ellipse', cx: 2018.5, cy: 641.5, rx: 82, ry: 82 },
      // Tasto A.
      { type: 'ellipse', cx: 2227.5, cy: 562, rx: 82, ry: 82 },
      // Tasto Start.
      { type: 'ellipse', cx: 499, cy: 952, rx: 42, ry: 42 },
      // Tasto Select.
      { type: 'ellipse', cx: 498.5, cy: 1092, rx: 42, ry: 42 },
      // Spia di accensione (LED).
      { type: 'ellipse', cx: 2021, cy: 256, rx: 28, ry: 28 },
    ],
  },
  exportFileName: 'game-boy-advance-personalizzato.png',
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
      buildColoreScoccaGroup(gbaAdvanceColors),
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
