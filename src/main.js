import './style.css';
import { CATEGORIES, ALLERGENS, ALL_ITEMS, getItem, formatPrice, priceLabel } from './data/menu.js';
import { INFO } from './data/info.js';
import { REDUCED, hasWebGL } from './env.js';
import { mughalArch } from './arch.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

const WEBGL = hasWebGL();
document.documentElement.classList.toggle('no-webgl', !WEBGL);

const ICON = {
  leaf: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 20c0-9 6-15 15-15 0 9-6 15-15 15zM5 20l8-8"/></svg>',
  chili:
    '<svg class="i i-chili" viewBox="0 0 24 24" aria-hidden="true"><path d="M16.5 4.5c-.6-1-1.6-1.6-2.6-1.4.4.6.5 1.2.3 1.9-2.6.2-3.4 2.6-3.9 5-.7 3.4-2.8 7.2-7.8 9.3 6.4 1.6 13.6-2.4 15.2-9 .6-2.6.2-4.7-1.2-5.8z"/></svg>',
};

/* ------------------------------------------------------------ header */

const header = $('#header');
const navToggle = $('#nav-toggle');
navToggle.addEventListener('click', () => {
  const open = document.body.classList.toggle('nav-open');
  navToggle.setAttribute('aria-expanded', String(open));
});
$$('#nav a').forEach((a) =>
  a.addEventListener('click', () => {
    document.body.classList.remove('nav-open');
    navToggle.setAttribute('aria-expanded', 'false');
  })
);

/* ------------------------------------------------------------ info */

function fillInfo() {
  $$('[data-info]').forEach((el) => {
    const v = INFO[el.dataset.info];
    if (v != null) el.textContent = v;
  });
  const set = (sel, href) => $$(sel).forEach((el) => (el.href = href));
  set('[data-tel]', `tel:${INFO.phone.replace(/\s+/g, '')}`);
  set('[data-wa]', `https://wa.me/${INFO.whatsapp}`);
  set('[data-mail]', `mailto:${INFO.email}`);
  set('[data-maps]', `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${INFO.mapsName || INFO.name} ${INFO.address}`)}`);
  // social e P.IVA: nascosti finché il dato manca
  [['[data-ig]', INFO.instagram], ['[data-fb]', INFO.facebook]].forEach(([sel, url]) =>
    document.querySelectorAll(sel).forEach((el) => (url && url !== '#' ? (el.href = url) : el.remove())));
  if (!INFO.vat) document.querySelectorAll('[data-vat-wrap]').forEach((el) => el.remove());

  const today = (new Date().getDay() + 6) % 7; // lunedì = 0
  const hours = $('#hours');
  if (hours) hours.innerHTML = INFO.hours
    .map(([d, h], idx) => `<li class="${idx === today ? 'today' : ''}${h === 'Chiuso' ? ' closed' : ''}"><span>${esc(d)}</span><span>${esc(h)}</span></li>`)
    .join('');
  $('#year').textContent = new Date().getFullYear();
  $$('[data-count-veg]').forEach((el) => (el.textContent = Math.floor(ALL_ITEMS.filter((i) => i.veg && i.cat.id !== 'bevande').length / 5) * 5));
  $$('[data-count-all]').forEach((el) => (el.textContent = ALL_ITEMS.length));
  $$('[data-count-cat]').forEach((el) => (el.textContent = CATEGORIES.length));
}

/* ------------------------------------------------------------ menu */

const tagsHTML = (it) =>
  [
    it.veg ? `<span class="tag tag-veg" title="Vegetariano">${ICON.leaf}Veg</span>` : '',
    it.spicy
      ? `<span class="tag tag-spicy" title="Piccante ${it.spicy}/3" aria-label="Piccante ${it.spicy} su 3">${ICON.chili.repeat(it.spicy)}</span>`
      : '',
    ...it.a.map((k) => `<span class="al" title="${ALLERGENS[k].label}">${ALLERGENS[k].code}</span>`),
  ].join('');

// indirizzo di un piatto o di una categoria nella pagina del menu (dalla home)
const menuURL = (hash) => `menu/#${hash}`;

