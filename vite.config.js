import { defineConfig } from 'vite';
import { readFileSync } from 'node:fs';
import { resolve, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('.', import.meta.url));
const PARTIALS = resolve(ROOT, 'src/partials');
const slash = (p) => p.replace(/\\/g, '/');

// Le pagine del sito: ognuna è una cartella con il suo index.html (indirizzi puliti: /menu/, /chi-siamo/…).
const PAGES = ['menu', 'chi-siamo', 'contatti'];

/**
 * Parti comuni (intestazione, piè di pagina, prenotazione) scritte una volta sola in src/partials
 * e inserite in ogni pagina con <!-- @include nome -->.
 * Variabili disponibili nelle parti:
 *   {{root}} → percorso verso la home ('./' oppure '../')
 *   {{home}} → '' in home (link #ancora diretti), altrimenti come {{root}}
 *   {{top}}  → link del logo: '#top' in home, altrimenti la home
 *   {{book}} → dove porta "Prenota": il modulo nella pagina se c'è, altrimenti la pagina Contatti
 * Il link della pagina corrente (data-nav="…") riceve aria-current="page".
 */
function partials() {
  return {
    name: 'shahi-partials',
    transformIndexHtml: {
      order: 'pre',
      handler(html, ctx) {
        const parts = slash(relative(ROOT, ctx.filename)).split('/');
        const depth = parts.length - 1;
        const page = depth ? parts[0] : 'home';
        const root = depth ? '../'.repeat(depth) : './';
        const vars = {
          root,
          home: depth ? root : '',
          top: depth ? root : '#top',
          book: page === 'home' || page === 'contatti' ? '#prenota' : `${root}contatti/`,
        };
        let out = html;
        // due passaggi: una parte può includerne un'altra
        for (let k = 0; k < 2; k++)
          out = out.replace(/<!--\s*@include\s+([\w-]+)\s*-->/g, (_, n) => readFileSync(resolve(PARTIALS, `${n}.html`), 'utf8'));
        out = out.replace(/\{\{(\w+)\}\}/g, (m, k) => (k in vars ? vars[k] : m));
        return out.replaceAll(`data-nav="${page}"`, `data-nav="${page}" aria-current="page"`);
      },
    },
    handleHotUpdate({ file, server }) {
      if (slash(file).startsWith(slash(PARTIALS))) {
        server.ws.send({ type: 'full-reload' });
        return [];
      }
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [partials()],
  build: {
    chunkSizeWarningLimit: 800,
    rollupOptions: {
      input: {
        main: resolve(ROOT, 'index.html'),
        ...Object.fromEntries(PAGES.map((p) => [p, resolve(ROOT, p, 'index.html')])),
      },
    },
  },
});
