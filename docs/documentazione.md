# Ristorante Shahi: documentazione del sito

Documentazione completa del sito web 3D del Ristorante Shahi, cucina indiana e pakistana a Soliera (MO).
Spiega cosa fa il sito, come è organizzato, come si modifica, come si pubblica e cosa resta da completare.

- **Sito online:** https://pitspot2026.github.io/Ristorante_shahi/
- **Repository:** https://github.com/pitspot2026/Ristorante_shahi (ramo `main`)
- **Tecnologie:** Vite 8 e Three.js 0.188, JavaScript senza framework

---

## Indice

1. [Cosa contiene il sito](#1-cosa-contiene-il-sito)
2. [Avvio in locale](#2-avvio-in-locale)
3. [Pubblicazione online](#3-pubblicazione-online)
4. [Struttura dei file](#4-struttura-dei-file)
5. [Modifiche più comuni](#5-modifiche-più-comuni)
6. [Le scene 3D](#6-le-scene-3d)
7. [Prestazioni e caricamento](#7-prestazioni-e-caricamento)
8. [Dati reali e dati da verificare](#8-dati-reali-e-dati-da-verificare)
9. [Storico delle modifiche](#9-storico-delle-modifiche)
10. [Sviluppi futuri](#10-sviluppi-futuri)

---

## 1. Cosa contiene il sito

Quattro pagine, con indirizzi puliti:

| Pagina | Indirizzo | Contenuto |
|---|---|---|
| **Home** | `/` | Apertura con il forno 3D, striscia informativa, thali 3D, specialità, anteprima del menu, prenotazione |
| **Menu** | `/menu/` | Il menu completo con ricerca e filtri |
| **Chi siamo** | `/chi-siamo/` | La storia, la pentola di rame 3D, i numeri chiave e un invito a menu e prenotazione |
| **Contatti** | `/contatti/` | Modulo di prenotazione, indirizzo, contatti e orari |

Intestazione e piè di pagina sono uguali su tutte le pagine. Le voci dell'intestazione sono **Home · Specialità · Menu · Chi siamo · Contatti** più il pulsante "Prenota"; la voce della pagina in cui ci si trova è evidenziata. "Home" riporta alla home dalle altre pagine e, in home, torna in cima senza ricaricare. Il pulsante "Prenota" porta al modulo nella stessa pagina (home e contatti) oppure alla pagina Contatti.

Le sezioni, pagina per pagina:

| Sezione | Contenuto |
|---|---|
| **Apertura (hero)** | Forno da pizza 3D con cupola a mosaico, fuoco, pizza e naan in cottura, grill su piastra, spezie che volano, lota in rame e vassoio di naan. Scorrendo, la telecamera arriva davanti alla bocca del forno. |
| **Striscia informativa** | Quattro punti in breve, tra cui "Asporto: chiama e passa a ritirare". |
| **Il nostro thali** | Vassoio 3D con 8 piatti (chicken tikka masala, palak paneer, chana daal, chana masala, raita, gulab jamun, chicken biriyani, naan). Si fa ruotare trascinando. Toccando una ciotola si apre la scheda del piatto, con il link "vedi nel menu" che apre la pagina del menu sul piatto, evidenziato. |
| **Le specialità della casa** | Quattro schede con arco moghul: Shahi Grill, Chicken Biriyani, Pizza Shahi, Shahi Starter Mix. Ognuna ha il link "Vedi nel menu". |
| **Anteprima del menu** (home) | Numero di piatti e categorie, una scheda per categoria che apre il menu già posizionato lì, e il pulsante "Sfoglia il menu completo". |
| **Il menu** (pagina Menu) | 75 piatti in 10 categorie, con ricerca per nome o ingrediente, filtri "Vegetariano" e "Poco piccante", esclusione degli allergeni e indicazione della piccantezza. |
| **Chi siamo** (pagina Chi siamo) | Testo sul ristorante e pentola di rame 3D con biryani dentro un arco moghul, più numeri chiave (piatti, categorie, forno). |
| **Prenota un tavolo** (home e pagina Contatti) | Modulo che prepara un messaggio WhatsApp precompilato. Gli orari disponibili seguono i giorni di apertura, e il martedì il modulo avvisa che il ristorante è chiuso. Accanto ci sono indirizzo con link a Google Maps, contatti e orari settimanali con il giorno corrente evidenziato. |
| **Footer** | Link a Facebook (e Instagram, quando sarà disponibile), con anno e luogo. |

**Su telefono** il sito usa scene 3D più leggere: meno particelle e chicchi, niente bagliore (bloom), risoluzione più bassa.
**Se il browser non supporta il 3D**, le scene vengono sostituite da sfondi decorativi e il resto del sito funziona normalmente.
**Con l'impostazione "riduci movimento"** del sistema operativo, le animazioni si fermano.

---

## 2. Avvio in locale

Requisiti: **Node.js** (versione 20 o successiva) e **npm**.

```bash
cd shahi
npm install        # solo la prima volta, scarica three.js e vite
npm run dev        # versione di sviluppo: http://localhost:5173 (si aggiorna da sola a ogni modifica)
npm run build      # crea la versione finale nella cartella dist/
npm run preview    # mostra la versione finale: http://localhost:4173
```

Per vedere il sito dal telefono, sulla stessa rete Wi-Fi del computer, aggiungi `--host`, per esempio `npm run dev -- --host`, e apri l'indirizzo "Network" che compare nel terminale.

---

## 3. Pubblicazione online

Il sito è pubblicato con **GitHub Pages** e si aggiorna da solo.

1. Ogni `git push` sul ramo `main` avvia il workflow `.github/workflows/deploy.yml`.
2. GitHub installa le dipendenze, esegue `npm run build` e pubblica la cartella `dist/`.
3. Dopo circa 1–2 minuti il sito online è aggiornato.

```bash
git add .
git commit -m "descrizione della modifica"
git push
```

L'andamento si controlla nella scheda **Actions** del repository. Se il telefono mostra ancora la versione vecchia, basta ricaricare la pagina.

**Note**
- In GitHub, alla voce *Settings → Pages*, la fonte (*Source*) deve restare **GitHub Actions**.
- Il workflow usa versioni delle azioni basate su Node.js 24 (checkout v7, setup-node v7, configure-pages v6, upload-pages-artifact v5, deploy-pages v5).
- `vite.config.js` usa `base: './'`: i percorsi sono relativi, quindi il sito funziona anche dentro la sottocartella `/Ristorante_shahi/` e su qualsiasi altro hosting.
- **Il repository è pubblico.** Con l'account GitHub gratuito, Pages funziona solo con repository pubblici. Per renderlo privato si può passare a GitHub Pro (circa 4 $ al mese) oppure spostare la pubblicazione su Netlify o Cloudflare Pages, gratuiti anche con repository privati. Nel codice non ci sono password né dati riservati.

---

## 4. Struttura dei file

```
shahi/
├── index.html                 # home
├── menu/index.html            # pagina Menu       (/menu/)
├── chi-siamo/index.html       # pagina Chi siamo  (/chi-siamo/)
├── contatti/index.html        # pagina Contatti   (/contatti/)
├── vite.config.js             # configurazione di Vite: le quattro pagine e l'inserimento delle parti comuni
├── package.json               # dipendenze e comandi
├── public/favicon.svg         # icona del sito
├── .github/workflows/deploy.yml   # pubblicazione automatica su GitHub Pages
├── docs/
│   ├── documentazione.md      # questo documento
│   └── ordini-asporto.md      # valutazione ordini online, pagamento e stampa
└── src/
    ├── main.js                # unico script per tutte le pagine: avvia solo ciò che la pagina contiene
    ├── partials/              # parti comuni inserite in ogni pagina
    │   ├── head.html          # meta, icona, caratteri
    │   ├── header.html        # intestazione e navigazione
    │   ├── footer.html        # piè di pagina e script
    │   └── prenota.html       # modulo di prenotazione e contatti (home e Contatti)
    ├── style.css              # tutto lo stile (colori e font nelle variabili :root)
    ├── env.js                 # rileva telefono/PC poco potente, "riduci movimento", supporto 3D
    ├── arch.js                # genera gli archi moghul in SVG
    ├── data/
    │   ├── menu.js            # piatti, prezzi, taglie, allergeni, piccantezza
    │   └── info.js            # indirizzo, contatti, orari, social, fasce prenotabili
    └── three/                 # scene 3D (caricate solo quando servono)
        ├── hero.js            # forno da pizza dell'apertura
        ├── thali.js           # vassoio thali interattivo
        ├── handi.js           # pentola di rame della sezione "Chi siamo"
        ├── props.js           # spezie, vapore, chicchi di riso, foglie
        ├── shapes.js          # forme: naan, pezzi irregolari, seekh kebab, torniti
        ├── textures.js        # texture generate dal codice (mosaico, mattoni, pizza, rame, ottone, legno, cibo…)
        ├── post.js            # bagliore (bloom) del forno, solo su computer
        └── utils.js           # renderer, illuminazione d'ambiente, ciclo di disegno
```

Non ci sono immagini da scaricare: **tutte le texture sono disegnate dal codice** al momento, con canvas, e le forme sono costruite in 3D. Per questo il sito pesa poco, circa 200 KB compressi in tutto, quasi tutti di three.js.

---

## 5. Modifiche più comuni

### Dati del ristorante: `src/data/info.js`

| Campo | Uso |
|---|---|
| `name`, `mapsName`, `address` | Nome, nome della scheda Google e indirizzo (usati anche per il link a Google Maps) |
| `phone` | Telefono (link "chiama") |
| `whatsapp` | Numero WhatsApp, solo cifre con prefisso, es. `393756023106` |
| `email` | Email (link "scrivi") |
| `instagram`, `facebook` | Link ai social. **Se vuoti, il link sparisce dal sito** |
| `vat` | Partita IVA nel footer, es. `'P.IVA 01234567890'`. **Se vuota, è nascosta** |
| `closedDays` | Giorni di chiusura (0 = domenica … 6 = sabato). Oggi `[2]`, martedì |
| `hours` | Orari mostrati nella sezione contatti |
| `hoursNote` | Nota sotto gli orari (festività) |
| `bookingSlots` | Orari prenotabili per giorno, ogni 30 minuti. Oggi: cena 18:00–22:30 tutti i giorni aperti, pranzo 12:00–14:30 solo la domenica |

### Menu: `src/data/menu.js`

Ogni piatto si scrive così:

```js
i('Nome piatto', 'Descrizione', prezzo, { veg: true, spicy: 1, a: ['glutine', 'latte'] })
```

- `veg`: vegetariano (true o false).
- `spicy`: piccantezza da 0 a 3.
- `a`: allergeni, scelti dall'elenco `ALLERGENS` in cima al file (i 14 allergeni di legge).
- `sizes`: taglie con prezzo, es. `sizes: [['Piccola', 16], ['Media', 32], ['Grande', 48]]`. Il prezzo del piatto viene mostrato come "da 16,00 €".
- L'identificativo del piatto (usato da specialità e thali) si ricava dal nome, per esempio "Chicken Biriyani" diventa `chicken-biriyani`.

Per aggiungere una categoria basta aggiungere un blocco `{ id, name, items: [...] }` in `CATEGORIES`. Filtri, ricerca e conteggi si aggiornano da soli.

### Specialità e piatti del thali: `src/main.js`

- `SPECIALS`: le 4 schede, con identificativo del piatto, sopratitolo e nota.
- `THALI`: gli 8 piatti del vassoio 3D. Il campo `kind` indica quale modello 3D usare. Modificarlo richiede di intervenire anche su `src/three/thali.js`.

### Testi delle pagine

| Cosa | File |
|---|---|
| Apertura, striscia, thali, specialità, anteprima del menu | `index.html` |
| Titolo e introduzione del menu | `menu/index.html` |
| Testo di "Chi siamo" | `chi-siamo/index.html` |
| Modulo di prenotazione e riquadro contatti | `src/partials/prenota.html` (vale per home e Contatti) |
| Voci di navigazione | `src/partials/header.html` |
| Piè di pagina | `src/partials/footer.html` |

Ogni pagina ha il proprio `<title>` e la propria descrizione per i motori di ricerca, in cima al suo file.

### Come funzionano le parti comuni

Nelle pagine, una riga `<!-- @include header -->` viene sostituita dal contenuto di `src/partials/header.html`, sia con `npm run dev` sia nella build. Lo fa un piccolo plugin dentro `vite.config.js`, che nelle parti sostituisce anche:

| Segnaposto | Valore |
|---|---|
| `{{root}}` | percorso verso la home: `./` in home, `../` nelle altre pagine |
| `{{home}}` | vuoto in home (link diretti come `#thali`), altrimenti `../` |
| `{{top}}` | destinazione del logo: `#top` in home, altrimenti la home |
| `{{book}}` | destinazione di "Prenota": `#prenota` in home e Contatti, altrimenti la pagina Contatti |

Il link con `data-nav="menu"` (o `chi-siamo`, `contatti`) riceve `aria-current="page"` nella pagina corrispondente.

**Aggiungere una pagina:** creare la cartella con il suo `index.html` (copiando una pagina esistente), aggiungerne il nome all'elenco `PAGES` in `vite.config.js` e, se serve, una voce in `header.html`.

### Link a un piatto o a una categoria

`menu/#dish-<id>` apre il menu sul piatto (con evidenziazione); `menu/#cat-<id>` sulla categoria. Gli identificativi sono quelli di `src/data/menu.js`. Il posizionamento tiene conto della barra dei filtri fissa.

### Colori e font: `src/style.css`

Le variabili in `:root` sono `--gold`, `--saffron`, `--bg`, `--cream`, ecc. I font arrivano da Google Fonts:
- **UnifrakturMaguntia**: logo "Shahi";
- **Cinzel**: titoli;
- **Jost**: testo.

**Spazi tra le sezioni**, se si vogliono allargare o stringere:

| Regola in `style.css` | Cosa controlla | Valore attuale |
|---|---|---|
| `.section` → `padding` | spazio sopra e sotto ogni sezione | `clamp(44px, 5.5vw, 72px)` |
| `.section-head` → `margin` | spazio sotto i titoli delle sezioni | `clamp(28px, 4vw, 40px)` |
| `.page-hero` → `padding` | intestazione con l'arco delle pagine interne | `clamp(28px, 5vw, 56px)` sopra, `clamp(28px, 4vw, 48px)` sotto |
| `.page-hero + .section` | prima sezione dopo l'intestazione | `clamp(32px, 4vw, 48px)` |

`clamp(minimo, valore, massimo)` adatta lo spazio alla larghezza dello schermo: su telefono si usa il minimo, su schermi larghi il massimo.

### Archi moghul: `src/arch.js`

La funzione `mughalArch(larghezza, altezza, opzioni)` genera l'arco a sesto acuto polilobato con cornice (pishtaq), rosette e colonnine. Opzioni principali:
- `lobes`: numero di lobi;
- `spring`: altezza d'imposta dell'arco;
- `apex`: altezza della punta;
- `pad`: margine laterale.

---

## 6. Le scene 3D

Tutte e tre le scene si disegnano **solo quando sono visibili** sullo schermo e si fermano quando escono dalla vista, per risparmiare batteria.

### Forno da pizza dell'apertura: `hero.js`

- **Forno:** cupola a mosaico, bocca ad arco in mattoni, canna fumaria in rame, base in mattoni con piano di lavoro.
- **Dentro il forno:** volta in mattoni illuminata dal fuoco, ceppi, brace, fiamme animate con shader, una pizza e un naan in cottura. Fumo e scintille escono dalla canna fumaria.
- **Sul piano:** Pizza Shahi sulla pala di legno e piastra con seekh kebab e chicken tikka.
- **Intorno:** tavolino con vassoio in ottone inciso e tre naan, lota in rame martellato.
- **Spezie che volano:** peperoncini, anice stellato, cardamomo, cannella, chiodi di garofano, pepe, alloro, coriandolo, curcuma.
- **Alleggerita:** i pezzi uguali (condimenti della pizza, spiedini, tikka, cipolle) sono disegnati in gruppo con `instanced()`; pizza e naan usano materiali più semplici; le ombre si calcolano una volta sola, perché la scena non si sposta.
- **Bagliore (bloom):** solo su computer, con un filtro che elimina i pixel non validi ed evita macchie bianche.
- **Telecamera:** scorrendo passa dalla vista laterale alla bocca del forno.

### Thali interattivo: `thali.js`

- **Vassoio:** in acciaio spazzolato su tavolo di legno.
- **Sughi:** texture dedicate per ogni piatto, con superficie lucida.
- **Palak paneer:** cubetti di paneer irregolari, spirale di panna, zenzero e peperoncino verde.
- **Gulab jamun:** palline caramellate in sciroppo trasparente con zafferano.
- **Chicken biriyani:** mucchio irregolare con base dipinta a riso, fino a 2600 chicchi (1600 su telefono) a chiazze di zafferano, pollo, spezie intere, cipolla fritta ed erbe.
- **Naan:** con bolle, bruciature a macchie, bordo arrotolato, semi di nigella, aglio e coriandolo.
- **Interazione:** si trascina per ruotare il vassoio, si tocca una ciotola per selezionarla.

### Pentola di rame: `handi.js`

- **Rame:** martellato a mano, con anelli di tornitura, patina, zone lucidate e fuliggine sul fondo.
- **Forma:** bordo arrotolato e interno stagnato (kalai) color argento.
- **Ottone:** fascia incisa a tralcio con 16 rivetti, maniglie ad anello su occhielli rivettati.
- **Biryani:** in superficie, con pollo, cipolla fritta, menta, coriandolo e spezie intere.

---

## 7. Prestazioni e caricamento

Il collo di bottiglia non è il download ma la **preparazione delle scene 3D**, in particolare la compilazione degli *shader*, cioè i programmi che la scheda grafica usa per disegnare ogni materiale (circa 80 in tutto il sito). Per evitare che la pagina si blocchi:

1. **Compilazione in background:** dove il browser supporta l'estensione `KHR_parallel_shader_compile` (Chrome, Edge, Safari moderni), gli shader si compilano in parallelo con `renderer.compileAsync`, senza bloccare la pagina. Segue un disegno "fuori vista" che prepara anche ombre, trasparenze e bloom. Tutto questo è in `createLoop` dentro `src/three/utils.js`.
2. **Texture caricate in anticipo** sulla scheda grafica, prima che la scena diventi visibile.
3. **Una scena alla volta:** prima il forno. Poi, nei momenti di pausa del browser (`requestIdleCallback`) o quando ci si avvicina, il thali e infine la pentola (`init3D` in `src/main.js`). Ogni scena compare con una dissolvenza solo quando è pronta.
4. **Controllo del supporto 3D istantaneo** (`src/env.js`): niente contesto grafico di prova all'avvio.
5. **Telefoni e PC poco potenti** (schermo fino a 768 px oppure 4 core o meno): meno oggetti, niente ombre, niente bloom, niente antialiasing, risoluzione ridotta.
6. **Shader del bloom preparati nel modo giusto:** su computer il forno passa per il bloom, che disegna su un'immagine intermedia con impostazioni diverse dallo schermo. `createLoop` riceve `compileTarget` e prepara gli shader proprio per quell'immagine, altrimenti andrebbero ricompilati al primo fotogramma.
7. **Il 3D parte per primo:** in `src/main.js` `init3D()` è chiamato prima di tutto il resto, così il download del forno procede mentre si costruisce la pagina.
8. **Forno con meno disegni:** da circa 650 a circa 200 disegni per fotogramma su computer, grazie ai pezzi raggruppati e alle ombre statiche (vedi [sezione 6](#6-le-scene-3d)).
9. **Risoluzione adattiva** (`createLoop` in `utils.js`): se i fotogrammi restano lenti (mediana di 40 fotogrammi sopra 25 ms per due volte di seguito), la risoluzione scende del 15% alla volta, fino a un minimo. Così il forno resta fluido anche su computer meno potenti.
10. **Pagine separate:** Menu e Contatti non hanno 3D e scaricano circa 21 KB invece di 200 KB; Chi siamo carica solo la pentola.

**Misure** (simulazione di un telefono con scheda grafica reale, prima e dopo l'ottimizzazione):

| | Prima | Dopo |
|---|---|---|
| Tempo totale di pagina bloccata | 7,9 s | 1,4 s |
| Blocchi mentre si scorre | 3,8 s | 0 s |
| Thali pronto dopo | 27 s | 3,3 s |

Su computer i blocchi durante lo scorrimento sono scesi da 5,5 s a 0,09 s.

**Misure del 29/12/2026**, con la divisione in pagine e il forno alleggerito (cache vuota, mediana di 3 prove; telefono simulato con rete 4G e processore 4 volte più lento):

| Pagina | Contenuto visibile (PC) | Contenuto visibile (telefono) | Dati scaricati | Scena 3D pronta (telefono) |
|---|---|---|---|---|
| Home | 0,3–0,4 s | 1,1 s | 200 KB | forno 4,6 s (prima 5,8 s) |
| Menu | 0,3 s | 0,65 s | 21 KB | nessuna |
| Chi siamo | 0,5 s | 0,8 s | 184 KB | pentola 2,9 s |
| Contatti | 0,3 s | 0,8 s | 21 KB | nessuna |

Il forno alleggerito è passato da 21–25 a 37–46 fotogrammi al secondo su computer.

---

## 8. Dati reali e dati da verificare

### Dati reali (forniti dal ristorante)
- Menu completo con prezzi, dal PDF aggiornato (75 piatti), senza coperto. Bibite: bottiglia da 1 litro 4,00 €, lattina 2,50 €.
- Indirizzo: Via Carpi Ravarino 124/126, 41019 Soliera (MO).
- Telefono +39 375 602 3106, email ristorante.shahi@gmail.com, pagina Facebook.
- Orari:
  - lunedì e da mercoledì a sabato 18:00–23:00;
  - domenica 12:00–15:00 e 18:00–23:00;
  - martedì chiuso;
  - festività con orario variabile.
- Servizio d'asporto attivo.

### Da confermare o completare
| Dato | Stato |
|---|---|
| WhatsApp sul numero +39 375 602 3106 | Si presume attivo: **da confermare**, perché le prenotazioni arrivano lì |
| Instagram | Non fornito: link nascosto |
| Partita IVA | Non fornita: nascosta nel footer |
| Allergeni e piccantezza dei piatti | **Stimati dagli ingredienti**: vanno verificati con la cucina |
| Descrizioni di Chicken Tandoori e Shahi Paneer | Provvisorie |
| Testi inventati | "Ricette di famiglia dal Punjab", testo di "Chi siamo", "Pietra rovente e calore intenso" |

---

## 9. Storico delle modifiche

| Data | Modifica |
|---|---|
| 23/12/2026 | Prima versione del sito pubblicata: menu dal PDF, dati reali del ristorante, scene 3D, prenotazione via WhatsApp |
| 23/12/2026 | Workflow aggiornato a Node.js 24 (tolto l'avviso di GitHub) |
| 23/12/2026 | Biryani del thali: base chiara dipinta a riso e più chicchi su telefono (prima si vedeva troppo marrone) |
| 23/12/2026 | Pentola in rame martellato più realistica e archi in stile moghul (sezione "Chi siamo" e schede delle specialità) |
| 24/12/2026 | Caricamento più leggero: shader compilati in background, texture caricate in anticipo, scene preparate una alla volta |
| 27/12/2026 | Tandoor sostituito dal forno da pizza (scena 3D, testi e menu): pizze, grill e pane si cuociono lì |
| 27/12/2026 | Un errore in una sola scena 3D non spegne più il 3D di tutta la pagina; ombre aggiornate (PCFShadowMap) |
| 29/12/2026 | Forno più veloce: shader del bloom preparati in anticipo e 3D avviato per primo |
| 29/12/2026 | Sito diviso in pagine: home, Menu, Chi siamo, Contatti, con indirizzi puliti e prenotazione anche in fondo alla home |
| 29/12/2026 | Forno alleggerito: pezzi raggruppati, ombre statiche e risoluzione adattiva |
| 29/12/2026 | Intestazione: "Home" al posto di "Thali" (il thali resta in home, scorrendo) |
| 29/12/2026 | Spazi tra le sezioni ridotti su tutte le pagine (da circa 280 a 144 px su computer) |

Prima della pubblicazione, il sito è stato rifinito in più passaggi:
- tandoor, thali, lota martellata, spezie, vassoio e naan più realistici;
- biryani a mucchio irregolare;
- sciroppo dei gulab jamun trasparente e palline color caramello;
- palak paneer più realistico;
- menu aggiornato dal PDF;
- coperto rimosso e prezzi delle bibite corretti.

---

## 10. Sviluppi futuri

- **Ordini d'asporto online con pagamento e stampa automatica delle comande**: valutazione completa in [`ordini-asporto.md`](ordini-asporto.md). Strada consigliata: carrello sul sito, pagamento con Stripe Checkout, piccolo server serverless e stampante termica cloud. Da sviluppare per fasi su un branch separato.
- **Completare i dati mancanti**: conferma di WhatsApp, Instagram, Partita IVA, allergeni verificati, testi reali di "Chi siamo".
- **Dominio personalizzato** (es. `ristoranteshahi.it`), da collegare in *Settings → Pages → Custom domain*.
- **Visibilità del repository**: valutare se renderlo privato (vedi [sezione 3](#3-pubblicazione-online)).
