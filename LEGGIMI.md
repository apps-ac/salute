# Misura parametri

Versione 1.1.0

App per segnare peso, pressione, battiti e fibrillazione di due persone su iPad e iPhone, con sincronizzazione in diretta e uso senza internet.

## File

- `index.html`: pagina e stile
- `app.js`: tutto il funzionamento (numero di versione in alto)
- `sw.js`: uso senza internet (stesso numero di versione)
- `manifest.webmanifest`, `icona-*.png`, `barlow*.woff2`: nome, icona, caratteri
- `regole-firebase.json`: regole da pubblicare nel database

Nei file non ci sono misure, nomi o indirizzi di database: stanno solo sui dispositivi e nel database.

## Mettere online

1. Carica tutti i file nel repository, senza cartelle.
2. Settings, Pages, ramo `main`, cartella `/ (root)`.

## Sincronizzazione

Si può usare lo stesso database di Spese di casa: i dati restano separati (`spese` e `misure`).

1. Su console.firebase.google.com apri il progetto, poi Realtime Database.
2. In Regole sostituisci tutto con `regole-firebase.json` e pubblica. Vale per tutte e due le app.
3. Nell'app: Impostazioni, incolla l'indirizzo del database, Attiva.
4. Copia il link e aprilo (o incollalo in Impostazioni) sull'altro dispositivo.

Il codice si toglie da solo dall'indirizzo dopo l'apertura. Se l'app è già sulla schermata Home, incolla il link in Impostazioni.

Chi ha il link vede e modifica le misure: non va pubblicato.

I dati nel database sono cifrati (`Cif` in `app.js`): la chiave si ricava dal codice del link, che non arriva al database. Quelli in chiaro delle versioni fino alla 1.0.2 vengono presi, rimandati cifrati e poi tolti dal vecchio posto. Tutti i dispositivi devono avere la stessa versione.

## Regole di lavoro

- `regole-firebase.json` è lo stesso file in `spese` e `salute` e vale per tutte e due: tenerli uguali.
- La pagina carica solo i propri file e parla solo con Firebase (`Content-Security-Policy` in `index.html`).
- A ogni modifica alzare la versione in `app.js`, `sw.js` e qui.
- Non cambiare le chiavi `misure-di-casa-v1` e `misure-di-casa-collegamento`: contengono i dati (il nome vecchio dell'app era Misure di casa).
- Mai mettere misure, nomi, link o codici nel repository.
