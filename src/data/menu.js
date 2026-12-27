// Menu trascritto da /Menu/MENU SHAHI.pdf (versione aggiornata).
// ⚠️ Allergeni (a) e piccantezza (spicy 0–3) sono INDICATIVI, dedotti dagli
// ingredienti: vanno verificati con la cucina prima della pubblicazione.

export const ALLERGENS = {
  glutine: { code: 'Gl', label: 'Glutine' },
  crostacei: { code: 'Cr', label: 'Crostacei' },
  uova: { code: 'Uo', label: 'Uova' },
  pesce: { code: 'Pe', label: 'Pesce' },
  arachidi: { code: 'Ar', label: 'Arachidi' },
  soia: { code: 'So', label: 'Soia' },
  latte: { code: 'La', label: 'Latte' },
  'frutta-guscio': { code: 'Fg', label: 'Frutta a guscio' },
  sedano: { code: 'Sd', label: 'Sedano' },
  senape: { code: 'Sn', label: 'Senape' },
  sesamo: { code: 'Ss', label: 'Sesamo' },
  solfiti: { code: 'Sf', label: 'Solfiti' },
  lupini: { code: 'Lu', label: 'Lupini' },
  molluschi: { code: 'Mo', label: 'Molluschi' },
};

const i = (n, d, p, o = {}) => ({ n, d, p, veg: false, spicy: 0, a: [], ...o });

