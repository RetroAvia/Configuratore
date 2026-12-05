# Interventi sul configuratore RetroAvia Lab

Questo documento elenca tutto ciò che è stato modificato, perché, e cosa resta
da fare. Ogni voce riporta il file interessato, così è facile ritrovare il
contesto leggendo i commenti nel codice.

---

## Revisione del 23 settembre 2026 (dopo l'audit)

Applicate le correzioni del report *RetroAvia Lab — Audit del Configuratore*
(i codici B.., F.., G.., T.. sono quelli del report). Nessuna regola di prezzo
è stata cambiata: quelle restano una tua decisione (B12, in fondo).

### Cosa fare adesso, nell'ordine

1. **Sblocca git** (B13). Chiudi VS Code, poi elimina a mano
   `.git/index.lock` e `.git/.MERGE_MSG.swp`: finché c'è `index.lock` ogni
   comando git fallisce.
2. **Togli l'archivio da 36 MB dal repository**. È tracciato da git:
   ```bash
   git rm --cached .tmp-repro-archive.tar.gz
   ```
   poi cancella il file dalla cartella.
3. **Attiva la CI e fai pulizia** (non potevo farlo io: la cartella
   `.github` è protetta e non posso cancellare file). Crea la cartella
   `.github/workflows/` e spostaci dentro `Claude outputs/ci.yml` (aggiornato
   a Node 22), poi elimina la cartella `Claude outputs/` e i file non più
   usati: `public/spa-redirect.js`, `public/products/casio-f91w/base.svg`,
   `public/logo.png` (identico a `public/icon-512.png`).
4. **Controlla e pubblica**:
   ```bash
   npm install
   npm run lint && npm test && npm run build
   npm run dev          # prova veloce: una console e un Casio, da PC e da telefono
   git add -A
   git commit -m "Revisione dopo l'audit: annulla, render, preventivo, console, telefono"
   git push
   ```
   Vercel pubblica da solo. Da qui non ho potuto lanciare `npm run lint` (il
   registro npm non è raggiungibile): i tipi, i 52 test e le prove nel browser
   sono passati, ma il lint va fatto una volta da te.
5. **Compila in `src/config/site.ts`** le voci ancora vuote di
   `BUSINESS_INFO` (spedizione, pagamento, invio della propria console) e, se
   vuoi, `RETROAVIA_WHATSAPP`. I tempi di realizzazione li ho già scritti
   riprendendo "Come funziona" (1 settimana orologi, 4–5 settimane console):
   controlla che siano giusti.

### Cosa è cambiato

**Ciò che arriva a te è sempre giusto**

- Annulla/Ripeti rifatti da zero (`hooks/useCollage.ts`): ogni spostamento è
  un passo, annullare non cancella più l'immagine, e rimuovere e poi annullare
  riporta un'immagine visibile (B01, B09).
- Il render è legato allo stato esatto del collage: se sposti, scali o ruoti,
  "Scarica di nuovo", condivisione e biglietto rigenerano quello nuovo; al
  clic su Email/Instagram/WhatsApp, se serve, il render aggiornato viene
  generato e scaricato in automatico (B02, B11).
- Codice richiesta univoco `RA-MMGG-XXXX` (data + 4 caratteri casuali),
  salvato nella bozza e nel link, mostrato nel riepilogo e nel messaggio di
  conferma (B04).
- Riepilogo, email e biglietto non riportano più le opzioni non applicabili né
  la riga base a 0 € (B06); totali in centesimi (B27).
- Biglietto preventivo con altezza calcolata sul contenuto, sempre in italiano,
  note su più righe senza testo perso (B03, B21).
- Email più corta (circa 1.500 caratteri invece di 1.900–2.800) e indirizzo
  email visibile con pulsante Copia, per chi non ha un programma di posta (B14).
- Nuovo **file di stampa**: solo la grafica del cliente ad alta risoluzione,
  con trasparenza fuori dall'area e nei fori (F02). Viene condiviso insieme al
  render dal telefono.
- Il preventivo si può inviare anche senza immagine, per le sole lavorazioni
  tecniche (F04).
