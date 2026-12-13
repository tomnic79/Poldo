# Poldo HD — Il banchetto dei colori

Tributo amatoriale in 2D ad alta risoluzione al platformer per Amiga **Chubby Gristle** (Grandslam Interactive, 1988).
Il personaggio usa i fotogrammi di `main.jpg`, il vigile del secondo livello usa i frame di
`vigile_graz_trasparente.mp4` e il maggiolone usa `maggiolino_trasparente.png`; entrambi sono
rielaborati con la stessa palette e la stessa risoluzione degli sprite del protagonista. La moglie del livello finale usa le pose di
`moglie1.png` e `moglie2.png` e, quando lascia passare, la posa di `moglie-passa.jpg`, scontornate e ridotte con gli stessi criteri. Dopo tre oggetti
mangiati Poldo passa alle pose "grasso" di `grasso2.png`. La musica è
`theme.mp3` in loop. Gli altri sprite (nemici, cibo, porte, piattaforme) e gli sfondi sono
disegnati proceduralmente in canvas.

## Come si avvia

Apri `index.html` in un browser moderno (Chrome, Firefox, Edge, Safari).

Se preferisci un server locale:

```bash
cd /home/tomnic/Chubby
python3 -m http.server 8000
```

poi visita `http://localhost:8000`.

### Versione Windows portatile

Il pacchetto `Poldo-Windows.zip` contiene `Poldo.exe` con tutte le risorse incorporate:
scompattalo e fai doppio clic sull'eseguibile. Serve Windows 10/11 a 64 bit con il runtime
**Microsoft Edge WebView2** (di norma già presente); non richiede installazione.

## Controlli

| Azione | Tasti |
| --- | --- |
| Movimento | `←` `→` oppure `A` `D` |
| Salta | `Spazio` oppure `Ctrl` |
| Sale / scende dalle scale | `↑` / `↓` oppure `W` / `S` |
| Pausa | `P` oppure `Esc` |
| Ricomincia il livello | `R` |
| Parti dal livello 4 (finale) | `Ctrl` + `R` + `O` + `B` premuti insieme (mantiene il punteggio accumulato) |
| Attiva/disattiva audio | `M` |
| Inizia / riavvia | `Invio` |

Arrivati in fondo a una scala il personaggio si stacca automaticamente dal ripiano e può
camminare: per riagganciarsi basta rilasciare e premere di nuovo `↓` (o `↑`). Quando due
scale si sovrappongono viene scelta quella effettivamente più vicina al personaggio.

Su dispositivi touch compaiono pulsanti virtuali in basso allo schermo (incluso **SALTA**), e puoi anche fare **tap** sullo schermo per saltare.
Su **Android / iPhone** i pulsanti si spostano sotto il riquadro di gioco quando il telefono è in verticale,
mentre in orizzontale restano sovrapposti in basso ma diventano più piccoli per non coprire l'azione.

## Editor di livelli

La parte di editor è stata ideata e progettata dal mio amico Davz. Fatti vivo che ti aggiungo ai collaboratori!

Apri `editor.html` nel browser (stessa cartella del gioco). L'anteprima usa la stessa
grafica di `game.js`, quindi quello che vedi è quello che giocherai.

- **Strumenti** (barra in alto o tasti `1`–`8`): piattaforma (trascina per disegnarla),
  scala (clicca sul ripiano di partenza: scende da sola fino al ripiano sotto), cibo, nemico,
  punte, fiamma, razzo, stalattite; `S` sposta la partenza, `O` la porta, `V`/`Esc` seleziona.
- **Seleziona e trascina** per spostare; i quadratini gialli cambiano larghezza/altezza delle
  piattaforme, gli estremi delle scale e le ronde di nemici, razzi e moglie (linee tratteggiate).
  Con **Aggancia** attivo cibo, nemici di terra, trappole, porta e partenza si appoggiano da soli
  al ripiano più vicino; `Alt` durante il trascinamento lo disattiva insieme alla griglia.
- A destra ci sono le proprietà numeriche dell'elemento selezionato e i **Controlli**:
  partenza o porta nel vuoto, scale che non arrivano a un ripiano, ripiani o cibo che sembrano
  irraggiungibili, ronde che escono dal ripiano. Il controllo dei salti è indicativo.
