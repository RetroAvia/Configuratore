# RetroAvia Lab — personalizza i tuoi prodotti

Web app 100% client-side con cui i clienti di RetroAvia personalizzano
graficamente orologi digitali (**Casio F-91W**, **Casio A158W**) e console
portatili Nintendo (**Game Boy Advance SP**, **Game Boy Color**, **Game Boy
Advance**): caricano una o più immagini, le compongono sul prodotto, scelgono
le modifiche, vedono subito il prezzo stimato e inviano la richiesta a
RetroAvia via email, Instagram o WhatsApp.

Nessun server e nessun database: tutto avviene nel browser del cliente. Il sito
è pubblicato su **Vercel**.

## Indice

- [Avvio in locale](#avvio-in-locale)
- [Pubblicazione (Vercel)](#pubblicazione-vercel)
- [Configurazione: contatti e informazioni commerciali](#configurazione-contatti-e-informazioni-commerciali)
- [Cambiare prezzi e opzioni](#cambiare-prezzi-e-opzioni)
- [Come arriva una richiesta a RetroAvia](#come-arriva-una-richiesta-a-retroavia)
- [Architettura](#architettura)
- [Aggiungere un nuovo prodotto](#aggiungere-un-nuovo-prodotto)
- [Aree di ritaglio (ClipShape)](#aree-di-ritaglio-clipshape)
- [Immagini di ogni prodotto](#immagini-di-ogni-prodotto)
- [Traduzioni](#traduzioni)
- [SEO e anteprime dei link](#seo-e-anteprime-dei-link)
- [Test e controlli automatici](#test-e-controlli-automatici)
- [Stack tecnico](#stack-tecnico)

## Avvio in locale

Richiede [Node.js](https://nodejs.org/) 22 (o comunque una versione LTS ancora supportata).

```bash
npm install
npm run dev        # sito in locale su http://localhost:5173
```

Altri comandi:

```bash
npm run lint       # controlli di qualità del codice (ESLint)
npm test           # test automatici
npm run build      # controllo dei tipi + build di produzione in dist/
npm run preview    # anteprima locale della build di produzione
```

Prima di pubblicare una modifica conviene lanciare
`npm run lint && npm test && npm run build`: se passano tutti e tre, il sito è
pronto.

## Pubblicazione (Vercel)

Il progetto è collegato a Vercel: ogni push sul branch `main` del repository
GitHub viene pubblicato in automatico. `vercel.json` contiene:

- la regola che rimanda ogni indirizzo all'app (così `/console/gba-sp` funziona
  anche aprendolo direttamente);
- le intestazioni di sicurezza (Content-Security-Policy & co.);
- la cache lunga per i file in `assets/` e per le immagini.

Se un giorno passerai a un dominio tuo, imposta su Vercel (*Settings →
Environment Variables*) la variabile `VITE_SITE_URL` con il nuovo indirizzo
(es. `https://lab.retroavia.it`): meta tag, sitemap, `robots.txt`, dati
strutturati e link di configurazione si aggiornano da soli.

## Configurazione: contatti e informazioni commerciali

Tutto ciò che è specifico dell'attività vive in **`src/config/site.ts`**.

| Cosa | Dove | Note |
| --- | --- | --- |
| Email e Instagram | `RETROAVIA_EMAIL`, `RETROAVIA_INSTAGRAM_HANDLE` | Usati da header, footer, pannello di invio e biglietto preventivo. |
| Numero WhatsApp | `RETROAVIA_WHATSAPP` | Formato internazionale senza `+` (es. `393331234567`). **Se vuoto il pulsante WhatsApp non compare.** È l'unico canale che precompila davvero il messaggio: vale la pena valorizzarlo. |
| Tempi, spedizione, pagamento, console del cliente | `BUSINESS_INFO` | Ogni voce vuota viene omessa; se sono tutte vuote il riquadro "Informazioni utili" non compare. Ogni voce ha il testo italiano e, facoltative, le traduzioni. |

## Cambiare prezzi e opzioni

- **Orologi**: prezzo base e opzioni sono nel file del prodotto
  (`src/data/products/casio-f91w.ts`, `casio-a158w.ts`), dentro `pricing`.
- **Console**: le opzioni comuni (livello di modifica, etichetta, batteria,
  audio, display, LED, box, cover, console fornita dal cliente, colore
  pulsanti) sono in `src/data/pricing/consoleOptions.ts`; i colori scocca di
  ogni modello in `src/data/pricing/shellColors.ts`.

Ogni opzione ha un `price` in euro (può essere negativo, es. lo sconto se il
cliente fornisce la console) e, facoltative, le traduzioni (`labelI18n`). I
totali sono calcolati in centesimi, quindi non ci sono errori di
arrotondamento. Dopo una modifica ai prezzi lancia `npm test`: i test
verificano che i dati restino coerenti.

### Regole di compatibilità tra opzioni

Alcune lavorazioni richiedono di aprire la console (display IPS, kit LED,
colore scocca...) e non hanno senso con "Solo Game Boy (senza modifiche)". Il
vincolo è scritto **in un solo punto**, la costante `RICHIEDE_SCOCCA_NUOVA` in
`consoleOptions.ts`, e si applica mettendo `requires: [RICHIEDE_SCOCCA_NUOVA]`
sull'opzione o sull'intero gruppo. Il resto è automatico: l'opzione appare
disattivata con la spiegazione, la selezione ricade sulla prima voce valida e
il totale e il riepilogo non contano mai una voce impossibile.

## Come arriva una richiesta a RetroAvia

Il sito non ha un backend: la richiesta viaggia attraverso un canale scelto
dal cliente. Il pannello di invio (`SendPanel`) funziona in due passi:

1. **Genera il render**: un PNG ad alta risoluzione del prodotto
   personalizzato, scaricato sul dispositivo. Accanto c'è il **file di
   stampa** (solo la grafica del cliente, con trasparenza fuori dall'area e
   nei fori): è il materiale di lavoro per realizzare il pezzo.
2. **Invia**: condivisione nativa dal telefono (render + file di stampa +
   testo), email con testo precompilato, WhatsApp (se configurato) o
   Instagram. Se al momento dell'invio il render non è aggiornato, viene
   rigenerato e scaricato in automatico. Per Instagram c'è anche il
   **biglietto preventivo**: un'unica immagine con render, riepilogo e totale.

Ogni messaggio contiene:

- il **codice richiesta** (es. `RA-0923-K7QF`: mese, giorno e quattro
  caratteri casuali), stampato anche sul biglietto preventivo, per ritrovare
  la conversazione;
- il **riepilogo** delle opzioni scelte (solo quelle disponibili), le note e i
  contatti facoltativi lasciati dal cliente;
- il **link di configurazione** (`…/console/gba-sp?c=…`), che riapre il
  configuratore esattamente su quelle scelte e note. Puoi aprirlo,
  correggerlo e rimandarlo al cliente.

L'immagine del cliente **non viaggia mai nel link** (e nemmeno i suoi
contatti): arriva come render allegato. Le scelte in corso restano salvate nel
browser del cliente, quindi ricaricando la pagina non si perde nulla.

## Architettura

Navigazione "a imbuto" su tre livelli, con URL puliti (React Router):

```
/                          → Home: categorie, come funziona, lavori realizzati
/:categorySlug             → Modelli di una categoria (es. /orologi)
/:categorySlug/:modelSlug  → Configuratore del modello (es. /orologi/casio-f91w)
```

Il motore di editing non conosce nulla di specifico su un prodotto: tutto ciò
che riguarda un modello (immagini, area di ritaglio, prezzi, testi) è nei file
di `src/data/`. **Aggiungere un prodotto non richiede di toccare il motore.**

```
src/
├── config/site.ts              → Dominio, contatti, informazioni commerciali
├── data/
│   ├── categories.ts           → Categorie
│   ├── products/*.ts           → Un file per prodotto + index.ts (elenco e ricerca)
│   ├── pricing/                → Opzioni e colori condivisi tra le console
│   ├── gallery.ts, howItWorks.ts → Contenuti della home
├── types/                      → ProductConfig, ClipShape, strati del collage
├── hooks/
│   ├── useCollage.ts           → Strati del collage + annulla/ripeti
│   ├── useOrderDraft.ts        → Opzioni, note, contatti, codice richiesta, bozza salvata e link condiviso
│   ├── useImageTransform.ts    → Matematica di posizione/scala/rotazione (inquadratura iniziale)
│   └── …                       → Meta tag, dati strutturati, toast, immagini, animazioni
├── utils/
│   ├── pricing.ts              → Motore prezzi, riepilogo testuale
│   ├── shareConfig.ts          → Link di configurazione e codice richiesta
│   ├── clipShapes.ts           → Area di ritaglio → clip-path CSS / Canvas 2D / SVG
│   ├── exportImage.ts          → Render finale e file di stampa
│   ├── exportQuoteCard.ts      → Biglietto preventivo
│   ├── fileValidation.ts       → Controllo, conversione e riduzione delle immagini caricate
│   └── sendLinks.ts, share.ts  → Link email/WhatsApp, condivisione nativa, appunti
├── components/
│   ├── configurator/           → Canvas, strumenti, opzioni e prezzo, invio
│   ├── layout/, cards/, home/, gallery/, common/
├── i18n/                       → Testi dell'interfaccia in 4 lingue
└── pages/                      → Home, Categoria, Configuratore, 404
scripts/                        → Strumenti per generare le immagini dei prodotti (Python)
```

### Il motore di editing, in breve

- Coordinate dell'area di ritaglio e dimensioni del canvas sono sempre in
  **pixel nativi** della foto del prodotto.
- A schermo lo stage è posizionato con **percentuali CSS** (incluso il
  `clip-path`): è responsive per costruzione. Per gli orologi l'editor parte
  ingrandito sul display (`editorView`), con un pulsante per vedere il
  prodotto intero.
- Trascinamento, pizzico a due dita, maniglie (scala e rotazione), rotellina e
  tastiera aggiornano uno stato `{ x, y, scale, rotation }` in pixel nativi;
  ogni modifica entra nella cronologia (annulla/ripeti).
- L'export applica lo stesso stato, con la stessa matematica, su un canvas
  alla risoluzione nativa: il PNG corrisponde esattamente all'anteprima.
- Se il prodotto ha una **mappa delle ombre** (`shadingImage`), bordi,
  rilievi e fessure della scocca vengono moltiplicati sopra all'immagine del
  cliente, sia nell'anteprima sia nel render: la grafica non sembra più
  "incollata" piatta sulla foto.

Per ricavare coordinate in pixel nativi apri un configuratore con `?debug=1`
(es. `/orologi/casio-f91w?debug=1`): il canvas mostra le coordinate sotto il
puntatore.

## Aggiungere un nuovo prodotto

1. Crea `src/data/products/<slug>.ts` che esporti un `ProductConfig` (usa uno
   dei file esistenti come modello).
2. Metti le immagini in `public/products/<slug>/` (vedi
   [Immagini di ogni prodotto](#immagini-di-ogni-prodotto)).
3. Aggiungi il prodotto all'array `allProducts` in
   `src/data/products/index.ts`.
4. Se serve una categoria nuova, aggiungila in `src/data/categories.ts`.
5. Lancia `npm test`: verifica tra l'altro che l'area di ritaglio e i fori
   stiano dentro alla foto.

Routing, pagine, sitemap e anteprime social si aggiornano da soli.

## Aree di ritaglio (`ClipShape`)

- **Forma semplice** (`rect` con eventuale `radius`, `ellipse`, `polygon`): un
  solo contorno. Orologi (il display LCD) e Game Boy Advance SP (il coperchio).
- **Forma composta** (`compound`): un contorno esterno (`outer`) più dei fori
  (`holes`). Game Boy Color e Game Boy Advance: l'immagine copre la scocca, ma
  schermo, croce direzionale, tasti e LED restano quelli della foto.

I contorni delle console sono ricavati dalla foto (trasparenza e bordi dei
tasti) e seguono la sagoma reale: la croce direzionale e i tasti sono ritagliati
sul bordo esterno della fessura che li circonda, le ombre sotto ai tasti le
ricrea la mappa delle ombre.

**Per gli orologi** l'immagine del cliente finisce sotto a `overlayImage`: le
sole cifre e icone del display, con trasparenza, così l'ora resta sempre
leggibile sopra alla grafica.

## Immagini di ogni prodotto

In `public/products/<slug>/`:

| File | A cosa serve | Indicazioni |
| --- | --- | --- |
| `base.webp` | Foto del prodotto: sfondo del configuratore e del render | Con trasparenza attorno al prodotto; **deve** misurare esattamente `canvas.width × canvas.height` |
| `thumb.webp` | Miniatura nelle card | ~480 px di lato lungo |
| `overlay.webp` | Solo orologi: cifre e icone del display, con trasparenza | Stesse dimensioni di `base.webp` |
| `shading.webp` | Facoltativa: mappa delle ombre | `python scripts/genera-ombre.py public/products/<slug>/base.webp public/products/<slug>/shading.webp` |
| `social.jpg` | Facoltativa: anteprima dei link sui social (1200 × 630) | `python scripts/genera-anteprime-social.py public/products/<slug>/base.webp public/products/<slug>/social.jpg` |

Gli script in `scripts/` richiedono Python 3 con Pillow e NumPy
(`pip install pillow numpy`) e vanno rilanciati solo se cambia la foto del
prodotto. Le foto originali ad alta risoluzione (cartella `Immagini/`) non
fanno parte del sito e sono escluse da git.

## Traduzioni

Il sito è in italiano, inglese, spagnolo e francese (la lingua segue il
browser ed è modificabile dal menu in alto).

- Testi dell'interfaccia: `src/i18n/translations.ts`. L'italiano è la fonte di
  verità; una chiave mancante in un'altra lingua ricade sull'italiano.
- Testi dei dati (nomi, descrizioni, opzioni): campi `*I18n` accanto al testo
  italiano nei file di `src/data/`.

Il messaggio che arriva a RetroAvia (riepilogo, biglietto preventivo) è sempre
in italiano, qualunque sia la lingua del cliente.

## SEO e anteprime dei link

I bot che generano l'anteprima dei link (Instagram, WhatsApp, Telegram,
Facebook) **non eseguono JavaScript**. Per questo, al termine di ogni build, il
plugin `seoStaticPages` in `vite.config.ts` genera:

- una pagina HTML statica per ogni rotta, con titolo, descrizione, immagine
  (`socialImage` del prodotto, se c'è) e indirizzo canonico già scritti;
- la `sitemap.xml`, ricavata dagli stessi dati dei prodotti;
- l'indirizzo della sitemap dentro `robots.txt`.

Succede da sé a ogni `npm run build`; se qualcosa va storto la build prosegue
comunque con un avviso.

**Da fare in futuro**: le quattro lingue condividono lo stesso indirizzo, quindi
Google indicizza solo l'italiano. Servirebbero rotte per lingua
(`/en/orologi/...`) e i tag `hreflang`.

## Test e controlli automatici

```bash
npm test
```

I test coprono le parti in cui un errore costa davvero: **motore prezzi**
(totali in centesimi, sconti, compatibilità, riepilogo), **aree di ritaglio**
(coerenza dei dati di ogni prodotto, fori dentro al contorno), **link di
configurazione e codice richiesta**, **inquadratura iniziale** delle immagini.
Girano sui dati reali, quindi intercettano anche gli errori nei file di
`src/data/`.

Il workflow `.github/workflows/ci.yml` esegue lint, test e build a ogni push:
se qualcosa si rompe te ne accorgi su GitHub prima che arrivi online. (Se la
cartella `.github/workflows/` non c'è ancora, il file è pronto in
`Claude outputs/ci.yml`: basta spostarlo lì.)

## Stack tecnico

- [React 19](https://react.dev/) + [TypeScript](https://www.typescriptlang.org/)
- [Vite](https://vite.dev/) come build tool, [Vitest](https://vitest.dev/) per i test
- [React Router](https://reactrouter.com/) per la navigazione
- [Tailwind CSS 4](https://tailwindcss.com/) per lo stile
- Nessuna libreria per il canvas: CSS (`clip-path`, `transform`, `mask`,
  `mix-blend-mode`) per l'anteprima interattiva e Canvas 2D per l'export
- Vercel per hosting e statistiche anonime (Vercel Web Analytics)