- Riquadro "Informazioni utili" nel pannello di invio, alimentato da
  `BUSINESS_INFO` (B10).

**Console più realistiche**

- Fori ricalcolati sulla foto: croce direzionale, A/B, Start/Select e
  pannello dello schermo seguono i bordi reali (niente più aloni); aggiunto il
  LED del Game Boy Advance; contorni della scocca ricavati dalla trasparenza
  della foto, senza scalini (B07). Sul Color la striscia bianca in alto e il
  bordo curvo dello schermo sono corretti; sull'Advance l'immagine non esce
  più dalla sagoma negli angoli in basso.
- **Mappa delle ombre** per le tre console (`shading.webp`): rilievi, logo
  Nintendo, griglia dell'altoparlante e fessure dei tasti tornano visibili sopra
  la grafica, sia in anteprima sia nel render (G01).
- Display dei Casio: l'area copre tutto l'LCD con gli angoli arrotondati reali
  (sull'A158W restava una fascia grigia in alto e a sinistra).

**Da telefono e nell'editor**

- La pagina scorre anche sopra il canvas; si trascina l'immagine solo dopo
  averla toccata, e il pulsante "✓ Fatto" la rilascia (B05).
- Orologi: l'editor parte ingrandito su cassa e display, con "Vedi intero"
  (G04). Su computer il canvas resta visibile mentre scorri (G02).
- Maniglie da 44 px di area toccabile, pulsanti info più grandi (G05); zone
  cliccabili limitate all'area visibile (B18); il pizzico non cambia strato
  (B19).
- "Centra" tiene conto della rotazione; limiti di zoom molto più ampi;
  avviso quando un'immagine è così ingrandita da rischiare di sgranare
  (B15, B16, F03).
- Foto enormi ridotte a 4.000 px al caricamento, HEIC tentato con messaggio
  dedicato se il browser non lo apre, limite 25 MB (B17).
- Miniature vere negli strati (G08); strumenti di posizionamento nascosti
  finché non c'è un'immagine (G12); opzioni non disponibili chiuse su una riga,
  colori su due colonne, etichette mai tagliate (G07, B22).
- Avviso prima di chiudere la pagina con un lavoro non inviato (F05, in parte).

**Sito**

- Ogni pagina si apre dall'alto (B08); dopo un nuovo deploy la pagina si
  ricarica da sola invece di mostrare un errore (B24); schermata d'errore
  dentro il layout, con header e uscita (B30); icona audio stabile (B29);
  foto del prodotto precedente mai più mostrata al cambio pagina, con
  messaggio se la foto non si carica (B20).
- Testi allineati all'interfaccia e al servizio (niente più "gratis" o
  "scarica il risultato"), traduzioni mancanti aggiunte, didascalia della
  galleria corretta (B25, B21, B26, G10). Home con pulsante "Inizia a personalizzare" e
  categorie con le foto dei prodotti (G09).
- Anteprime social dedicate per ogni prodotto (`social.jpg`, 1200 × 630) nelle
  pagine statiche (B23).
- Privacy: i contatti del cliente non finiscono più nel link di
  configurazione (T06, in parte).
- Nuovi eventi statistici: immagine caricata, invio, file di stampa (F14).

**Codice**

- `ConfiguratorPage.tsx` diviso: collage e cronologia in `useCollage`,
  opzioni/note/contatti/codice/bozza in `useOrderDraft` (T01); calcoli di link
  e riepilogo memorizzati (B28, in parte).
- Rimosso codice inutilizzato (B31); README riscritto per Vercel e per
  l'architettura attuale, con "come cambiare prezzi e prodotti" (B32).
- Test: da 38 a 52 (inquadratura, centesimi, codice richiesta, fori dentro
  al contorno...). CI pronta in `Claude outputs/ci.yml` con Node 22, da
  spostare in `.github/workflows/` (T03).
- `scripts/genera-ombre.py` e `scripts/genera-anteprime-social.py` per
  rigenerare ombre e anteprime se cambi una foto; `.gitignore` esclude
  `Immagini/` (T10).

### Cosa resta da fare

