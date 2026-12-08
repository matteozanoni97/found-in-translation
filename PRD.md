# PRD - Found in Translation (app)

Versione/data: 0.1 - 08/12/2026
Responsabile del prodotto: Matteo Zanoni (gioco e grafica di Emma e Matteo)
Stato: dinamica di gioco decisa con Matteo l'08/12/2026; le voci segnate
"proposta" sono scelte dell'agente non ancora confermate.
Hub: nessuno (progetto personale). Contesto di stampa del mazzo:
`../PROGETTO.md`.

## Sintesi

Found in Translation è un gioco di carte per coppie che imparano l'una la
lingua dell'altra: si pesca una sfida scritta in inglese e la si affronta
nella lingua che si sta imparando, mentre l'altro ascolta e assegna i punti.
L'app sostituisce il mazzo fisico con **un solo telefono**, che fa da mazzo,
timer, joker e segnapunti e passa di mano tra chi gioca e chi giudica.

È una PWA statica, gratuita, in un repository pubblico pubblicato su GitHub
Pages, installabile e utilizzabile offline. L'interfaccia è in inglese, come
le carte, così il gioco funziona con qualsiasi coppia di lingue.

## Utenti, bisogno e casi d'uso

- Sempre **due giocatori**.
- **Coppie bilingui o miste**, come quella per cui è nato il mazzo regalo,
  che vogliono giocare senza avere con sé le carte (in viaggio, al
  ristorante, a casa di altri).
- **Chiunque riceva il link**: i nomi dei giocatori si inseriscono a ogni
  partita, niente è personalizzato nel codice.
- Si gioca seduti vicini con un telefono: chi è di turno legge la carta
  senza mostrarla, poi passa il telefono a chi giudica.

## Regole di gioco (fonte: carta regole di Emma, con le modifiche di Matteo)

- Ogni giocatore sceglie il proprio livello: EASY, MEDIUM o HARD.
- A turno si pesca una sfida dal proprio livello, la si legge in silenzio e
  si risponde nella lingua del partner o in quella che si sta imparando.
  Niente risposte in inglese né dizionari, salvo che un joker lo permetta.
  Gli errori vanno bene se il significato è chiaro. Si può passare con zero
  punti.
- **Giudice = chi ascolta**: decide quanti punti dare a chi affronta la
  sfida.
- **Numero di turni scelto nel menù iniziale** (non più fisso a 10).
- **Joker: 2 a testa per partita** (numero modificabile nel menù), **al
  massimo uno per turno**, pescati **solo quando servono**, a caso. Se il
  joker pescato non si può usare in quel turno, **si perde**.
- Vince il punteggio più alto. In caso di pareggio si sceglie tra vittoria
  condivisa e un turno extra a testa fino allo spareggio.

### Categorie, timer e punti

| Categoria | Timer | Punti |
|---|---|---|
| NAME IT | 30 s | 1 per ognuna delle 5 cose valide (max 5) |
| QUICK FIRE | 20 s | 1 per ognuna delle 3 cose, +2 bonus se tutte e 3 (max 5). Le iniziali valgono nella lingua di arrivo |
| EXPLAIN IT | 60 s | 5 se l'altro indovina, 0 se no. Vietato dire la parola e mimare |
| SURVIVE IT | 90 s | 1 per ogni idea diversa e pertinente, max 5 |
| LOVE IT | nessuno | 1 per ogni idea diversa e pertinente, max 5 |
| CULTURE CLASH | nessuno | 1 per ogni idea diversa e pertinente, max 5. Si può citare un'espressione nella lingua originale, spiegandola |
| WHAT IF? | 60 s | 1 per ogni idea diversa e pertinente, max 5 |

Per le ultime quattro basta farsi capire: i piccoli errori di grammatica non
tolgono punti.

### Joker (10, uno per tipo)

| Joker | Testo (sintesi) | Cosa fa l'app | Quando si perde |
|---|---|---|---|
| SOS ENGLISH | Chiedi la traduzione di una parola in inglese e usala nella risposta | Mostra il testo | Mai |
| SWITCH! | Il partner fa la tua sfida nella sua lingua di arrivo; i punti vanno a te; lui tiene il suo turno | Il punteggio del turno va a chi ha pescato la carta; il partner non consuma il suo turno | Mai |
| DOUBLE TROUBLE | Raddoppia i punti di questa sfida | Punteggio x2 (fino a 10) | Mai |
| TIME MACHINE | 30 secondi in più su una sfida a tempo | Timer +30 s | Sfida senza timer |
| NOT TODAY | Scarta la sfida e pescane un'altra dal tuo livello | Nuova carta, stesso turno | Mai |
| HELP ME, DARLING | Il partner può darti fino a tre indizi nella tua lingua di arrivo | Mostra il testo | Mai |
| CHARADES | Mima una parola che non sai; il partner dice la parola, tu la ripeti e la usi | Mostra il testo | Mai |
| SECOND CHANCE | Se hai preso zero, ritenta subito con lo stesso tempo; il nuovo punteggio sostituisce lo zero | Dopo un punteggio 0 propone il nuovo tentativo con lo stesso timer | Punteggio diverso da 0 |
| DICTIONARY PASS | Cerca una parola prima o durante la sfida | Mostra il testo | Mai |
| TOGETHER IS BETTER | Fate la sfida insieme nella lingua di arrivo di chi è di turno; entrambi prendete i punti | Il punteggio del turno va a entrambi | Mai |