const dishHTML = (it) => `
  <article class="dish" id="dish-${it.id}" data-id="${it.id}">
    <div class="dish-head">
      <h4 class="dish-name">${esc(it.n)}</h4>
      <span class="dish-dots" aria-hidden="true"></span>
      <span class="dish-price">${priceLabel(it)}</span>
    </div>
    ${it.d ? `<p class="dish-desc">${esc(it.d)}</p>` : ''}
    ${it.sizes ? `<p class="dish-sizes">${it.sizes.map(([l, p]) => `${esc(l)} <b>${formatPrice(p)}</b>`).join('<span aria-hidden="true"> · </span>')}</p>` : ''}
    <div class="dish-tags">${tagsHTML(it)}</div>
  </article>`;

function renderMenu() {
  $('#cat-tabs').innerHTML = CATEGORIES.map(
    (c) => `<a href="#cat-${c.id}" class="chip" data-cat="${c.id}">${esc(c.name)}</a>`
  ).join('');

  $('#menu-list').innerHTML = CATEGORIES.map((c) => {
    let group = null;
    const items = c.items
      .map((it) => {
        let gh = '';
        if (it.group && it.group !== group) {
          group = it.group;
          gh = `<h4 class="menu-group">${esc(group)}</h4>`;
        }
        return gh + dishHTML(it);
      })
      .join('');
    return `
      <section class="menu-cat reveal" id="cat-${c.id}" data-cat="${c.id}">
        <header class="menu-cat-head">
          <h3>${esc(c.name)}</h3>${c.sub ? `<p>${esc(c.sub)}</p>` : ''}
        </header>
        <div class="dish-grid">${items}</div>
      </section>`;
  }).join('');

  const used = Object.keys(ALLERGENS).filter((k) => ALL_ITEMS.some((i) => i.a.includes(k)));
  $('#al-panel').innerHTML = used
    .map((k) => `<label class="al-opt"><input type="checkbox" value="${k}" /><span class="al">${ALLERGENS[k].code}</span>${ALLERGENS[k].label}</label>`)
    .join('');
  $('#al-legend').innerHTML =
    `<span class="legend-item">${ICON.leaf} Vegetariano</span><span class="legend-item">${ICON.chili} Piccante (1–3)</span>` +
    used.map((k) => `<span class="legend-item"><span class="al">${ALLERGENS[k].code}</span>${ALLERGENS[k].label}</span>`).join('');
}

const filters = { q: '', veg: false, mild: false, exclude: new Set() };

function applyFilters() {
  const q = norm(filters.q.trim());
  let total = 0;
  for (const sec of $$('.menu-cat')) {
    let count = 0;
    for (const el of $$('.dish', sec)) {
      const it = getItem(el.dataset.id);
      const show =
        (!q || norm(`${it.n} ${it.d} ${it.cat.name}`).includes(q)) &&
        (!filters.veg || it.veg) &&
        (!filters.mild || it.spicy <= 1) &&
        !it.a.some((a) => filters.exclude.has(a));
      el.hidden = !show;
      if (show) count++;
    }
    // nasconde i sottotitoli di gruppo senza piatti visibili
    for (const gh of $$('.menu-group', sec)) {
      let n = gh.nextElementSibling;
      let any = false;
      while (n && !n.classList.contains('menu-group')) {
        if (!n.hidden) any = true;
        n = n.nextElementSibling;
      }
      gh.hidden = !any;
    }
    sec.hidden = count === 0;
    $(`.chip[data-cat="${sec.dataset.cat}"]`).classList.toggle('disabled', count === 0);
    total += count;
  }
  $('#menu-empty').hidden = total > 0;
  const n = filters.exclude.size;
  $('#al-count').textContent = n ? `(${n})` : '';
}

function resetFilters() {
  filters.q = '';
  filters.veg = filters.mild = false;
  filters.exclude.clear();
  $('#menu-search').value = '';
  $('#f-veg').setAttribute('aria-pressed', 'false');
  $('#f-mild').setAttribute('aria-pressed', 'false');
  $$('#al-panel input').forEach((i) => (i.checked = false));
  applyFilters();
}

function scrollToEl(el, smooth = !REDUCED) {
  const offset = header.offsetHeight + $('#menu-tools').offsetHeight + 12;
  // una sezione non ancora "rivelata" è spostata in basso dall'animazione: lo spostamento non va contato
  const rev = el.closest('.reveal');
  const t = rev ? getComputedStyle(rev).transform : 'none';
  const shift = t && t !== 'none' ? new DOMMatrix(t).m42 : 0;
  const y = el.getBoundingClientRect().top - shift + window.scrollY - offset;
  window.scrollTo({ top: y, behavior: smooth ? 'smooth' : 'instant' });
}