1. **Decisioni di prezzo (B12)**: cosa comprende "Solo Game Boy", se lo sconto
   "Game Boy fornito" vale con ogni livello, se il Nero Solido del Color
   richiede l'USB-C, prezzo dell'etichetta olografica, e quale livello di
   modifica proporre di default (oggi "Solo Game Boy").
2. **Invio automatico (F01)**: un piccolo backend su Vercel che riceve render,
   file di stampa e riepilogo. È il salto di qualità più grande.
3. **Colore scocca visibile sul canvas (F06)** e **editor a schermo intero su
   telefono (G03)**.
4. Salvataggio delle immagini nella bozza (F05), livello testo (F07),
   strumenti immagine (F08), percorso a passi (G06), FAQ e recensioni (G14).
5. Pagina privacy e font ospitati localmente (T06), monitoraggio errori
   (T04), rotte per lingua (F15).

---

## Interventi precedenti (prima dell’audit)

### Cosa fare dopo quegli interventi

```bash
npm install     # installa la nuova dipendenza di test (vitest)
npm run lint    # controlli di qualità
npm test        # 38 test automatici
npm run build   # build di produzione
npm run dev     # prova in locale
```

(Il file **`.github/workflows/ci.yml`**, allora consegnato a parte, ora è al
suo posto: vedi la revisione del 23 settembre qui sopra.)

#### Cose da compilare a mano (facoltative ma consigliate)

In **`src/config/site.ts`**:

- `RETROAVIA_WHATSAPP` — numero in formato internazionale senza `+`
  (es. `393331234567`). È l'unico canale che precompila davvero il testo del
  messaggio. Finché è vuoto, il pulsante WhatsApp semplicemente non compare.
- `BUSINESS_INFO` — tempi di realizzazione, spedizione, pagamento, cosa succede
  se il cliente manda la propria console. Non le ho inventate: compila solo
  quelle di cui conosci la risposta. Se restano tutte vuote, il riquadro non
  viene mostrato.

Su Vercel, quando avrai un dominio tuo, imposta la variabile d'ambiente
`VITE_SITE_URL`: aggiorna in un colpo solo meta tag, sitemap, `robots.txt`,
dati strutturati e link di configurazione.

---

### 1. Bug corretti