Il testo integrale delle carte sta in `data/cards.json` e `data/jokers.json`
(vedi Prerequisiti).

## Requisiti e accettazione

| ID | Requisito | Risultato verificabile |
|---|---|---|
| RF-01 | Menù iniziale: nomi dei giocatori, livello per giocatore, numero di turni, joker a testa | Si avvia una partita con nomi, livelli, turni (predefinito 10) e joker (predefinito 2) scelti; i valori predefiniti funzionano senza toccare nulla |
| RF-02 | Esattamente 2 giocatori (decisione di Matteo, 08/12/2026): il giudice è sempre l'altro, SWITCH! e TOGETHER IS BETTER coinvolgono sempre il partner | I turni si alternano e ognuno fa il numero di turni scelto |
| RF-03 | Schermata di passaggio prima di ogni carta ("Pass the phone to <nome>") | La carta non è mai visibile prima che chi è di turno tocchi "Draw" |
| RF-04 | Pesca dal mazzo del livello del giocatore, senza ripetizioni nella partita; se il mazzo finisce si rimescola da solo | In una partita nessuna carta esce due volte finché il suo mazzo non è esaurito |
| RF-05 | Carta a schermo con categoria, testo, livello e timer, nella grafica delle carte | Ogni categoria ha il suo aspetto riconoscibile; testo leggibile su telefono |
| RF-06 | Timer avviato da chi gioca; bip e vibrazione allo scadere; schermo tenuto acceso; per LOVE IT e CULTURE CLASH solo "Done" | Il timer rispetta la durata della categoria; se il browser non supporta vibrazione o blocco schermo, il gioco va avanti senza errori |
| RF-07 | "Pass" con 0 punti | Il turno si chiude con 0 e si passa al giocatore successivo |
| RF-08 | Joker: pulsante attivo solo prima dell'avvio del timer, se restano joker al giocatore e se nel turno non ne ha già usato uno; pesca casuale dai joker non ancora usciti nella partita (rimescolati se finiti) | Contatore dei joker corretto; mai due joker nello stesso turno; l'effetto della tabella Joker viene applicato; i joker non applicabili sono segnalati come persi |
| RF-09 | Punteggio inserito dal giudice con un controllo diverso per categoria: NAME IT 5 caselle; QUICK FIRE 3 caselle con bonus automatico; EXPLAIN IT indovinato/non indovinato; le altre 0-5 | Ogni categoria produce solo punteggi validi (0-5, EXPLAIN IT solo 0 o 5, QUICK FIRE mai 4) |
| RF-10 | Classifica visibile tra un turno e l'altro e "Undo" dell'ultimo punteggio | Undo ripristina punteggio, turno e joker del turno annullato |
| RF-11 | Fine partita con classifica e gestione del pareggio (vittoria condivisa o turno extra a testa fino allo spareggio) | Con pareggio l'app offre le due scelte; con il turno extra si gioca un turno a testa finché uno dei due non è in vantaggio |
| RF-12 | Partita in corso salvata sul dispositivo e ripresa alla riapertura | Chiudendo e riaprendo l'app a metà partita si riprende dallo stesso punto |
| RF-13 | Schermata "How to play" con le regole della carta regole | Raggiungibile dal menù e durante la partita |
| RF-14 | PWA installabile su Android e iOS, funzionante offline dopo la prima apertura | In modalità aereo, dopo un'apertura online, si gioca una partita completa |

## Linea grafica

La grafica è quella delle carte disegnate da Emma, non lo stile MZ. Elementi
osservati sui PDF:

- fondi pieni pastello (rosa per la carta regole, lilla per il retro), joker
  su nero con un colore d'accento diverso per ciascuno (rosa, giallo, lilla,
  arancio, corallo...);
- titoli in un serif display ad alto contrasto, leggermente ruotati; testo in
  un sans geometrico;