- A sinistra: elenco dei propri livelli (nuovo, duplica, elimina, copia da un livello del gioco),
  nome, suggerimento, sfondo (cucina, giardino, panetteria, banchetto o semplice), colori,
  posizione nella partita, vigile con maggiolone e moglie davanti alla porta.
- **▶ Prova** apre `prova.html` in una nuova scheda e fa giocare subito quel livello
  (spuntando **2ª run** si prova la versione specchiata e più veloce).
- `Ctrl+Z` / `Ctrl+Y` annulla e ripete, `Ctrl+D` duplica, `Canc` elimina, frecce per spostare di 1 px
  (`Maiusc` per 10). Il lavoro si salva da solo nel browser.

Per mettere i livelli nel gioco premi **Salva livelli_custom.js** e salva il file nella cartella
del progetto, accanto a `index.html` (con Chrome/Edge si sceglie direttamente la cartella;
con altri browser il file finisce in Download e va spostato a mano). `index.html` lo carica
all'avvio: ogni livello viene inserito dopo il livello base scelto in **Posizione**, mentre
La Sala del Banchetto resta sempre l'ultima. Se il file manca o l'elenco è vuoto, il gioco
torna ai 4 livelli originali. **Dal progetto** ricarica nell'editor i livelli già presenti nel file.

Nella seconda run anche i livelli nuovi vengono specchiati; se la porta o la partenza stanno su
un ripiano che con lo specchio si sposta, vengono specchiate anche loro (e la moglie segue la porta).
Nel file, il campo `hardExtra` di ogni livello elenca le trappole in più della seconda run.

Il file `livelli_custom.js` incluso contiene già un livello nuovo, **Il Mercato all'Aperto**,
che si gioca dopo Il Giardino Incantato.

### File .pld (un livello per file)

Un file `.pld` contiene un solo livello (testo JSON: `{"format": "poldo-level", "version": 1, "level": {...}}`,
con il livello nello stesso formato di `livelli_custom.js`).

- Nell'editor: **💾 Salva .pld** (`Ctrl+S`) salva il livello aperto, **📂 Apri .pld…** (`Ctrl+O`)
  aggiunge uno o più file all'elenco; si possono anche trascinare i `.pld` sulla finestra dell'editor.
- Nel gioco: nella schermata iniziale (o dopo il game over) premi **L** e scegli un `.pld`, oppure
  trascina il file sulla pagina; il livello parte subito in `prova.html`. Lì si può premere di nuovo
  **L** per caricarne un altro.
- La casella **Specchia nella 2ª run** (campo `"mirror": false` nel file) lascia il livello uguale
  nella seconda run, utile per livelli con scritte o disegni: cambiano solo velocità e trappole in più.

Nella cartella `livelli/` c'è `GRW.pld`: la scritta **GRW** fatta di piattaforme e scale, con la porta
in cima alla W.

## Obiettivo

Raccogli tutte le prelibatezze sparse per il livello: quando hai preso l'ultima,
la porta si apre. Raggiungila per passare al piatto successivo. Attento ai topi,
alle api, ai fantasmi e a tutte le trappole: puoi schiacciare la maggior parte dei
nemici saltandoci sopra, ma **non** punte, fiamme, razzi e stalattiti.

Superare il quarto livello la prima volta non basta: compare un messaggio del
programmatore e si riparte dal primo livello in una **seconda run**. Qui piattaforme,
scale, cibo, nemici e trappole sono in posizioni diverse, i nemici sono più veloci e
ci sono due trappole in più per livello. Solo completando anche questa run il gioco
è davvero finito: il programmatore ti lascia un ultimo messaggio, che è la schermata
finale. Da lì si può ricominciare una nuova partita.

## Contenuti

