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
import { gbaColorColors } from '../pricing/shellColors'

/**
 * Configurazione del Nintendo Game Boy Color.
 *
 * A differenza degli orologi (dove l'immagine va SOLO nello schermo) e del
 * GBA SP (dove copre l'intera scocca), qui l'immagine dell'utente deve
 * coprire l'intera scocca TRANNE lo schermo e i tasti (D-pad, A, B,
 * Select, Start), che devono restare sempre quelli originali della foto.
 *
 * Per questo `clipArea` è una forma "compound": un contorno esterno (la
 * sagoma della scocca) con una serie di fori che escludono esattamente
 * quelle aree. Il motore di rendering disegna l'immagine dell'utente solo
 * nella zona risultante (scocca meno fori), sia nell'editor che nel PNG
 * esportato.
 */
export const gbaColor: ProductConfig = {
  slug: 'gba-color',
  name: 'Game Boy Color',
  categorySlug: 'console',
  description:
    'La console portatile a colori Nintendo. Personalizza la scocca con una tua immagine, lasciando invariati schermo e tasti.',
  descriptionI18n: {
    en: 'The Nintendo color handheld console. Customize the shell with your own image, keeping the screen and buttons unchanged.',
    es: 'La consola portátil a color de Nintendo. Personaliza la carcasa con tu propia imagen, dejando intactos la pantalla y los botones.',
    fr: 'La console portable couleur de Nintendo. Personnalisez la coque avec votre propre image, en laissant l’écran et les boutons inchangés.',
  },
  thumbnail: '/products/gba-color/thumb.webp',
  baseImage: '/products/gba-color/base.webp',
  socialImage: '/products/gba-color/social.jpg',
  // Ombre e rilievi della scocca, moltiplicati sopra all'immagine del cliente
  // (generata con scripts/genera-ombre.py).
  shadingImage: '/products/gba-color/shading.webp',
  canvas: {
    width: 1497,
    height: 2519,
  },
  clipArea: {
    type: 'compound',
    // Contorno della scocca ricavato dalla trasparenza della foto (a piena
    // risoluzione, poi semplificato): segue il bordo reale senza "scalini".
    outer: {
      type: 'polygon',
      points: [
        [37, 13], [27, 20], [19, 29], [13, 39], [8, 55], [6, 229], [1, 238], [1, 249],
        [6, 260], [6, 304], [1, 313], [1, 326], [6, 335], [6, 379], [1, 387], [1, 401],
        [6, 411], [5, 455], [0, 466], [0, 474], [5, 486], [1, 2325], [7, 2354], [18, 2380],
        [33, 2402], [49, 2418], [71, 2433], [101, 2445], [159, 2458], [255, 2476], [380, 2495], [435, 2501],
        [442, 2500], [455, 2503], [519, 2509], [668, 2517], [718, 2516], [726, 2518], [756, 2518], [762, 2516],
        [771, 2518], [782, 2516], [791, 2518], [869, 2516], [961, 2511], [1062, 2502], [1191, 2485], [1305, 2465],
        [1397, 2445], [1414, 2439], [1435, 2428], [1446, 2420], [1463, 2403], [1480, 2378], [1492, 2345], [1496, 2312],
        [1490, 484], [1494, 478], [1496, 470], [1495, 460], [1490, 451], [1490, 408], [1495, 399], [1496, 389],
        [1490, 376], [1489, 334], [1495, 322], [1495, 309], [1489, 299], [1489, 257], [1494, 249], [1495, 236],
        [1489, 224], [1488, 62], [1485, 46], [1478, 31], [1461, 14], [1440, 6], [1259, 1], [242, 1],
        [74, 5], [49, 8],
      ],
    },
    holes: [
      // Pannello anteriore trasparente (schermo, indicatore POWER e logo "GAME BOY
      // COLOR"): è un pezzo separato dalla scocca, quindi va escluso per intero.
      // Il bordo inferiore è leggermente curvo, come quello reale.
      {
        type: 'polygon',
        points: [
          [1385, 1197], [1374, 1207], [1360, 1213], [1343, 1217], [1226, 1231], [1125, 1241],
          [1000, 1250], [900, 1254], [777, 1257], [706, 1257], [527, 1252], [445, 1247],
          [283, 1233], [167, 1220], [133, 1213], [119, 1207], [108, 1197], [100, 1185],
          [94, 1172], [91, 1157], [90, 1140], [90, 680], [92, 169], [93, 151],
          [97, 135], [105, 122], [115, 111], [128, 103], [145, 99], [275, 97],
          [860, 96], [1253, 97], [1348, 99], [1365, 103], [1378, 111], [1388, 122],
          [1396, 135], [1400, 151], [1401, 238], [1403, 1140], [1402, 1157], [1399, 1172],
          [1393, 1185],
        ],
      },
      // Croce direzionale: segue il bordo esterno della fessura scura attorno al
      // tasto (l'ombra sotto al tasto la ricrea la mappa delle ombre).
      {
        type: 'polygon',
        points: [
          [243, 1494], [245.3, 1482.5], [251.8, 1472.8], [261.5, 1466.3], [273, 1464], [353, 1464],
          [364.5, 1466.3], [374.2, 1472.8], [380.7, 1482.5], [383, 1494], [383, 1580], [470, 1580],
          [481.5, 1582.3], [491.2, 1588.8], [497.7, 1598.5], [500, 1610], [500, 1690], [497.7, 1701.5],
          [491.2, 1711.2], [481.5, 1717.7], [470, 1720], [383, 1720], [383, 1806], [380.7, 1817.5],
          [374.2, 1827.2], [364.5, 1833.7], [353, 1836], [273, 1836], [261.5, 1833.7], [251.8, 1827.2],
          [245.3, 1817.5], [243, 1806], [243, 1720], [156, 1720], [144.5, 1717.7], [134.8, 1711.2],
          [128.3, 1701.5], [126, 1690], [126, 1610], [128.3, 1598.5], [134.8, 1588.8], [144.5, 1582.3],
          [156, 1580], [243, 1580],
        ],
      },
      // Tasto B.
      { type: 'ellipse', cx: 1013.5, cy: 1703, rx: 93, ry: 93 },
      // Tasto A.
      { type: 'ellipse', cx: 1281.5, cy: 1620, rx: 93, ry: 93 },
      // Tasto Select (solo il tasto in gomma: la conca attorno fa parte della scocca).
      { type: 'rect', x: 562, y: 2065, width: 154, height: 59, radius: 29 },
      // Tasto Start.
      { type: 'rect', x: 787, y: 2065, width: 152, height: 59, radius: 29 },
    ],
  },
  exportFileName: 'game-boy-color-personalizzato.png',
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
      buildColoreScoccaGroup(gbaColorColors),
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