- la nastro diagonale "JOKER" nell'angolo e le onde colorate con linea
  tratteggiata in fondo alla carta;
- pillola "USE ONCE" sui joker.

Colori esatti, font e colori per livello e categoria si ricavano dai PDF
sorgente (font incorporati, campionatura dei colori). Le illustrazioni e i
motivi restano disegnati come nelle carte, senza foto né stili generici.

**Scelta dell'agente:** i motivi (onde, nastro JOKER, pillole) si estraggono
dai PDF come SVG quando sono vettoriali e si ridisegnano in SVG fedele quando
non lo sono, così restano nitidi a ogni dimensione del telefono e coerenti
con le carte. Niente immagini raster delle carte intere.

## Perimetro ed esclusioni

**Dentro (v1):** tutto quanto sopra.

**Fuori:**
- più dispositivi collegati, account, server o sincronizzazione;
- storico delle partite e statistiche;
- editor o mazzi personalizzati, traduzione delle carte o dell'interfaccia;
- analytics, pubblicità, tracciamento;
- nomi o dati personali nel codice, nei dati o nei commit (i nomi stampati
  sul segnapunti fisico non entrano nel repository).

Possibili evoluzioni, solo se Matteo le chiede: mazzi aggiuntivi, interfaccia
in altre lingue, storico.

## Vincoli, dati e dipendenze

- PWA statica in JavaScript puro, zero dipendenze, zero build, come
  `Scorekeeper Flip7` e `Allenamento Casa`. Logica pura in `js/core/`
  (mazzi, turni, joker, punteggi) testata con `node --test`; interfaccia in
  `js/ui/`; numeri delle regole (timer, punti, joker predefiniti) in un unico
  file di regole.
- Repository Git indipendente e pubblico, cartella `Found in Translation/app/`,
  esclusa dal repo del brain in `.gitignore`. Deploy su GitHub Pages.
- Dati solo nel `localStorage` del dispositivo, con degrado senza errori se
  non disponibile.
- Testi dell'interfaccia in inglese; nei documenti in italiano mai il
  trattino lungo.
- A ogni rilascio si alza `VERSION` nel service worker.

## Prerequisiti e accessi

| Prerequisito | Stato |
|---|---|
| PDF sorgente (fronti 130 sfide, retro per livello, 10 joker, retro joker, carta regole) in locale per estrarre testi, colori e font | Il testo è selezionabile: l'08/12/2026 sono stati estratti dal visore di Drive i testi di 130 sfide (27 EASY, 55 MEDIUM, 48 HARD), dei 10 joker e della carta regole. **Disponibile** dall'08/12/2026 in `../fonti/` (i 5 PDF, senza il segnapunti con i nomi; fuori da git). Tutto vettoriale, nessuna immagine raster; font incorporati Abril Fatface (titoli) e un sans indicato come "Poppin" (testo), da confermare in estrazione. La cartella Drive sta su un altro account e il connettore Drive non la vede: per aggiornamenti si passa dal browser |
| Font delle carte con licenza che ne permetta l'uso sul web (es. Google Fonts, OFL) | Abril Fatface è su Google Fonts (OFL), da includere nel repository per l'uso offline; il sans va identificato con certezza; se non libero, scegliere il sostituto più vicino e annotarlo in `DECISIONS.md` |
| Account GitHub e repository pubblico nuovo | Disponibile (account di Matteo); repository da creare |
| Nessuna chiave, servizio o variabile d'ambiente | Non serve |

## Criteri di riuscita e prove

- Test unitari del nucleo: pesca senza ripetizioni, alternanza dei turni, contatori e regole dei joker (ogni riga della tabella),
  punteggi validi per categoria, Undo, pareggio, salvataggio e ripresa.
- Smoke test nel browser: una partita completa da 2 giocatori con almeno un
  joker per tipo, su larghezza da telefono.
- Prova reale: Matteo ed Emma giocano una partita sul telefono e confermano
  che la dinamica corrisponde al gioco con le carte.

## Decisioni aperte e riferimenti

- **Confermato l'08/12/2026:** solo 2 giocatori; Emma è d'accordo che
  testi e grafica delle carte stiano nel repository pubblico.
- Evoluzione possibile, solo su richiesta: da 3 giocatori in su (scelta del
  partner per SWITCH! e TOGETHER IS BETTER, punteggio dato dal gruppo,
  spareggio tra i soli giocatori in parità).
- Riferimenti: `../PROGETTO.md` (stampa del mazzo), carta regole e PDF su
  Drive, `../../guida-sviluppo-app.md`, `_shared/metodi/prd-prodotti.md`.
- Registro delle decisioni di sviluppo: `DECISIONS.md` (da creare con il
  repository).
