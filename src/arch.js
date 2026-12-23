// Arco moghul in SVG: arco a sesto acuto polilobato (come al Diwan-i-Am o al Taj Mahal)
// dentro una cornice rettangolare (pishtaq), con rosette nei pennacchi e colonnine ai lati.

let uid = 0;

/** Points along a pointed (two-centred) arch, from the left springing over the apex to the right. */
function pointedArch(L, R, S, A) {
  const mid = (L + R) / 2;
  const half = (R - L) / 2;
  const rise = S - A;
  // centre of the left arc lies on the springing line, to the right of the axis
  const c = (half * half + rise * rise) / (2 * half); // distance from L
  const rad = c;
  const cxL = L + c;
  const a0 = Math.PI; // (L, S)
  const a1 = Math.atan2(A - S, mid - cxL) + 2 * Math.PI; // apex, measured past PI
  const lenSide = rad * Math.abs(a1 - a0);
  const at = (s) => {
    // s in [0, 2*lenSide]
    if (s <= lenSide) {
      const a = a0 + (s / lenSide) * (a1 - a0);
      return [cxL + rad * Math.cos(a), S + rad * Math.sin(a)];
    }
    const [x, y] = at(2 * lenSide - s);
    return [2 * mid - x, y];
  };
  return { at, total: 2 * lenSide };
}

/** Path of the cusped opening: sides, then `lobes` scallops along the pointed arch. */
function openingPath({ L, R, S, A, B, lobes }) {
  const { at, total } = pointedArch(L, R, S, A);
  const f = (n) => n.toFixed(2);
  let d = `M${f(L)} ${f(B)} L${f(L)} ${f(S)}`;
  for (let k = 0; k < lobes; k++) {
    const [x1, y1] = at(((k + 1) / lobes) * total);
    const [x0, y0] = at((k / lobes) * total);
    const chord = Math.hypot(x1 - x0, y1 - y0);
    // scallops bulge outward, away from the opening: the cusps point inward
    d += ` A${f(chord * 0.6)} ${f(chord * 0.6)} 0 0 1 ${f(x1)} ${f(y1)}`;
  }
  return `${d} L${f(R)} ${f(B)} Z`;
}

/** Eight-petal rosette for the spandrels. */
function rosette(cx, cy, r) {
  let d = '';
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    const c1x = cx + Math.cos(a - 0.38) * r * 0.62;
    const c1y = cy + Math.sin(a - 0.38) * r * 0.62;
    const c2x = cx + Math.cos(a + 0.38) * r * 0.62;
    const c2y = cy + Math.sin(a + 0.38) * r * 0.62;
    d += `M${cx} ${cy} Q${c1x.toFixed(1)} ${c1y.toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)} Q${c2x.toFixed(1)} ${c2y.toFixed(1)} ${cx} ${cy}`;
  }
  return d;
}

/**
 * w, h: viewBox size (matches the element's aspect ratio).
 * opts: frame inset, springing height (fraction of h), apex (fraction), lobes, columns.
 */
export function mughalArch(w, h, { pad = 0.09, spring = 0.47, apex = 0.12, lobes = 9, columns = true, rosettes = true } = {}) {
  const id = `ma${++uid}`;
  const fr = 1.5; // frame stroke inset
  const L = w * pad + 8;
  const R = w - L;
  const S = h * spring;
  const A = h * apex;
  const B = h - fr;
  const outer = openingPath({ L, R, S, A, B, lobes });
  // inner outline: same arch, slightly smaller
  const k = 7;
  const inner = openingPath({ L: L + k, R: R - k, S: S + k * 0.6, A: A + k * 1.1, B, lobes });
  const frame = `M${fr} ${fr} H${w - fr} V${h - fr} H${fr} Z`;
  const rr = Math.min(L, A) * 0.5;
  const ros = rosettes
    ? `<path class="ma-rose" d="${rosette(L * 0.55 + 2, A * 0.55 + 2, rr)}${rosette(w - L * 0.55 - 2, A * 0.55 + 2, rr)}"/>`
    : '';
  // colonnine incassate con capitello e base a vaso
  const col = (x) => `
    <path class="ma-line" d="M${x} ${S + 10} V${B - 14}"/>
    <path class="ma-line" d="M${x - 4} ${S + 6} Q${x} ${S - 2} ${x + 4} ${S + 6} M${x - 5} ${S + 10} H${x + 5}"/>
    <path class="ma-line" d="M${x - 5} ${B - 14} H${x + 5} M${x - 4} ${B - 14} Q${x - 6} ${B - 6} ${x} ${B - 4} Q${x + 6} ${B - 6} ${x + 4} ${B - 14}"/>`;
  return `
<svg class="mughal-arch" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true" focusable="false">
  <defs>
    <radialGradient id="${id}g" cx="50%" cy="78%" r="62%">
      <stop offset="0" stop-color="#f29a2e" stop-opacity="0.5"/>
      <stop offset="0.55" stop-color="#8a4a1c" stop-opacity="0.22"/>
      <stop offset="1" stop-color="#170d08" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="${id}s" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#3c2212" stop-opacity="0.85"/>
      <stop offset="1" stop-color="#1f120c" stop-opacity="0.7"/>
    </linearGradient>
  </defs>
  <path class="ma-spandrel" fill="url(#${id}s)" fill-rule="evenodd" d="${frame} ${outer}"/>
  <path class="ma-opening" fill="url(#${id}g)" d="${outer}"/>
  ${ros}
  <path class="ma-frame" d="${frame}"/>
  <path class="ma-frame-in" d="M${fr + 7} ${fr + 7} H${w - fr - 7} V${h - fr} M${fr + 7} ${fr + 7} V${h - fr}"/>
  <path class="ma-edge" d="${outer}"/>
  <path class="ma-line" d="${inner}"/>
  ${columns ? col(L + 3.5) + col(R - 3.5) : ''}
</svg>`;
}
