# Ordini d'asporto online con pagamento e stampa delle comande

Valutazione per il sito del Ristorante Shahi.

> Documento di lavoro: nessuna modifica è stata ancora fatta al sito.
> Costi e tariffe sono indicativi e vanno verificati prima di decidere.

## Situazione di partenza

Oggi il sito è una "vetrina" statica, pubblicata gratis su GitHub Pages: non ha un server.

Il menu è già nel sito, con piatti, prezzi e taglie. Le prenotazioni arrivano via WhatsApp.

Per accettare pagamenti online e stampare gli ordini serve un piccolo "cervello" lato server, da aggiungere al sito com'è oggi.

## Le due strade possibili

### A. Piattaforma già pronta

Marketplace di consegna, oppure sistemi di ordini online per ristoranti.

| Pro | Contro |
|---|---|
| Attiva in pochi giorni | Commissioni su ogni ordine (sui marketplace di solito 15–30%) |
| Pagamenti e gestione ordini inclusi | Grafica e flusso non personalizzabili |
| Spesso include la stampa delle comande | Dati dei clienti sulla piattaforma |

Adatta se si vuole zero manutenzione o se gli ordini saranno occasionali.

### B. Sistema proprio integrato nel sito (consigliata)

| Pro | Contro |
|---|---|
| Integrato con la grafica del sito e con il menu già presente | Va sviluppato, provato e mantenuto |
| Nessuna commissione oltre al costo del pagamento | Richiede un piccolo server (costo basso o nullo) |
| Clienti e dati di proprietà del ristorante | |

## Come funzionerebbe la strada B

1. **Carrello sul sito.** Ogni piatto del menu ha il bottone "Aggiungi", con taglie (per esempio Shahi Grill piccola, media o grande), quantità e note.
   - Il cliente sceglie l'orario di ritiro solo tra quelli possibili: tutte le sere 18–23 e la domenica anche il pranzo 12–15. Il martedì è chiuso.
   - Inserisce nome e telefono.
2. **Pagamento con Stripe Checkout.** Il cliente paga su una pagina sicura di Stripe con carta, Apple Pay o Google Pay.
   - I dati della carta non passano mai dal sito.
   - Costo indicativo: circa 1,5% + 0,25 € per carta europea.
   - Si possono aggiungere PayPal o Satispay.
3. **Server leggero.** Una funzione "serverless", per esempio Cloudflare Workers, che ha un piano gratuito ampio. Il sito resta su GitHub Pages. Il server:
   - ricalcola i prezzi dal menu, mai dal browser, così nessuno può manometterli;
   - conferma l'ordine solo quando Stripe comunica che il pagamento è riuscito;
   - salva gli ordini in un piccolo database, così resta lo storico.
4. **Stampa automatica delle comande.** Una stampante termica "cloud" da 80 mm, per esempio Star Micronics con CloudPRNT oppure Epson TM-m30 con Server Direct Print.
   - Si collega al Wi-Fi del locale e controlla da sola se ci sono ordini nuovi: non servono PC o tablet accesi.
   - La comanda riporta numero d'ordine, orario di ritiro, piatti, note e allergie, e la scritta "PAGATO".
   - Costo indicativo: 250–400 € una tantum.
   - In alternativa, un tablet nel locale con una pagina "Ordini" che suona e stampa sulla stampante già presente.
5. **Gestione e sicurezza.**
   - Una pagina riservata al ristorante permette di sospendere gli ordini (per esempio in una serata piena), segnare i piatti esauriti e vedere lo storico.
   - Una notifica di riserva via email o Telegram avvisa se la stampante è offline o senza carta.

## Punti da chiarire prima di partire

- **Aspetti fiscali.** La comanda stampata non è uno scontrino fiscale. Anche per gli ordini pagati online va emesso il documento commerciale con il registratore telematico. È da verificare con il commercialista, compresa la possibilità di collegare la cassa.
- **Account Stripe.** Lo apre il titolare, con Partita IVA, IBAN e documenti. Sviluppo e prove si fanno in modalità test.
- **Pagine legali.** Servono condizioni di vendita, informativa privacy (GDPR) e allergeni. Gli allergeni oggi presenti nel menu sono stimati e vanno confermati prima della vendita online.
- **Sicurezza del codice.** Le chiavi di pagamento non vanno mai nel codice: si salvano nelle impostazioni riservate del server. Il repository oggi è pubblico, quindi va valutato se renderlo privato.
- **Regole operative.**
  - Limite di ordini per fascia oraria, per non intasare la cucina.
  - Stop automatico degli ordini fuori orario.
  - Cosa fare se un ordine pagato va rifiutato: rimborso automatico, oppure addebito solo quando il ristorante accetta l'ordine.

## Piano proposto per fasi

Tutto il lavoro avviene su un branch separato (per esempio `ordini-asporto`). Il sito online non cambia finché non si dà l'ok.

| Fase | Contenuto | Scopo |
|---|---|---|
| 1 | Carrello e comanda **senza pagamento online** (si paga al ritiro): l'ordine arriva in stampa e come notifica | Provare il flusso con la cucina senza rischi |
| 2 | **Pagamento online** con Stripe, prima in modalità test e poi reale | Incassare in anticipo |
| 3 | **Pagina di gestione** (esauriti, pausa ordini, storico) e rifiniture | Autonomia del ristorante |

## Costi indicativi

| Voce | Costo |
|---|---|
| Stampante termica cloud 80 mm | 250–400 € una tantum |
| Pagamenti con carta (Stripe) | circa 1,5% + 0,25 € per ordine |
| Server e database | probabilmente 0 € nei piani gratuiti, con volumi da ristorante |
| Piattaforma pronta (strada A, in alternativa) | commissione percentuale su ogni ordine |

## Domande aperte per il ristorante

1. Quanti ordini d'asporto si prevedono in una serata tipo?
2. Sistema proprio senza commissioni (strada B) o piattaforma pronta (strada A)?
3. In cucina c'è già una stampante? Che cassa o registratore telematico si usa (marca e modello)?
4. Quali metodi di pagamento: solo carte, Apple Pay e Google Pay, oppure anche PayPal o Satispay?
5. Va mantenuto anche il pagamento al ritiro, accanto a quello online?
