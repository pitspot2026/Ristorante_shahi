import * as THREE from 'three';
import { rand } from './utils.js';

/* Procedural textures shared by the scenes. Most come in pairs, a colour map
   and a matching bump map, drawn from the same random layout. */

function wrap(canvas, { srgb = true, repeat } = {}) {
  const t = new THREE.CanvasTexture(canvas);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat[0], repeat[1]);
  }
  return t;
}

function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/** draw(colorCtx, bumpCtx, w, h) → { map, bump } */
export function texturePair(w, h, draw, opts = {}) {
  const a = canvas(w, h);
  const b = canvas(w, h);
  draw(a.getContext('2d'), b.getContext('2d'), w, h);
  return { map: wrap(a, opts), bump: wrap(b, { ...opts, srgb: false }) };
}

export function singleTexture(w, h, draw, opts = {}) {
  const c = canvas(w, h);
  draw(c.getContext('2d'), w, h);
  return wrap(c, opts);
}

const gray = (v, a = 1) => `rgba(${v},${v},${v},${a})`;

function blob(ctx, x, y, r, inner, outer = inner.replace(/[\d.]+\)$/, '0)')) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, inner);
  g.addColorStop(1, outer);
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

/** Draws on x and also at x ± w so tiling textures do not show a seam. */
function tiled(w, fn) {
  return (x, ...rest) => {
    fn(x, ...rest);
    if (x < w * 0.15) fn(x + w, ...rest);
    if (x > w * 0.85) fn(x - w, ...rest);
  };
}