function showDishInMenu(id, smooth) {
  const el = $(`#dish-${id}`);
  if (!el) return;
  if (el.hidden || el.closest('.menu-cat').hidden) resetFilters();
  scrollToEl(el, smooth);
  el.classList.remove('flash');
  void el.offsetWidth;
  el.classList.add('flash');
}

function initMenu() {
  renderMenu();

  $('#menu-search').addEventListener('input', (e) => {
    filters.q = e.target.value;
    applyFilters();
  });
  for (const [id, key] of [['#f-veg', 'veg'], ['#f-mild', 'mild']]) {
    $(id).addEventListener('click', (e) => {
      filters[key] = !filters[key];
      e.currentTarget.setAttribute('aria-pressed', String(filters[key]));
      applyFilters();
    });
  }
  $('#al-panel').addEventListener('change', (e) => {
    if (e.target.checked) filters.exclude.add(e.target.value);
    else filters.exclude.delete(e.target.value);
    applyFilters();
  });
  document.addEventListener('click', (e) => {
    const d = $('#al-filter');
    if (d.open && !d.contains(e.target)) d.open = false;
  });
  $('#menu-reset').addEventListener('click', resetFilters);

  $('#cat-tabs').addEventListener('click', (e) => {
    const a = e.target.closest('.chip');
    if (!a) return;
    e.preventDefault();
    scrollToEl($(`#cat-${a.dataset.cat}`));
  });

  // categoria attiva durante lo scroll
  const tabs = $('#cat-tabs');
  const io = new IntersectionObserver(
    (entries) => {
      for (const en of entries) {
        if (!en.isIntersecting) continue;
        $$('.chip', tabs).forEach((c) => c.classList.toggle('active', c.dataset.cat === en.target.dataset.cat));
        const chip = $(`.chip[data-cat="${en.target.dataset.cat}"]`, tabs);
        tabs.scrollTo({ left: chip.offsetLeft - tabs.clientWidth / 2 + chip.clientWidth / 2, behavior: REDUCED ? 'auto' : 'smooth' });
      }
    },
    { rootMargin: '-35% 0px -60% 0px' }
  );
  $$('.menu-cat').forEach((s) => io.observe(s));

  // ombra sulla barra filtri quando è "attaccata"
  const tools = $('#menu-tools');
  const sentinel = document.createElement('div');
  tools.before(sentinel);
  new IntersectionObserver(([e]) => tools.classList.toggle('stuck', !e.isIntersecting && e.boundingClientRect.top < 0), {
    rootMargin: `-${header.offsetHeight + 1}px 0px 0px 0px`,
  }).observe(sentinel);

  // arrivo da un link "menu/#dish-…" o "menu/#cat-…": porta al piatto tenendo conto della barra fissa.
  // Si ripete al "load", quando i caratteri hanno dato alla pagina l'altezza definitiva.
  const goHash = (smooth) => {
    const h = decodeURIComponent(location.hash.slice(1));
    const el = h && document.getElementById(h);
    if (!el) return;
    // la categoria di arrivo compare subito, senza scivolare dal basso
    const rev = el.closest('.reveal');
    if (rev && !rev.classList.contains('in')) {
      rev.style.transition = 'none';
      rev.classList.add('in');
      void rev.offsetWidth;
      rev.style.transition = '';
    }
    if (h.startsWith('dish-')) showDishInMenu(h.slice(5), smooth);
    else if (h.startsWith('cat-')) scrollToEl(el, smooth);
  };
  if (location.hash) {
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    requestAnimationFrame(() => goHash(false));
    if (document.readyState !== 'complete') window.addEventListener('load', () => goHash(false), { once: true });
  }
  window.addEventListener('hashchange', () => goHash(!REDUCED));
}

/* ------------------------------------------------------------ anteprima del menu (home) */

function renderTeaser() {
  $('#teaser-cats').innerHTML = CATEGORIES.map(
    (c) => `<a href="${menuURL(`cat-${c.id}`)}" class="chip">${esc(c.name)} <span>${c.items.length}</span></a>`
  ).join('');
}

/* ------------------------------------------------------------ specialità */