export const CATEGORIES = [
  {
    id: 'antipasti',
    name: 'Antipasti',
    items: [
      i('Aloo Samosa', 'Triangoli croccanti ripieni di patate morbide e spezie aromatiche', 5, { veg: true, spicy: 1, a: ['glutine'] }),
      i('Chicken Samosa', 'Triangoli croccanti ripieni di pollo morbido e spezie aromatiche', 6, { spicy: 1, a: ['glutine'] }),
      i('Samosa Chaat', 'Samosa sbriciolato con ceci, yogurt, chutney speziato', 5, { veg: true, spicy: 2, a: ['glutine', 'latte'] }),
      i('Mix Pakoora', 'Patate, cipolla, prezzemolo indiano, farina di ceci', 5, { veg: true, spicy: 1 }),
      i('Chicken Pakoora', 'Dadini di pollo, farina di ceci, spezie', 6, { spicy: 1 }),
      i('Falafel', 'Polpette di ceci', 6, { veg: true }),
      i('Raita', 'Yogurt con pomodori e cetrioli', 4, { veg: true, a: ['latte'] }),
      i('Russian Salad', 'Insalata mista, ananas, mele, uva secca, maionese', 5, { veg: true, a: ['uova'] }),
      i('Shahi Starter Mix', 'Aloo samosa, chicken samosa, mix pakoora, falafel', 15, { spicy: 1, a: ['glutine'] }),
    ],
  },
  {
    id: 'grill',
    name: 'Grill',
    sub: 'Dal forno da pizza',
    items: [
      i('Chicken Seek Kebab', 'Carne macinata di pollo speziata e cotta al forno', 10, { spicy: 2 }),
      i('Beef Seek Kebab', 'Carne macinata di manzo speziata e cotta al forno', 12, { spicy: 2 }),
      i('Chicken Tikka', 'Bocconcini di pollo marinati nello yogurt e spezie, cotti al forno', 10, { spicy: 1, a: ['latte'] }),
      i('Beef Tikka', 'Bocconcini di manzo marinati nello yogurt e spezie, cotti al forno', 12, { spicy: 1, a: ['latte'] }),
      // ⚠️ nel PDF la descrizione è copiata dal Beef Seek Kebab: questa è provvisoria
      i('Chicken Tandoori', 'Pollo marinato nello yogurt e spezie, cotto nel forno da pizza', 10, { spicy: 2, a: ['latte'] }),
      i('Salmone grigliato con patate', '', 18, { a: ['pesce'] }),
      i('Shahi Grill', 'Mix di seek kebab, chicken tikka, beef tikka, chicken tandoori, patate al forno', 16, {
        spicy: 2, a: ['latte'], sizes: [['Piccola', 16], ['Media', 32], ['Grande', 48]],
      }),
    ],
  },
  {
    id: 'riso',
    name: 'Primi di riso',
    items: [
      i('Riso Bianco', 'Riso basmati bianco', 4, { veg: true }),
      i('Chicken Biriyani', 'Riso basmati con pollo, curry, spezie', 10, { spicy: 2 }),
      i('Lamb Biriyani', 'Riso basmati con carne di agnello, curry, spezie', 10, { spicy: 2 }),
      i('Sabzi Biriyani', 'Riso basmati con verdure, curry, spezie', 10, { veg: true, spicy: 1 }),
      i('Ginga Biriyani', 'Riso basmati con gamberetti, curry, spezie', 10, { spicy: 2, a: ['crostacei'] }),
    ],
  },
  {
    id: 'pollo',
    name: 'Chicken',
    sub: 'Secondi di pollo',
    items: [
      i('Chicken Kofta', 'Polpette di pollo con salsa curry e spezie', 10, { spicy: 2 }),
      i('Chicken Malayi', 'Pollo con aglio, zenzero, mandorle, crema di latte e spezie', 10, { spicy: 1, a: ['latte', 'frutta-guscio'] }),
      i('Chicken Tikka Masala', 'Pollo marinato e grigliato servito in una salsa cremosa al pomodoro e spezie aromatiche', 10, { spicy: 1, a: ['latte'] }),
      i('Chicken Palak', 'Pollo cotto in salsa cremosa di spinaci con spezie aromatiche', 10, { spicy: 1, a: ['latte'] }),
      i('Chicken Jalfrezi', 'Pollo saltato con peperoni, cipolle e pomodoro, insaporito con spezie aromatiche', 11, { spicy: 3 }),
      i('Chicken Badami', 'Pollo cotto in salsa alle mandorle, anacardi e spezie', 10, { spicy: 1, a: ['frutta-guscio'] }),
    ],
  },
  {
    id: 'ghosht',
    name: 'Ghosht',
    sub: 'Secondi di carne di agnello',
    items: [
      i('Mutton Korma', 'Carne di montone cotta con salsa di pomodoro e yogurt', 12, { spicy: 1, a: ['latte'] }),
      i('Mutton Karahi', 'Carne di montone cucinata con pomodori freschi, zenzero e spezie aromatiche', 12, { spicy: 2 }),
      i('Mutton Malayi', 'Carne di montone cucinata con aglio, zenzero, mandorle, crema di latte e spezie', 12, { spicy: 1, a: ['latte', 'frutta-guscio'] }),
      i('Mutton Masala', 'Carne di montone cotta con pomodoro, cipolla e spezie aromatiche', 12, { spicy: 2 }),
      i('Mutton Palak', 'Carne di montone cotta in salsa cremosa di spinaci con spezie aromatiche', 12, { spicy: 1, a: ['latte'] }),
      i('Mutton Vindalo', 'Carne di montone cucinata in salsa piccante', 12, { spicy: 3 }),
      i('Achar Ghosht', 'Carne di montone cucinata in salsa indiana', 12, { spicy: 2 }),
      i('Kebab Masala', 'Bocconcini di kebab saltati in salsa di pomodoro, cipolla e spezie aromatiche', 12, { spicy: 2 }),
      i('Kofta', 'Polpette di vitello cucinate in una salsa cremosa e aromatica', 12, { spicy: 2, a: ['latte'] }),
    ],
  },
  {
    id: 'verdure',
    name: 'Verdure e legumi',
    items: [
      i('Chana Daal', 'Lenticchie cotte lentamente con spezie delicate', 8, { veg: true, spicy: 1 }),
      i('Chana Masala', 'Ceci con pomodoro, cipolla e spezie leggere', 8, { veg: true, spicy: 1 }),
      i('Daal Maash', 'Lenticchie bianche con cipolla, aglio e pomodoro', 8, { veg: true, spicy: 1 }),
      i('Mix Sabzi', 'Verdure miste di stagione saltate con cipolla, pomodoro e spezie', 8, { veg: true, spicy: 1 }),
      i('Palak Paneer', 'Spinaci freschi con formaggio, aglio, panna fresca e cumino', 10, { veg: true, spicy: 1, a: ['latte'] }),
      // ⚠️ nel PDF la descrizione è identica al Palak Paneer: questa è provvisoria
      i('Shahi Paneer', 'Formaggio fresco in salsa cremosa con frutta secca e spezie', 10, { veg: true, spicy: 1, a: ['latte', 'frutta-guscio'] }),
      i('Daal Paneer', 'Lenticchie cotte con formaggio fresco e spezie delicate', 10, { veg: true, spicy: 1, a: ['latte'] }),
      i('Sabzi Kofta', 'Polpette di verdure cotte in una salsa cremosa e aromatica', 8, { veg: true, spicy: 1, a: ['latte'] }),
    ],
  },
  {
    id: 'pane',
    name: 'Pane',
    sub: 'Cotto nel forno da pizza',
    items: [
      i('Chapati', 'Pane di farina integrale cotto nel forno', 1.5, { veg: true, a: ['glutine'] }),
      i('Naan', 'Pane di farina bianca tipo "00" cotto nel forno', 1.5, { veg: true, a: ['glutine', 'latte'] }),
      i('Paneer Naan', 'Pane di farina bianca tipo "00" con formaggio', 2.5, { veg: true, a: ['glutine', 'latte'] }),
      i('Garlic Naan', 'Pane di farina bianca tipo "00" con aglio', 2.5, { veg: true, a: ['glutine', 'latte'] }),
      i('Roghini Naan', 'Pane di farina bianca tipo "00" con semi di sesamo', 2.5, { veg: true, a: ['glutine', 'latte', 'sesamo'] }),
      i('Qeema Naan', 'Pane di farina bianca tipo "00" con carne di manzo macinata', 3.5, { spicy: 1, a: ['glutine', 'latte'] }),
      i('Afghani Naan', 'Pane di farina bianca tipo "00" ripieno di cipolla e spezie', 2.5, { veg: true, a: ['glutine', 'latte'] }),
      i('Sabzi Naan', 'Pane di farina bianca tipo "00" ripieno di verdure e spezie', 2.5, { veg: true, a: ['glutine', 'latte'] }),
    ],
  },
  {
    id: 'pizze',
    name: 'Le pizze',
    items: [
      i('Pizza Margherita', 'Pomodoro e mozzarella', 5.5, { veg: true, a: ['glutine', 'latte'] }),
      i('Pizza Ortolana', 'Pomodoro, mozzarella e verdure grigliate', 7.5, { veg: true, a: ['glutine', 'latte'] }),
      i('Pizza Funghi', 'Pomodoro, mozzarella e funghi', 7.5, { veg: true, a: ['glutine', 'latte'] }),
      i('Pizza Tonno e Cipolla', 'Pomodoro, mozzarella, tonno e cipolla', 7.5, { a: ['glutine', 'latte', 'pesce'] }),
      i('Pizza Shahi', 'Pomodoro, mozzarella, pollo tandoori, peperoni e peperoncino verde fresco', 10, { spicy: 2, a: ['glutine', 'latte'] }),
    ],
  },
  {
    id: 'dolci',
    name: 'Dolci',
    items: [
      i('Tiramisù', 'Dolce a base di savoiardi, caffè e crema al mascarpone', 5, { veg: true, a: ['glutine', 'latte', 'uova'] }),
      i('Cheesecake', 'Formaggio fresco, biscotto, dolce cremoso. Gusti: fragola, cioccolato, pistacchio', 5, { veg: true, a: ['glutine', 'latte', 'frutta-guscio'] }),
      i('Rasmalai', 'Dischetti di formaggio immersi in latte zuccherato aromatizzato con cardamomo e pistacchi', 5, { veg: true, a: ['latte', 'frutta-guscio'] }),
      i('Kheer', 'Dolce con latte, riso macinato, pistacchio, ricotta', 5, { veg: true, a: ['latte', 'frutta-guscio'] }),
      i('Ghulab Jamun', 'Morbide palline di latte fritte, immerse in uno sciroppo dolce', 5, { veg: true, a: ['latte', 'glutine'] }),
    ],
  },
  {
    id: 'bevande',
    name: 'Bevande',
    items: [
      i('Lassi', 'Frullato di yogurt con zucchero o sale', 2.5, { veg: true, a: ['latte'], group: 'Bevande indiane' }),
      i('Mango Lassi', 'Frullato di mango e yogurt con zucchero', 4, { veg: true, a: ['latte'], group: 'Bevande indiane' }),
      i('Mango Shake', 'Frullato di mango con latte e zucchero', 4, { veg: true, a: ['latte'], group: 'Bevande indiane' }),
      i('Strawberry Shake', 'Frullato di fragole con latte e zucchero', 4, { veg: true, a: ['latte'], group: 'Bevande indiane' }),
      i('Banana Shake', 'Frullato di banana con latte e zucchero', 4, { veg: true, a: ['latte'], group: 'Bevande indiane' }),
      i('Chae', 'Tè nero con latte e zucchero, classico', 3.5, { veg: true, a: ['latte'], group: 'Bevande calde' }),
      i('Kashmiri Chai', 'Tè rosa con latte, zucchero, cardamomo e pistacchio', 3.5, { veg: true, a: ['latte', 'frutta-guscio'], group: 'Bevande calde' }),
      i('Kehwa', 'Tè alla menta fresca', 3, { veg: true, group: 'Bevande calde' }),
      i('Caffè', '', 1.2, { veg: true, group: 'Bevande calde' }),
      i('Cappuccino', '', 1.8, { veg: true, a: ['latte'], group: 'Bevande calde' }),
      i('Acqua naturale / frizzante 1 lt', '', 3, { veg: true, group: 'Bibite' }),
      i('Bibita in bottiglia 1 lt', '', 4, { veg: true, group: 'Bibite' }),
      i('Bibita in lattina', '', 2.5, { veg: true, group: 'Bibite' }),
    ],
  },
];

const slug = (s) =>
  s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export const ALL_ITEMS = [];
for (const c of CATEGORIES) {
  for (const it of c.items) {
    it.id = slug(it.n);
    it.cat = c;
    ALL_ITEMS.push(it);
  }
}

export const getItem = (id) => ALL_ITEMS.find((it) => it.id === id);

const fmt = new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR' });
export const formatPrice = (p) => fmt.format(p);
/** Prezzo da mostrare: "da X" se il piatto ha più misure. */
export const priceLabel = (it) => (it.sizes ? `da ${fmt.format(it.p)}` : fmt.format(it.p));