function crack(ctxs, x, y, len, dir = Math.PI / 2) {
  let a = dir;
  const pts = [[x, y]];
  for (let s = 0; s < len; s++) {
    a += rand(-0.6, 0.6);
    x += Math.cos(a) * 4;
    y += Math.sin(a) * 4;
    pts.push([x, y]);
  }
  for (const [ctx, style, width] of ctxs) {
    ctx.strokeStyle = style;
    ctx.lineWidth = width;
    ctx.beginPath();
    pts.forEach(([px, py], k) => (k ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
    ctx.stroke();
  }
}

/* ------------------------------------------------------------ tandoor */

/** Outside of the clay tandoor. v = height / H (canvas top = mouth). */
export function clayMaps(H, band = [1.0, 1.3]) {
  return texturePair(1024, 512, (c, b, w, h) => {
    c.fillStyle = '#ad6238';
    c.fillRect(0, 0, w, h);
    b.fillStyle = gray(128);
    b.fillRect(0, 0, w, h);

    // large tonal patches
    for (let n = 0; n < 60; n++) {
      const x = Math.random() * w;
      const y = Math.random() * h;
      const r = rand(30, 120);
      const fx = tiled(w, (px) => blob(c, px, y, r, Math.random() > 0.5 ? 'rgba(214,140,92,0.22)' : 'rgba(92,40,16,0.2)'));
      fx(x);
    }
    // hand-smoothed horizontal strokes
    for (let n = 0; n < 900; n++) {
      const x = Math.random() * w;
      const y = Math.random() * h;
      const len = rand(20, 90);
      const v = Math.floor(rand(95, 165));
      b.strokeStyle = gray(v, 0.35);
      b.lineWidth = rand(1, 4);
      b.beginPath();
      b.moveTo(x, y);
      b.quadraticCurveTo(x + len / 2, y + rand(-3, 3), x + len, y + rand(-2, 2));
      b.stroke();
    }
    // grit
    for (let n = 0; n < 9000; n++) {
      const x = Math.random() * w;
      const y = Math.random() * h;
      const s = rand(0.6, 2.2);
      const light = Math.random() > 0.5;
      c.fillStyle = light ? `rgba(240,190,150,${rand(0.05, 0.16)})` : `rgba(50,18,6,${rand(0.06, 0.2)})`;
      c.fillRect(x, y, s, s);
      b.fillStyle = gray(light ? 190 : 60, 0.5);
      b.fillRect(x, y, s, s);
    }

    // painted band (slightly worn)
    const yA = h * (1 - band[1] / H);
    const yB = h * (1 - band[0] / H);
    const ink = 'rgba(244,224,186,0.9)';
    c.fillStyle = ink;
    c.fillRect(0, yA, w, 4);
    c.fillRect(0, yB - 4, w, 4);
    c.strokeStyle = ink;
    c.lineWidth = 4;
    const n = 28;
    c.beginPath();
    for (let k = 0; k <= n; k++) c.lineTo((k * w) / n, k % 2 ? yA + 9 : yB - 9);
    c.stroke();
    c.fillStyle = 'rgba(214,160,52,0.95)';
    for (let k = 0; k < n; k++) {
      c.beginPath();
      c.arc(((k + 0.5) * w) / n, k % 2 ? yB - 15 : yA + 15, 4.5, 0, Math.PI * 2);
      c.fill();
    }
    b.fillStyle = gray(150, 0.6);
    b.fillRect(0, yA, w, yB - yA);
    for (let k = 0; k < 500; k++) {
      c.fillStyle = `rgba(160,88,50,${rand(0.4, 0.9)})`;
      c.fillRect(Math.random() * w, rand(yA - 2, yB + 2), rand(1, 4), rand(1, 3));
    }

    // cracks
    for (let k = 0; k < 14; k++) {
      crack([[c, 'rgba(40,14,4,0.7)', 1.4], [b, gray(20), 2]], Math.random() * w, rand(h * 0.15, h * 0.95), Math.floor(rand(6, 22)), rand(0, Math.PI * 2));
    }

    // soot around the mouth + drips running down
    const g = c.createLinearGradient(0, 0, 0, h * 0.32);
    g.addColorStop(0, 'rgba(18,8,4,0.92)');
    g.addColorStop(0.45, 'rgba(30,12,5,0.55)');
    g.addColorStop(1, 'rgba(30,12,5,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h * 0.32);
    for (let k = 0; k < 70; k++) {
      const x = Math.random() * w;
      const len = rand(h * 0.12, h * 0.42);
      const gg = c.createLinearGradient(0, 0, 0, len);
      gg.addColorStop(0, `rgba(20,8,3,${rand(0.25, 0.55)})`);
      gg.addColorStop(1, 'rgba(20,8,3,0)');
      c.fillStyle = gg;
      c.fillRect(x, 0, rand(3, 16), len);
    }
    // ash dust near the base
    const gb = c.createLinearGradient(0, h, 0, h * 0.85);
    gb.addColorStop(0, 'rgba(70,52,44,0.6)');
    gb.addColorStop(1, 'rgba(70,52,44,0)');
    c.fillStyle = gb;
    c.fillRect(0, h * 0.85, w, h * 0.15);
  }, { repeat: [1, 1] });
}

/** Inside wall: sooty clay that glows near the coals. Returns map + emissive. */
export function innerMaps(H, yHot, yCool) {
  const pair = texturePair(512, 512, (c, e, w, h) => {
    c.fillStyle = '#2e1a12';
    c.fillRect(0, 0, w, h);
    for (let n = 0; n < 4000; n++) {
      c.fillStyle = Math.random() > 0.5 ? `rgba(120,70,44,${rand(0.08, 0.25)})` : `rgba(0,0,0,${rand(0.1, 0.35)})`;
      c.fillRect(Math.random() * w, Math.random() * h, rand(1, 6), rand(1, 4));
    }
    e.fillStyle = '#000';
    e.fillRect(0, 0, w, h);
    const yh = h * (1 - yHot / H);
    const yc = h * (1 - yCool / H);
    const g = e.createLinearGradient(0, yh, 0, yc);
    g.addColorStop(0, 'rgba(255,150,60,1)');
    g.addColorStop(0.35, 'rgba(200,60,14,0.6)');
    g.addColorStop(1, 'rgba(80,10,0,0)');
    e.fillStyle = g;
    e.fillRect(0, yc, w, h - yc);
    e.globalCompositeOperation = 'multiply';
    for (let n = 0; n < 500; n++) {
      e.fillStyle = gray(Math.floor(rand(60, 255)));
      e.fillRect(Math.random() * w, rand(yc, h), rand(4, 20), rand(2, 8));
    }
  });
  return { map: pair.map, emissive: pair.bump };
}

/** Glowing cracks for pieces of charcoal (emissive). */
export function emberCrackTexture() {
  return singleTexture(128, 128, (c, w, h) => {
    c.fillStyle = '#000';
    c.fillRect(0, 0, w, h);
    for (let k = 0; k < 10; k++) {
      crack([[c, `rgba(255,${Math.floor(rand(90, 170))},40,1)`, rand(1, 2.5)]], Math.random() * w, Math.random() * h, 10, rand(0, 6.3));
    }
    for (let k = 0; k < 8; k++) blob(c, Math.random() * w, Math.random() * h, rand(8, 22), 'rgba(255,110,30,0.8)');
  }, { srgb: true });
}

export function emberBedTexture() {
  return singleTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#1c0602';
    ctx.fillRect(0, 0, w, h);
    for (let n = 0; n < 220; n++) {
      const x = Math.random() * w;
      const y = Math.random() * h;
      const r = rand(5, 20);
      const hot = Math.random();
      blob(ctx, x, y, r, hot > 0.75 ? 'rgba(255,232,150,1)' : 'rgba(255,120,30,0.9)', 'rgba(60,8,0,0)');
    }
    for (let n = 0; n < 120; n++) {
      ctx.fillStyle = `rgba(20,10,8,${rand(0.4, 0.9)})`;
      ctx.beginPath();
      ctx.arc(Math.random() * w, Math.random() * h, rand(2, 7), 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

export function brickMaps(repeat = [4, 1]) {
  return texturePair(512, 256, (c, b, w, h) => {
    c.fillStyle = '#6d5646';
    c.fillRect(0, 0, w, h);
    b.fillStyle = gray(40);
    b.fillRect(0, 0, w, h);
    for (let n = 0; n < 3000; n++) {
      c.fillStyle = `rgba(${Math.random() > 0.5 ? '200,180,160' : '30,20,14'},${rand(0.1, 0.3)})`;
      c.fillRect(Math.random() * w, Math.random() * h, 2, 2);
    }
    const rows = 5;
    const bh = h / rows;
    const bw = w / 4;
    const m = 5;
    for (let r = 0; r < rows; r++) {
      const off = r % 2 ? bw / 2 : 0;
      for (let k = -1; k < 5; k++) {
        const x = k * bw + off + m / 2 + rand(-1, 1);
        const y = r * bh + m / 2 + rand(-1, 1);
        const bwid = bw - m;
        const bhei = bh - m;
        const l = rand(-18, 18);
        c.fillStyle = `rgb(${138 + l},${58 + l / 2},${34 + l / 3})`;
        c.fillRect(x, y, bwid, bhei);
        const g = c.createLinearGradient(x, y, x, y + bhei);
        g.addColorStop(0, 'rgba(255,200,160,0.08)');
        g.addColorStop(1, 'rgba(0,0,0,0.25)');
        c.fillStyle = g;
        c.fillRect(x, y, bwid, bhei);
        b.fillStyle = gray(200);
        b.fillRect(x, y, bwid, bhei);
        for (let s = 0; s < 60; s++) {
          const px = x + rand(0, bwid);
          const py = y + rand(0, bhei);
          const dark = Math.random() > 0.4;
          c.fillStyle = dark ? `rgba(30,10,4,${rand(0.1, 0.35)})` : `rgba(230,170,130,${rand(0.08, 0.2)})`;
          c.fillRect(px, py, rand(1, 4), rand(1, 3));
          b.fillStyle = gray(dark ? 140 : 230);
          b.fillRect(px, py, rand(1, 3), rand(1, 3));
        }
        // soot on the top row
        if (r === 0) {
          c.fillStyle = `rgba(15,6,2,${rand(0.15, 0.4)})`;
          c.fillRect(x, y, bwid, bhei * rand(0.3, 1));
        }
      }
    }
  }, { repeat });
}

export function floorMaps(repeat = 14) {
  return texturePair(512, 512, (c, b, w, h) => {
    const n = 4;
    const s = w / n;
    c.fillStyle = '#21150e';
    c.fillRect(0, 0, w, h);
    b.fillStyle = gray(90);
    b.fillRect(0, 0, w, h);
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        const l = rand(-10, 10);
        c.fillStyle = `rgb(${44 + l},${29 + l * 0.7},${21 + l * 0.5})`;
        c.fillRect(i * s + 3, j * s + 3, s - 6, s - 6);
        b.fillStyle = gray(190);
        b.fillRect(i * s + 3, j * s + 3, s - 6, s - 6);
        for (let k = 0; k < 160; k++) {
          const x = i * s + rand(4, s - 4);
          const y = j * s + rand(4, s - 4);
          c.fillStyle = `rgba(${Math.random() > 0.5 ? '120,90,70' : '10,6,4'},${rand(0.1, 0.3)})`;
          c.fillRect(x, y, rand(1, 5), rand(1, 5));
          b.fillStyle = gray(Math.floor(rand(140, 230)));
          b.fillRect(x, y, 2, 2);
        }
      }
    }
  }, { repeat: [repeat, repeat] });
}

/**
 * Engraved brass plate, mapped with planar uv (centre = 0.5, 0.5):
 * concentric rings, a band of engraved petals, tarnish and hammer marks.
 */
export function brassPlateMaps() {
  return texturePair(1024, 1024, (c, b, w) => {
    const C = w / 2;
    c.fillStyle = '#c9a04c';
    c.fillRect(0, 0, w, w);
    b.fillStyle = gray(128);
    b.fillRect(0, 0, w, w);
    for (let k = 0; k < 90; k++) blob(c, rand(0, w), rand(0, w), rand(20, 90), `rgba(110,74,24,${rand(0.08, 0.25)})`);
    for (let k = 0; k < 60; k++) blob(c, rand(0, w), rand(0, w), rand(20, 70), `rgba(240,210,130,${rand(0.08, 0.2)})`);
    for (let k = 0; k < 500; k++) {
      const x = rand(0, w);
      const y = rand(0, w);
      const r = rand(5, 13);
      blob(b, x, y, r, gray(90, 0.35));
    }
    const ring = (f, lw = 2) => {
      c.strokeStyle = 'rgba(70,44,12,0.75)';
      b.strokeStyle = gray(20);
      c.lineWidth = b.lineWidth = lw;
      for (const ctx of [c, b]) {
        ctx.beginPath();
        ctx.arc(C, C, f * C, 0, Math.PI * 2);
        ctx.stroke();
      }
    };
    [0.12, 0.14, 0.36, 0.38, 0.62, 0.64, 0.8, 0.82].forEach((f) => ring(f));
    // engraved petals between the rings
    const petals = (r0, r1, n) => {
      c.strokeStyle = 'rgba(80,50,14,0.7)';
      b.strokeStyle = gray(35);
      c.lineWidth = b.lineWidth = 1.6;
      for (let k = 0; k < n; k++) {
        const a = (k / n) * Math.PI * 2;
        const da = (Math.PI / n) * 0.8;
        for (const ctx of [c, b]) {
          ctx.beginPath();
          ctx.moveTo(C + Math.cos(a) * r0 * C, C + Math.sin(a) * r0 * C);
          ctx.quadraticCurveTo(C + Math.cos(a - da) * r1 * C, C + Math.sin(a - da) * r1 * C, C + Math.cos(a) * r1 * C, C + Math.sin(a) * r1 * C);
          ctx.quadraticCurveTo(C + Math.cos(a + da) * r1 * C, C + Math.sin(a + da) * r1 * C, C + Math.cos(a) * r0 * C, C + Math.sin(a) * r0 * C);
          ctx.stroke();
        }
      }
    };
    petals(0.39, 0.6, 24);
    petals(0.15, 0.34, 10);
    // fine polishing marks
    for (let k = 0; k < 300; k++) {
      const r = rand(0.05, 1) * C;
      const a0 = rand(0, Math.PI * 2);
      c.strokeStyle = `rgba(255,236,180,${rand(0.05, 0.15)})`;
      c.lineWidth = 1;
      c.beginPath();
      c.arc(C, C, r, a0, a0 + rand(0.1, 0.6));
      c.stroke();
    }
  });
}

/** Hammered-metal dimples (bump only). */
export function hammeredBump(repeat = [3, 2]) {
  return singleTexture(256, 256, (c, w, h) => {
    c.fillStyle = gray(128);
    c.fillRect(0, 0, w, h);
    for (let k = 0; k < 220; k++) {
      const x = Math.random() * w;
      const y = Math.random() * h;
      const r = rand(6, 14);
      blob(c, x, y, r, gray(70, 0.7));
      blob(c, x - r * 0.3, y - r * 0.3, r * 0.5, gray(200, 0.35));
    }
  }, { srgb: false, repeat });
}

/* ------------------------------------------------------------ cibo */

/**
 * Bread texture. spots = [[u, v, size]] marks the bubbles that get charred
 * (in 0..1 texture space) so that the colour follows the geometry.
 */
export function naanMaps(spots = []) {
  return texturePair(512, 512, (c, b, w, h) => {
    c.fillStyle = '#dcb070';
    c.fillRect(0, 0, w, h);
    b.fillStyle = gray(128);
    b.fillRect(0, 0, w, h);
    // paler dough where it stayed thinner, golden patches where it puffed
    for (let n = 0; n < 40; n++) blob(c, Math.random() * w, Math.random() * h, rand(30, 90), 'rgba(240,214,160,0.35)');
    for (let n = 0; n < 70; n++) blob(c, Math.random() * w, Math.random() * h, rand(25, 80), 'rgba(190,118,48,0.35)');
    // the rim browns more than the centre
    c.save();
    c.translate(w / 2, h * 0.54);
    c.scale(1, h / w);
    const rim = c.createRadialGradient(0, 0, 0, 0, 0, w * 0.5);
    rim.addColorStop(0, 'rgba(160,90,30,0)');
    rim.addColorStop(0.68, 'rgba(160,90,30,0)');
    rim.addColorStop(0.86, 'rgba(160,88,30,0.6)');
    rim.addColorStop(1, 'rgba(110,56,18,0.85)');
    c.fillStyle = rim;
    c.fillRect(-w, -w, w * 2, w * 2);
    c.restore();
    // "leopard" charring: irregular clusters on the bubbles, small ones elsewhere
    const char = (x, y, r, k) => {
      blob(c, x, y, r * 1.9, 'rgba(176,100,36,0.55)');
      for (let i = 0; i < k; i++) {
        const px = x + rand(-r, r) * 0.7;
        const py = y + rand(-r, r) * 0.7;
        const pr = r * rand(0.25, 0.7);
        blob(c, px, py, pr * 1.5, 'rgba(110,52,16,0.7)');
        c.fillStyle = `rgba(${Math.floor(rand(25, 55))},${Math.floor(rand(12, 24))},6,${rand(0.75, 0.95)})`;
        c.beginPath();
        for (let t = 0; t <= 10; t++) {
          const a = (t / 10) * Math.PI * 2;
          const rr = pr * rand(0.55, 1);
          const qx = px + Math.cos(a) * rr;
          const qy = py + Math.sin(a) * rr * rand(0.6, 1);
          if (t) c.lineTo(qx, qy);
          else c.moveTo(qx, qy);
        }
        c.fill();
        b.fillStyle = gray(70, 0.5);
        b.beginPath();
        b.arc(px, py, pr * 0.6, 0, Math.PI * 2);
        b.fill();
      }
    };
    for (const [u, v, s] of spots) char(u * w, (1 - v) * h, s * w, Math.floor(rand(3, 7)));
    for (let n = 0; n < 45; n++) char(Math.random() * w, Math.random() * h, rand(3, 8), Math.floor(rand(1, 4)));
    for (let n = 0; n < 2500; n++) {
      const x = Math.random() * w;
      const y = Math.random() * h;
      c.fillStyle = Math.random() > 0.3 ? `rgba(255,246,226,${rand(0.15, 0.5)})` : `rgba(120,70,30,${rand(0.1, 0.3)})`;
      c.fillRect(x, y, rand(1, 2.5), rand(1, 2.5));
      b.fillStyle = gray(Math.floor(rand(60, 220)), 0.6);
      b.fillRect(x, y, 2, 2);
    }
  });
}

/**
 * Sauce / food surface: base colour with mottling, oil spots and specks.
 * layers = [{ color, count, r: [min, max], alpha: [min, max], bump }]
 */
export function foodMaps(base, layers = [], { size = 256 } = {}) {
  return texturePair(size, size, (c, b, w, h) => {
    c.fillStyle = base;
    c.fillRect(0, 0, w, h);
    b.fillStyle = gray(128);
    b.fillRect(0, 0, w, h);
    for (const L of layers) {
      const [r0, r1] = L.r;
      const [a0, a1] = L.alpha || [0.2, 0.5];
      for (let n = 0; n < L.count; n++) {
        const x = Math.random() * w;
        const y = Math.random() * h;
        const r = rand(r0, r1);
        const a = rand(a0, a1);
        if (L.hard) {
          c.fillStyle = L.color.replace('A', a);
          c.beginPath();
          c.ellipse(x, y, r, r * rand(0.5, 1), rand(0, 3), 0, Math.PI * 2);
          c.fill();
        } else {
          blob(c, x, y, r, L.color.replace('A', a));
        }
        if (L.bump) blob(b, x, y, r, gray(L.bump > 0 ? 220 : 40, Math.abs(L.bump)));
      }
    }
  });
}

export function woodMaps(repeat = [2, 2]) {
  return texturePair(1024, 1024, (c, b, w, h) => {
    c.fillStyle = '#3a2216';
    c.fillRect(0, 0, w, h);
    b.fillStyle = gray(150);
    b.fillRect(0, 0, w, h);
    const planks = 5;
    const ph = h / planks;
    for (let p = 0; p < planks; p++) {
      const y0 = p * ph;
      const l = rand(-12, 12);
      c.fillStyle = `rgb(${62 + l},${36 + l * 0.6},${22 + l * 0.4})`;
      c.fillRect(0, y0, w, ph);
      const phase = rand(0, 10);
      for (let k = 0; k < 140; k++) {
        const yy = y0 + rand(0, ph);
        const amp = rand(1, 6);
        const freq = rand(0.004, 0.012);
        const dark = Math.random() > 0.45;
        c.strokeStyle = dark ? `rgba(20,10,5,${rand(0.1, 0.35)})` : `rgba(140,90,55,${rand(0.06, 0.18)})`;
        c.lineWidth = rand(0.6, 2.4);
        b.strokeStyle = gray(dark ? 90 : 180, 0.5);
        b.lineWidth = c.lineWidth;
        for (const ctx of [c, b]) {
          ctx.beginPath();
          for (let x = 0; x <= w; x += 16) {
            const y = yy + Math.sin(x * freq + phase + k * 0.3) * amp;
            if (x) ctx.lineTo(x, y);
            else ctx.moveTo(x, y);
          }
          ctx.stroke();
        }
      }
      // knot
      if (Math.random() > 0.4) {
        const kx = rand(0, w);
        const ky = y0 + rand(ph * 0.3, ph * 0.7);
        for (let r = 4; r < 34; r += 4) {
          c.strokeStyle = `rgba(25,12,6,${0.35 - r / 140})`;
          c.lineWidth = 1.5;
          c.beginPath();
          c.ellipse(kx, ky, r * 2.4, r * 0.7, 0, 0, Math.PI * 2);
          c.stroke();
        }
      }
      // seam
      c.fillStyle = 'rgba(8,4,2,0.9)';
      c.fillRect(0, y0, w, 3);
      b.fillStyle = gray(0);
      b.fillRect(0, y0, w, 4);
    }
  }, { repeat });
}

/** Radial soft shadow used as contact occlusion under objects. */
let _ao;
export function aoTexture() {
  if (_ao) return _ao;
  _ao = singleTexture(128, 128, (c, w) => {
    const g = c.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    g.addColorStop(0, 'rgba(0,0,0,1)');
    g.addColorStop(0.55, 'rgba(0,0,0,0.75)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, w, w);
  });
  return _ao;
}

export function aoDecal(radius, opacity = 0.6) {
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(radius * 2, radius * 2),
    new THREE.MeshBasicMaterial({ map: aoTexture(), transparent: true, opacity, depthWrite: false })
  );
  m.rotation.x = -Math.PI / 2;
  m.renderOrder = 1;
  return m;
}

/* ------------------------------------------------------------ handi (pentola di rame) */

/**
 * Copper body of a lathe: hand-hammered facets, spinning rings, warm patina,
 * a little soot towards the base. ys[i] = height of the i-th profile point (v = i / (n-1)).
 * Returns { map, bump, rough }.
 */
export function copperMaps(ys, { soot = 0.22 } = {}) {
  const W = 1024;
  const H = 512;
  const n = ys.length - 1;
  const rowY = (row) => ys[Math.round((1 - row / H) * n)]; // canvas top = rim
  const mk = () => canvas(W, H);
  const [cc, bc, rc] = [mk(), mk(), mk()];
  const c = cc.getContext('2d');
  const b = bc.getContext('2d');
  const r = rc.getContext('2d');
  // base copper, with slow tonal variation around the pot
  const base = c.createLinearGradient(0, 0, W, 0);
  ['#c4693c', '#d27a4a', '#b9603a', '#cf7445', '#c06540', '#c4693c'].forEach((col, k, a) => base.addColorStop(k / (a.length - 1), col));
  c.fillStyle = base;
  c.fillRect(0, 0, W, H);
  b.fillStyle = gray(128);
  b.fillRect(0, 0, W, H);
  r.fillStyle = gray(80); // roughness ≈ 0.31
  r.fillRect(0, 0, W, H);
  // lathe-spun rings: thin horizontal lines in colour, bump and roughness
  for (let y = 0; y < H; y += rand(1, 3)) {
    const k = rand(-1, 1);
    c.fillStyle = k > 0 ? `rgba(255,190,140,${0.05 * k})` : `rgba(80,30,10,${-0.06 * k})`;
    c.fillRect(0, y, W, 1);
    b.fillStyle = gray(k > 0 ? 150 : 110, 0.25);
    b.fillRect(0, y, W, 1);
  }
  // hammer marks: overlapping round dents, elongated to compensate the uv aspect
  const dent = tiled(W, (x, y, rr) => {
    const g = b.createRadialGradient(x, y, 0, x, y, rr);
    // soft, shallow facet: deepest off-centre, no hard rim (overlaps make the ridges)
    g.addColorStop(0, gray(rand(60, 85), 0.75));
    g.addColorStop(0.55, gray(105, 0.4));
    g.addColorStop(1, gray(128, 0));
    b.save();
    b.translate(x, y);
    b.rotate(rand(-0.4, 0.4));
    b.scale(rand(0.5, 0.75), rand(0.85, 1.15));
    b.translate(-x, -y);
    b.fillStyle = g;
    b.fillRect(x - rr, y - rr, rr * 2, rr * 2);
    b.restore();
    // each facet catches the light slightly differently
    blob(c, x, y, rr * 0.8, Math.random() < 0.5 ? 'rgba(255,200,150,0.05)' : 'rgba(110,45,20,0.05)');
  });
  for (let k = 0; k < 3400; k++) dent(rand(0, W), rand(0, H), rand(6, 14));
  // patina: darker, rougher oxidised clouds, denser near the base and in a ring under the shoulder
  const cloud = tiled(W, (x, y, rr, a) => {
    blob(c, x, y, rr, `rgba(92,38,18,${a})`);
    blob(r, x, y, rr, gray(150, a * 1.2));
  });
  for (let k = 0; k < 160; k++) {
    const y = rand(0, H);
    const low = rowY(y) < 0.45 ? 1.6 : 1;
    cloud(rand(0, W), y, rand(20, 70), rand(0.05, 0.14) * low);
  }
  // bright rubbed spots where hands and cloths polish it
  const rub = tiled(W, (x, y, rr) => {
    blob(c, x, y, rr, 'rgba(255,170,120,0.12)');
    blob(r, x, y, rr, gray(40, 0.5));
  });
  for (let k = 0; k < 40; k++) rub(rand(0, W), rand(H * 0.15, H * 0.7), rand(25, 60));
  // soot and heat tint at the bottom (it is cooked on a flame)
  for (let y = 0; y < H; y++) {
    const yy = rowY(y);
    if (yy < soot) {
      const t = 1 - yy / soot;
      c.fillStyle = `rgba(40,16,8,${0.5 * t * t})`;
      c.fillRect(0, y, W, 1);
      r.fillStyle = gray(200, 0.6 * t);
      r.fillRect(0, y, W, 1);
    } else if (yy < soot + 0.12) {
      // iridescent heat bloom just above the soot
      const t = 1 - (yy - soot) / 0.12;
      c.fillStyle = `rgba(120,60,110,${0.08 * t})`;
      c.fillRect(0, y, W, 1);
    }
  }
  return {
    map: wrap(cc),
    bump: wrap(bc, { srgb: false }),
    rough: wrap(rc, { srgb: false }),
  };
}

/** Tin lining (kalai) of the inside: silvery, smeared, a little stained by the food near the rim. */
export function tinMaps() {
  return texturePair(512, 256, (c, b, w, h) => {
    c.fillStyle = '#c9c3b8';
    c.fillRect(0, 0, w, h);
    b.fillStyle = gray(128);
    b.fillRect(0, 0, w, h);
    const smear = tiled(w, (x, y, rr, col) => blob(c, x, y, rr, col));
    for (let k = 0; k < 120; k++) smear(rand(0, w), rand(0, h), rand(10, 40), Math.random() < 0.5 ? 'rgba(255,250,240,0.12)' : 'rgba(90,80,70,0.1)');
    for (let y = 0; y < h; y += rand(1, 4)) {
      c.fillStyle = `rgba(255,255,255,${rand(0, 0.06)})`;
      c.fillRect(0, y, w, 1);
    }
    // food stains in the lower part (canvas bottom = rice level)
    for (let k = 0; k < 90; k++) {
      const y = h - rand(0, h * 0.45) ** 1;
      smear(rand(0, w), y, rand(4, 16), `rgba(170,110,40,${rand(0.1, 0.3)})`);
    }
  });
}

/** Brass band with an engraved running vine between two borders. u = around, v = across the band. */
export function engravedBandMaps(repeatU = 10) {
  return texturePair(512, 64, (c, b, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#b8862e');
    g.addColorStop(0.5, '#e0b456');
    g.addColorStop(1, '#a87628');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    b.fillStyle = gray(150);
    b.fillRect(0, 0, w, h);
    const cut = (draw) => {
      for (const [ctx, style, lw] of [[c, 'rgba(70,40,10,0.75)', 2], [b, gray(40), 2.4]]) {
        ctx.strokeStyle = style;
        ctx.fillStyle = style;
        ctx.lineWidth = lw;
        ctx.beginPath();
        draw(ctx);
        ctx.stroke();
      }
    };
    // borders
    cut((x) => { x.moveTo(0, 9); x.lineTo(w, 9); x.moveTo(0, h - 9); x.lineTo(w, h - 9); });
    // raised beads at the edges
    b.fillStyle = gray(230);
    b.fillRect(0, 0, w, 4);
    b.fillRect(0, h - 4, w, 4);
    // vine: a sine stem with leaves and dots, 4 periods across the tile
    const P = w / 4;
    cut((x) => {
      for (let px = 0; px <= w; px += 2) {
        const y = h / 2 + Math.sin((px / P) * Math.PI * 2) * 11;
        px ? x.lineTo(px, y) : x.moveTo(px, y);
      }
    });
    for (let k = 0; k < 8; k++) {
      const px = (k + 0.25) * (P / 2);
      const up = k % 2 === 0;
      const y = h / 2 + (up ? -11 : 11);
      cut((x) => {
        x.moveTo(px, y);
        x.quadraticCurveTo(px + 10, y + (up ? 12 : -12), px + 20, y + (up ? 4 : -4));
        x.quadraticCurveTo(px + 9, y + (up ? 2 : -2), px, y);
      });
      for (const [ctx, style] of [[c, 'rgba(70,40,10,0.7)'], [b, gray(50)]]) {
        ctx.fillStyle = style;
        ctx.beginPath();
        ctx.arc(px + P / 4, h / 2 + (up ? 13 : -13), 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }, { repeat: [repeatU, 1] });
}

/** Tightly packed basmati, painted: used under the 3D grains so the gaps read as more rice. */
export function riceBaseMaps(repeat = [3, 1.5]) {
  return texturePair(512, 256, (c, b, w, h) => {
    c.fillStyle = '#c9b48a';
    c.fillRect(0, 0, w, h);
    b.fillStyle = 'rgb(70,70,70)';
    b.fillRect(0, 0, w, h);
    for (let k = 0; k < 140; k++) {
      // saffron / masala patches, as in layered biryani
      const col = Math.random() < 0.6 ? '236,160,52' : '214,112,40';
      blob(c, rand(0, w), rand(0, h), rand(10, 34), `rgba(${col},0.55)`);
    }
    for (let k = 0; k < 5200; k++) {
      const x = rand(0, w);
      const y = rand(0, h);
      const len = rand(5, 9);
      const ang = rand(0, Math.PI);
      const shade = Math.random();
      c.strokeStyle = shade < 0.12 ? '#efb24c' : shade < 0.2 ? '#e2c48c' : `rgb(${rand(236, 250) | 0},${rand(228, 242) | 0},${rand(208, 226) | 0})`;
      b.strokeStyle = 'rgb(230,230,230)';
      for (const ctx of [c, b]) {
        ctx.lineWidth = 2.6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(x - (Math.cos(ang) * len) / 2, y - (Math.sin(ang) * len) / 2);
        ctx.lineTo(x + (Math.cos(ang) * len) / 2, y + (Math.sin(ang) * len) / 2);
        ctx.stroke();
      }
    }
  }, { repeat });
}