const SPECIALS = [
  { id: 'shahi-grill', kicker: 'Grill dal forno', note: 'Piccola · media · grande' },
  { id: 'chicken-biriyani', kicker: 'Primi di riso', note: 'Basmati e spezie' },
  { id: 'pizza-shahi', kicker: 'Le pizze', note: 'Con pollo tandoori' },
  { id: 'shahi-starter-mix', kicker: 'Per iniziare', note: 'Da condividere' },
];

function renderSpecials() {
  $('#spec-grid').innerHTML = SPECIALS.map(({ id, kicker, note }, k) => {
    const it = getItem(id);
    return `
      <article class="spec-card reveal" style="--d:${k * 90}ms">
        <div class="spec-arch" aria-hidden="true">${mughalArch(300, 300, { spring: 0.5, apex: 0.1, lobes: 7, pad: 0.1 })}<span>${String(k + 1).padStart(2, '0')}</span></div>
        <p class="spec-kicker">${esc(kicker)}</p>
        <h3>${esc(it.n)}</h3>
        <p class="spec-desc">${esc(it.d)}</p>
        <div class="spec-foot">
          <span class="spec-price">${priceLabel(it)}</span>
          <span class="spec-note">${esc(note)}</span>
        </div>
        <a class="link-arrow spec-link" href="${menuURL(`dish-${it.id}`)}">Vedi nel menu →</a>
      </article>`;
  }).join('');
}

/* ------------------------------------------------------------ thali */

const THALI = [
  { id: 'chicken-tikka-masala', kind: 'tikka' },
  { id: 'palak-paneer', kind: 'palak' },
  { id: 'chana-daal', kind: 'daal' },
  { id: 'chana-masala', kind: 'chana' },
  { id: 'raita', kind: 'raita' },
  { id: 'ghulab-jamun', kind: 'gulab' },
  { id: 'chicken-biriyani', kind: 'biryani' },
  { id: 'naan', kind: 'naan' },
];
let thaliApi = null;

function showThaliCard(id) {
  const card = $('#thali-card');
  $$('#thali-chips button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.id === id)));
  $('#thali-stage').classList.toggle('has-card', !!id);
  if (!id) {
    card.hidden = true;
    return;
  }
  const it = getItem(id);
  card.innerHTML = `
    <button class="card-close" type="button" aria-label="Chiudi">×</button>
    <p class="card-cat">${esc(it.cat.name)}</p>
    <h3>${esc(it.n)}</h3>
    <p class="card-desc">${esc(it.d)}</p>
    <div class="dish-tags">${tagsHTML(it)}</div>
    <div class="card-foot">
      <span class="card-price">${formatPrice(it.p)}</span>
      <a class="link-btn" href="${menuURL(`dish-${it.id}`)}">Vedi nel menu →</a>
    </div>`;
  card.hidden = false;
}

function initThaliUI() {
  $('#thali-chips').innerHTML = THALI.map(({ id }) => {
    const it = getItem(id);
    return `<li><button type="button" data-id="${id}" aria-pressed="false">${esc(it.n)}</button></li>`;
  }).join('');
  $('#thali-chips').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const id = b.getAttribute('aria-pressed') === 'true' ? null : b.dataset.id;
    showThaliCard(id);
    thaliApi?.select(id);
  });
  $('#thali-card').addEventListener('click', (e) => {
    if (e.target.closest('.card-close')) {
      showThaliCard(null);
      thaliApi?.select(null);
    }
  });
}

/* ------------------------------------------------------------ prenotazione */

