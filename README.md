# Ristorante Shahi: sito 3D

Sito statico con Vite e Three.js.

## Avvio

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # crea la cartella dist/ da pubblicare (Netlify, Vercel, GitHub Pages…)
```

## Dove modificare

| Cosa | File |
|---|---|
| Piatti, prezzi, allergeni, piccantezza | `src/data/menu.js` |
| Indirizzo, telefono, WhatsApp, orari, social | `src/data/info.js` |
| Testi delle pagine | `index.html` (home), `menu/`, `chi-siamo/`, `contatti/` |
| Intestazione, piè di pagina, prenotazione | `src/partials/` |
| Colori e font | `src/style.css` (variabili in `:root`) |
| Piatti del thali 3D / specialità | `src/main.js` (`THALI`, `SPECIALS`) |
| Scene 3D | `src/three/hero.js`, `thali.js`, `handi.js` |

⚠️ Allergeni e piccantezza sono dedotti dagli ingredienti: vanno verificati con la cucina.

Documentazione completa: [`docs/documentazione.md`](docs/documentazione.md) · Ordini d'asporto online: [`docs/ordini-asporto.md`](docs/ordini-asporto.md)