- 4 livelli base (più quelli creati con l'editor) con tavolozze e sfondi animati diversi:
  **La Cucina Reale**, **Il Giardino Incantato**, **La Panetteria Dorata**,
  **La Sala del Banchetto**. Le trappole aumentano di livello in livello: prime
  punte, poi fiamme, razzi mobili e infine stalattiti.
- Nel Giardino Incantato il maggiolone (`maggiolino_trasparente.png`) è parcheggiato in divieto
  di sosta: il vigile animato (`vigile_graz_trasparente.mp4`) scrive la multa e, se passi accanto alla macchina,
  ti addebita 150 punti. Non costa una vita e puoi tornare a ripassare più tardi.
- Nella Sala del Banchetto, davanti alla porta, la moglie (`moglie1.png` e `moglie2.png`)
  cammina avanti e indietro per impedirti l'ingresso: se la tocchi ti respinge e ti toglie
  80 punti, ma puoi scavalarla con un salto ben calcolato. Con **almeno 5000 punti**
  però si arrende, si sposta subito dopo le punte e si ferma girata verso la porta con
  la scopa in mano (posa `moglie-passa.jpg`), lasciandoti passare.
- Il vigile (30 fotogrammi da `vigile_graz_trasparente.mp4`) e il maggiolino
  (`maggiolino_trasparente.png`) sono scontornati con gli stessi criteri ottimali degli
  altri sprite: sfondo rimosso con flood fill, alpha binario (solo 0 o 255), nessun alone,
  colori del bordo estesi sotto la trasparenza prima del ridimensionamento. Il vigile usa
  una tela fissa di 105×190 px e il maggiolino di 140×128 px, con la stessa palette di 30
  colori della scena.
- Fotogrammi del personaggio: 6 frame della corsa e 4 del salto da `main.jpg`; 4 frame
  della scala da `sale-ok.jpg`, con gli stessi criteri di scontorno. Rumore JPEG rimosso,
  frangia chiara del bordo eliminata, nessun alone bianco attorno alla sagoma; il bordo è
  trasparente e le zone interne chiare restano bianco opaco. I frame della scala vengono
  privati del margine trasparente e disegnati a dimensione fissa (66×96 px), pari
  all'altezza di quelli della corsa, così lo sprite non si ingrandisce né si
  rimpicciolisce passando da un fotogramma all'altro.
  La banda di descrizione e le altre righe di `main.jpg` non vengono usate.
- Dopo **3 oggetti mangiati** il protagonista diventa grasso: la corsa usa la riga di pose
  subito sotto l'intestazione di `grasso2.png` (4 frame), il salto usa la **seconda riga
  dal basso** e la scala la **terza riga dal basso** dello stesso foglio. Anche questi frame sono scontornati con gli stessi criteri
  (alpha binario, nessun alone, zone interne chiare opache) e, solo quando il personaggio
  è grasso, vengono disegnati tutti al 95%; la scala grassa resta comunque a dimensione
  fissa (62,7×91,2 px), senza effetto elastico. I quattro frame del salto sono ridotti con
  un unico fattore di scala, centrati su una tela comune e disegnati con un ulteriore 5%
  in meno rispetto agli altri frame grassi, così la sagoma mantiene sempre la stessa
  proporzione e non si rimpicciolisce passando da un fotogramma all'altro.
- Dopo **7 oggetti mangiati** Poldo passa alle pose di `grasso3.png`: la corsa usa la
  terza banda dall'alto, il salto la **terza riga dal basso** e la scala la **seconda
  riga dal basso**. I frame del salto sono ridotti con un unico fattore di scala e
  centrati su una tela comune, e vengono disegnati alla stessa altezza della corsa:
  durante il salto lo sprite non si ingrandisce.
- Musica: `theme.mp3` riprodotta in loop esattamente come fornita.
- Schermata intro: titolo **POLDO** e immagine `Poldo.png` (nella cartella base del progetto)
  mostrata in alto a colori pieni, senza velature, con una cornice di salsicce disegnata
  proceduralmente; tutte le scritte stanno sotto l'immagine.
- Nemici, trappole, cibo, porte e piattaforme: grafica procedurale in canvas,
  come nella primissima versione del remake. Sfondi HD con parallasse e particelle.
- Effetti sonori generati con WebAudio; a ogni vita persa viene riprodotto a caso uno dei
  10 campioni di `morte/` (file `0`–`9`), mentre al game over uno da `game over/`.
  Record salvato in `localStorage`.
- 3 vite nella prima run e 5 nella seconda (più difficile), punteggio, bonus di fine livello
  e messaggio finale del programmatore. Le cadute oltre
  **280 px** di altezza costano una vita; i salti normali e le discese brevi sono sicuri.
  Il personaggio è confinato dentro i bordi del livello e non può uscire dallo schermo.
  Ogni prelibatezza mangiata lo appesantisce: dopo la terza la sagoma diventa quella
  "grassa" di `grasso2.png`, mentre velocità, salto (più basso) e arrampicata diminuiscono
  progressivamente; il peso si azzera a ogni livello.

Realizzato come omaggio non ufficiale; i diritti del gioco originale restano ai rispettivi proprietari.