function initReservation() {
  const form = $('#res-form');
  const date = $('#r-date');
  const pad = (n) => String(n).padStart(2, '0');
  const todayISO = () => {
    const d = new Date();
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  };
  date.min = todayISO();

  // orari prenotabili nella data scelta (pranzo solo la domenica); per oggi, solo quelli non ancora passati
  const toMin = (t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
  const timeSel = $('#r-time');
  const timesFor = (v) => {
    const ranges = v ? INFO.bookingSlots[new Date(`${v}T12:00`).getDay()] || [] : [['18:00', '22:30']];
    const now = new Date();
    const from = v === todayISO() ? now.getHours() * 60 + now.getMinutes() : -1;
    const times = [];
    for (const [a, b] of ranges)
      for (let m = toMin(a); m <= toMin(b); m += 30)
        if (m > from) times.push(`${pad(Math.floor(m / 60))}:${pad(m % 60)}`);
    return times;
  };
  const fillTimes = (v) => {
    const prev = timeSel.value;
    const times = v && v < todayISO() ? [] : timesFor(v);
    timeSel.innerHTML = times.map((t) => `<option>${t}</option>`).join('');
    timeSel.disabled = !times.length;
    timeSel.value = times.includes(prev) ? prev : times.includes('20:00') ? '20:00' : times[0] || '';
  };
  fillTimes('');
  const isClosed = (v) => v && INFO.closedDays.includes(new Date(`${v}T12:00`).getDay());
  const CLOSED_MSG = 'Il martedì siamo chiusi: scegli un altro giorno.';
  // motivo per cui la data non è prenotabile ('' = va bene)
  const dateProblem = (v) => {
    if (!v) return '';
    if (v < todayISO()) return 'La data scelta è già passata: scegli un altro giorno.';
    if (isClosed(v)) return CLOSED_MSG;
    if (!timesFor(v).length) return 'Non ci sono più orari prenotabili per questa data: scegli un altro giorno.';
    return '';
  };
  $('#r-people').innerHTML =
    Array.from({ length: 12 }, (_, k) => `<option value="${k + 1}">${k + 1}</option>`).join('') +
    '<option value="più di 12">Più di 12</option>';
  $('#r-people').value = '2';

  const msg = $('#form-msg');
  date.addEventListener('change', () => {
    fillTimes(date.value);
    msg.textContent = dateProblem(date.value);
    msg.className = 'form-msg warn';
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const f = new FormData(form);
    const name = String(f.get('name') || '').trim();
    const problem = dateProblem(f.get('date'));
    if (problem) {
      fillTimes(f.get('date'));
      msg.textContent = problem;
      msg.className = 'form-msg error';
      date.focus();
      return;
    }
    if (!name || !f.get('date')) {
      msg.textContent = 'Inserisci almeno nome e data.';
      msg.className = 'form-msg error';
      (!name ? $('#r-name') : date).focus();
      return;
    }
    // l'orario può essere passato mentre la pagina era aperta
    if (!timesFor(f.get('date')).includes(f.get('time'))) {
      fillTimes(f.get('date'));
      msg.textContent = 'L’orario scelto non è più disponibile: controlla il nuovo orario e invia di nuovo.';
      msg.className = 'form-msg error';
      timeSel.focus();
      return;
    }
    const when = new Date(`${f.get('date')}T12:00`).toLocaleDateString('it-IT', {
      weekday: 'long', day: 'numeric', month: 'long',
    });
    const note = String(f.get('note') || '').trim();
    const text =
      `Buongiorno! Vorrei prenotare un tavolo da Shahi.\n` +
      `• Nome: ${name}\n• Persone: ${f.get('people')}\n• Data: ${when}\n• Ora: ${f.get('time')}` +
      (note ? `\n• Note: ${note}` : '');
    window.open(`https://wa.me/${INFO.whatsapp}?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
    msg.textContent = 'Si sta aprendo WhatsApp: invia il messaggio per completare la richiesta.';
    msg.className = 'form-msg ok';
  });
}

/* ------------------------------------------------------------ scroll */

const hero = $('.hero');
const copy1 = $('.hero-copy-1');
const copy2 = $('.hero-copy-2');
const hintEl = $('.scroll-hint');
let heroApi = null;
let heroP = 0;
const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

function onScroll() {
  header.classList.toggle('scrolled', window.scrollY > 40);
  if (!hero) return;
  const r = hero.getBoundingClientRect();
  const range = r.height - window.innerHeight;
  heroP = range > 0 ? Math.min(1, Math.max(0, -r.top / range)) : 0;
  const o1 = 1 - smooth(0.12, 0.32, heroP);
  const o2 = smooth(0.4, 0.55, heroP) * (1 - smooth(0.88, 1, heroP));
  copy1.style.opacity = o1;
  copy1.style.transform = `translateY(${(1 - o1) * -30}px)`;
  copy1.style.visibility = o1 < 0.01 ? 'hidden' : 'visible';
  copy2.style.opacity = o2;
  copy2.style.transform = `translateY(${(1 - o2) * 30}px)`;
  copy2.style.visibility = o2 < 0.01 ? 'hidden' : 'visible';
  hintEl.style.opacity = 1 - smooth(0.02, 0.1, heroP);
  heroApi?.setProgress(heroP);
}

let ticking = false;
window.addEventListener(
  'scroll',
  () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      ticking = false;
      onScroll();
    });
  },
  { passive: true }
);

/* ------------------------------------------------------------ reveal */

function initReveal() {
  if (REDUCED || !('IntersectionObserver' in window)) {
    $$('.reveal').forEach((el) => el.classList.add('in'));
    return;
  }
  const io = new IntersectionObserver(
    (entries) => {
      for (const en of entries) {
        if (en.isIntersecting) {
          en.target.classList.add('in');
          io.unobserve(en.target);
        }
      }
    },
    { rootMargin: '0px 0px -8% 0px' }
  );
  $$('.reveal').forEach((el) => io.observe(el));
}

/* ------------------------------------------------------------ 3D */

function failGL(err) {
  console.error(err);
  document.documentElement.classList.add('no-webgl');
}

// Se manca una sola scena, lo sfondo di riserva vale solo per il suo riquadro: il resto del 3D continua.
const failStage = (sel) => (err) => {
  console.error(err);
  $(sel).classList.add('no-3d');
};

// Un file può mancare per un attimo (rete, sito appena ripubblicato): si riprova una volta.
const retry = (load) => load().catch(() => new Promise((r) => setTimeout(r, 2500)).then(load));

function lazy(el, load) {
  const io = new IntersectionObserver(
    ([e]) => {
      if (e.isIntersecting) {
        io.disconnect();
        load();
      }
    },
    { rootMargin: '600px' }
  );
  io.observe(el);
}

function init3D() {
  if (!WEBGL) return;

  // Le scene 3D si preparano una alla volta (texture + shader), così il lavoro non si accumula:
  // prima il forno; poi, nei momenti liberi o quando ci si avvicina, il thali e la pentola.
  const heroCanvas = $('#hero-canvas');
  const thaliStage = $('#thali-stage');
  const handiStage = $('#handi-stage');
  let queue = Promise.resolve();
  if (heroCanvas) queue = retry(() => import('./three/hero.js'))
    .then(async ({ initHero }) => {
      const sticky = $('.hero-sticky');
      heroApi = await initHero(heroCanvas, sticky);
      heroApi.setProgress(heroP);
      await heroApi.ready;
      requestAnimationFrame(() => sticky.classList.add('ready'));
    })
    .catch(failGL);
  const noGL = () => document.documentElement.classList.contains('no-webgl');
  const enqueue = (job) => (queue = queue.then(() => (noGL() ? null : job())).catch(failGL));
  const once = (fn) => {
    let done = false;
    return () => {
      if (!done) {
        done = true;
        enqueue(fn);
      }
    };
  };
  const idle = (fn) =>
    window.requestIdleCallback ? requestIdleCallback(fn, { timeout: 5000 }) : setTimeout(fn, 1500);

  const startThali = once(() =>
    retry(() => import('./three/thali.js')).then(({ initThali }) => {
      thaliApi = initThali($('#thali-canvas'), $('#thali-view'), { dishes: THALI, onSelect: showThaliCard });
      return thaliApi.ready.then(() => {
        $('#thali-stage').classList.add('ready');
      });
    }).catch(failStage('#thali-stage')).then(() => idle(startHandi)) // poi la pentola
  );
  const startHandi = !handiStage ? () => {} : once(() =>
    retry(() => import('./three/handi.js')).then(({ initHandi }) =>
      initHandi($('#handi-canvas'), $('#handi-stage')).ready.then(() => $('#handi-stage').classList.add('ready'))
    ).catch(failStage('#handi-stage'))
  );
  if (thaliStage) lazy(thaliStage, startThali);
  if (handiStage) lazy(handiStage, startHandi);
  // a pagina ferma, prepara in anticipo le scene successive
  queue.then(() => idle(thaliStage ? startThali : startHandi));
}

/* ------------------------------------------------------------ avvio */

// il 3D parte per primo: download e preparazione del forno procedono mentre si costruisce il resto della pagina
// Un solo script per tutte le pagine: ogni parte si avvia solo se la pagina contiene i suoi elementi.
init3D();
fillInfo();
const ARCH = { spring: 0.46, apex: 0.09, lobes: 9, pad: 0.085 };
$$('.storia-arch, .page-hero-arch').forEach((el) => (el.innerHTML = mughalArch(400, 508, ARCH)));
if ($('#menu-list')) initMenu();
if ($('#teaser-cats')) renderTeaser();
if ($('#spec-grid')) renderSpecials();
if ($('#thali-chips')) initThaliUI();
if ($('#res-form')) initReservation();
initReveal();
onScroll();