| Problema | File | Cosa succedeva |
| --- | --- | --- |
| **Zoom con la rotellina non funzionante** | `ConfiguratorCanvas.tsx` | React registra `onWheel` come listener "passive", dove `preventDefault()` viene ignorato: l'immagine si ingrandiva ma la pagina scorreva comunque sotto al puntatore. Ora il listener è registrato a mano con `{ passive: false }`, e la rotellina agisce solo quando c'è un'immagine selezionata (altrimenti la pagina scorre normalmente). |
| **Effetti collaterali dentro gli aggiornamenti di stato** | `ConfiguratorPage.tsx` | `URL.revokeObjectURL` veniva chiamata dentro `setLayers(...)`. Gli updater devono essere puri: React li esegue due volte in sviluppo, e lo stesso URL veniva revocato due volte. Ora la revoca avviene fuori. |
| **Il limite di 6 immagini si poteva superare** | `ConfiguratorPage.tsx` | Il conteggio usava `layers.length`, che durante una decodifica in corso è ancora indietro. Ora c'è un contatore di "prenotazioni" (`layerCountRef`) allineato anche da annulla/ripeti e dalla rimozione. |
| **Immagini perse cambiando prodotto durante un caricamento** | `ConfiguratorPage.tsx` | Un file ancora in decodifica finiva nel collage del prodotto sbagliato. Ora ogni caricamento porta un contrassegno di "generazione" e quelli vecchi vengono scartati liberando la memoria. |
| **Il trascinamento accettava una sola immagine** | `ConfiguratorCanvas.tsx` | L'input file è `multiple`, il drag&drop no: trascinandone tre ne veniva caricata una, in silenzio. |
| **Evidenziazione del trascinamento che sfarfallava** | `ConfiguratorCanvas.tsx` | `dragleave` scatta anche passando da un elemento figlio all'altro. Ora c'è un contatore entra/esce. |
| **Il totale "saltava indietro"** | `useAnimatedNumber.ts` | Cambiando opzione a metà animazione, la successiva ripartiva dall'ultimo valore *completato*. Ora riparte dal valore realmente a schermo, e l'ultimo fotogramma assegna il valore esatto (niente totali tipo `119,899999 €`). |
| **Angoli arrotondati diversi tra anteprima ed export** | `clipShapes.ts` | Una percentuale sola nel `border-radius` viene risolta sulla larghezza in orizzontale e sull'altezza in verticale: sul Casio F-91W (1114×2021) gli angoli risultavano ellittici in anteprima e circolari nel PNG. Ora si usano due valori separati. |
| **Duplicazione di uno strato senza rete di sicurezza** | `ConfiguratorPage.tsx` | Nessuna gestione degli errori: in caso di fallimento restavano un posto occupato e un URL appeso in memoria, senza alcun messaggio. |
| **Timer dei toast mai annullati** | `useToasts.ts` | Un toast mostrato appena prima di cambiare pagina lasciava un aggiornamento di stato su un componente smontato. |
| **Pulizia dei dati strutturati che poteva lanciare** | `useStructuredData.ts` | `removeChild` su un tag già rimosso fa cadere l'albero React. Ora si usa `remove()`. |
| **Backspace cancellava l'immagine** | `ConfiguratorPage.tsx` | Troppo facile perdere lavoro per sbaglio uscendo da un campo di testo. Ora cancella solo `Canc`. |
| **Slider "Dimensione" inutilizzabile** | `Toolbar.tsx`, `useImageTransform.ts` | Da 0,05 a 8 in scala lineare: tutto l'intervallo utile stava nei primi millimetri. Ora è logaritmica (ogni tacca cambia la dimensione della stessa percentuale). |
| **Chiave di lista non stabile** | `SendPanel.tsx`, `pricing.ts` | Le righe del riepilogo usavano il titolo del gruppo come chiave; ora usano l'id, che non cambia con la lingua. |
| **Testo alternativo in italiano fisso** | `ConfiguratorCanvas.tsx` | In un sito a quattro lingue. Ora è tradotto. |

### 2. Come arriva una richiesta: il problema più grande

Il configuratore non sapeva dire *cosa* avesse configurato il cliente: il
preventivo esisteva solo dentro un PNG, non ricostruibile. Ora:

- **Link di configurazione** (`utils/shareConfig.ts`): prodotto, opzioni, note e
  contatti codificati nell'indirizzo (`?c=…`). Lo apri e il configuratore torna
  esattamente com'era: puoi correggerlo e rimandarlo indietro. L'immagine non
  viaggia nel link — la promessa "nessun upload" resta intatta.
- **Codice richiesta** (es. `RA-7F3KQ`): breve, senza caratteri ambigui,
  stampato sul biglietto preventivo e incluso nel messaggio. Serve a ritrovare
  una conversazione mesi dopo.
- **Condivisione nativa** (`utils/share.ts`): su telefono, render e riepilogo
  passano direttamente all'app scelta dal cliente. È il percorso più corto
  all'invio, ed elimina il passaggio in cui si perdevano più richieste
  ("scarica → apri Instagram → ritrova il file in galleria").
- **WhatsApp** (facoltativo): l'unico canale che precompila davvero il testo.
- **Campi di contatto** facoltativi (nome, email, Instagram): senza, una
  richiesta interrotta a metà è irrecuperabile.
- **Avviso sui link `mailto:` troppo lunghi**: con 11 gruppi di opzioni più le
  note si superano i limiti di alcuni programmi di posta, che troncano il testo.
  Ora il pannello se ne accorge e suggerisce di copiare il riepilogo.
- **Dichiarazione sui diritti dell'immagine**: una spunta obbligatoria prima
  dell'invio. I clienti caricheranno personaggi e loghi altrui, e chi realizza
  il pezzo sei tu.

### 3. Preventivi impossibili

Si potevano selezionare insieme "Solo Game Boy (senza modifiche)" e display IPS,
kit LED, audio nuovo, batteria maggiorata, colore scocca: preventivi da
rinegoziare a mano, con quello che comporta in termini di credibilità.

Ora esiste un motore di regole dichiarativo (`types/product.ts`,
`utils/pricing.ts`): l'opzione incompatibile appare disattivata **con la
spiegazione del perché**, la selezione ricade da sola su una voce valida e il
totale non conta mai una voce impossibile. Il vincolo è scritto in un solo
punto — `RICHIEDE_SCOCCA_NUOVA` in `data/pricing/consoleOptions.ts` — e si
applica con una riga.

> **Da verificare con te:** ho considerato incompatibili con "senza modifiche"
> audio, display, kit LED, batteria, colore scocca e colore pulsanti. Ho invece
> lasciato libere etichetta, box 3D e cover trasparente, perché sono esterne e
> applicabili anche a una console non aperta. Se qualcuna di queste scelte non
> corrisponde a come lavori, si cambia in una riga.

### 4. SEO e anteprime dei link

- **Pagine statiche per rotta** (plugin `seoStaticPages` in `vite.config.ts`):
  i bot di Instagram, WhatsApp e Telegram non eseguono JavaScript, quindi
  qualunque link condiviso mostrava sempre l'anteprima generica della home.
  Ora ogni rotta ha la propria copia dell'HTML con titolo, descrizione e
  immagine del prodotto già dentro.
- **Sitemap e `robots.txt` generati** dagli stessi dati dei prodotti: niente più
  file da aggiornare a mano quando aggiungi un modello.
- **Indirizzo canonico** su ogni pagina: senza, ogni link di configurazione
  condiviso sarebbe stato visto da Google come una pagina duplicata.
- **Dominio in un solo punto** (`config/site.ts`, variabile `VITE_SITE_URL`):
  prima era scritto a mano in sei file.
- **`AggregateOffer`** con prezzo minimo e massimo al posto di un singolo
  prezzo di partenza che quasi nessun ordine reale rispetta.
- **`noindex`** sulle pagine "non trovato".

### 5. Prestazioni

| Intervento | Guadagno |
| --- | --- |
| Logo ridotto (`logo-128.webp`) | da 256 KB a 6 KB, su **ogni** pagina |
| Miniature dedicate dei prodotti | pagina "Orologi" da ~800 KB a ~103 KB di immagini |
| `React.lazy` sul configuratore | la home non scarica più il motore di editing |
| `memo` su pannello prezzi, canvas e barra strumenti | durante un trascinamento non si ricalcolano più 11 gruppi e 30 radio a ogni movimento del dito |
| `width`/`height` sulle immagini | niente più salti del layout mentre caricano (Google li misura) |
| Cache lunga per immagini e asset (`vercel.json`) | visite successive molto più rapide |

### 6. Accessibilità

- L'area di caricamento è ora raggiungibile da tastiera e annunciata come
  pulsante.
- Il totale cambia con `aria-live`: chi non vede lo schermo non sceglie più alla
  cieca.
- Le slider annunciano "120%" e "45°" invece del numero grezzo della tacca.
- Le opzioni disattivate spiegano il perché anche agli screen reader.

### 7. Qualità del codice

- **38 test automatici** (`npm test`) su motore prezzi, aree di ritaglio e link
  di configurazione — eseguiti sui dati reali dei prodotti, quindi intercettano
  anche le incoerenze introdotte in `src/data/`.
- **CI** con lint, test e build a ogni push (file da creare a mano, vedi sopra).
- **Codice morto rimosso**: il meccanismo di reindirizzamento per GitHub Pages
  non serviva su Vercel e rischiava solo di mandare i visitatori su indirizzi
  storpiati. `public/404.html` è ora una vera pagina di cortesia.
- **Suoni spenti di default**: un sito che fa rumore al primo tocco è il genere
  di cosa che fa chiudere la scheda, soprattutto da telefono e in pubblico.
- **`.gitignore`**: aggiunta l'esclusione degli archivi. Nella cartella c'è
  `.tmp-repro-archive.tar.gz` da 36 MB: controlla se è finito in un commit con
  `git log --all --oneline -- .tmp-repro-archive.tar.gz`; se sì, il repository
  se lo porta dietro per sempre e va ripulito.

---
