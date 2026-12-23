import * as THREE from 'three';
import { ParametricGeometry } from 'three/addons/geometries/ParametricGeometry.js';
import { rand, softDotTexture } from './utils.js';
import { texturePair } from './textures.js';
import { lumpGeometry } from './shapes.js';

const UP = new THREE.Vector3(0, 1, 0);
const V2 = (x, y) => new THREE.Vector2(x, y);

/* ---------------------------------------------------------------- spezie */

const gray = (v, a = 1) => `rgba(${v},${v},${v},${a})`;

/** Lines running along v (canvas vertical): wrinkles, ridges, bark fibres. */
function fibreMaps(base, dark, light, { n = 70, w = 128, h = 256, wave = 4, blots = 0 } = {}) {
  return texturePair(w, h, (c, b) => {
    c.fillStyle = base;
    c.fillRect(0, 0, w, h);
    b.fillStyle = gray(128);
    b.fillRect(0, 0, w, h);
    for (let k = 0; k < blots; k++) {
      const x = Math.random() * w;
      const y = Math.random() * h;
      const r = rand(8, 30);
      const g = c.createRadialGradient(x, y, 0, x, y, r);
      const col = Math.random() > 0.5 ? dark : light;
      g.addColorStop(0, col.replace('A', 0.35));
      g.addColorStop(1, col.replace('A', 0));
      c.fillStyle = g;
      c.fillRect(x - r, y - r, r * 2, r * 2);
    }
    for (let k = 0; k < n; k++) {
      const x0 = Math.random() * w;
      const isDark = Math.random() > 0.4;
      const y0 = rand(-h * 0.2, h * 0.6);
      const len = rand(h * 0.3, h * 1.2);
      const ph = rand(0, 6);
      const lw = rand(0.6, 2.5);
      c.strokeStyle = (isDark ? dark : light).replace('A', rand(0.25, 0.7));
      b.strokeStyle = gray(isDark ? 50 : 210, 0.7);
      c.lineWidth = b.lineWidth = lw;
      for (const ctx of [c, b]) {
        ctx.beginPath();
        for (let y = y0; y < y0 + len; y += 8) {
          const x = x0 + Math.sin(y * 0.05 + ph) * wave;
          if (y === y0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
    }
  }, { repeat: [1, 1] });
}

/** Fine grain / speckle for woody or seedy surfaces. */
function grainMaps(base, dark, light, n = 1600) {
  return texturePair(128, 128, (c, b, w, h) => {
    c.fillStyle = base;
    c.fillRect(0, 0, w, h);
    b.fillStyle = gray(128);
    b.fillRect(0, 0, w, h);
    for (let k = 0; k < n; k++) {
      const x = Math.random() * w;
      const y = Math.random() * h;
      const s = rand(0.6, 2.6);
      const d = Math.random() > 0.5;
      c.fillStyle = (d ? dark : light).replace('A', rand(0.2, 0.6));
      c.fillRect(x, y, s, s);
      b.fillStyle = gray(d ? 40 : 220, 0.6);
      b.fillRect(x, y, s, s);
    }
  }, { repeat: [1, 1] });
}

let S;
function shared() {
  if (S) return S;
  const chili = fibreMaps('#7e120c', 'rgba(36,4,2,A)', 'rgba(190,52,32,A)', { n: 90, wave: 6, blots: 20 });
  const bark = fibreMaps('#9a5e34', 'rgba(70,36,16,A)', 'rgba(196,136,90,A)', { n: 80, wave: 1, blots: 14 });
  const barkIn = fibreMaps('#6e3416', 'rgba(40,14,4,A)', 'rgba(150,80,40,A)', { n: 60, wave: 1 });
  const pod = fibreMaps('#90a35a', 'rgba(70,84,36,A)', 'rgba(196,206,140,A)', { n: 40, w: 64, h: 128, wave: 1 });
  const anise = grainMaps('#4a2814', 'rgba(22,10,4,A)', 'rgba(120,72,40,A)');
  const pepper = grainMaps('#2a1d15', 'rgba(8,5,3,A)', 'rgba(90,70,56,A)', 2200);
  const clove = grainMaps('#5a2c16', 'rgba(24,10,4,A)', 'rgba(130,70,40,A)');
  const cori = fibreMaps('#c4a272', 'rgba(110,80,40,A)', 'rgba(220,190,140,A)', { n: 30, w: 64, h: 64, wave: 0.5 });
  const skin = texturePair(128, 256, (c, b, w, h) => {
    c.fillStyle = '#946032';
    c.fillRect(0, 0, w, h);
    b.fillStyle = gray(150);
    b.fillRect(0, 0, w, h);
    for (let y = rand(10, 30); y < h; y += rand(26, 60)) {
      // irregular, broken growth rings
      for (let x = 0; x < w; x += rand(8, 30)) {
        const len = rand(6, 30);
        const yy = y + rand(-2, 2);
        c.fillStyle = `rgba(80,46,20,${rand(0.2, 0.5)})`;
        c.fillRect(x, yy, len, rand(1, 2));
        b.fillStyle = gray(95, 0.7);
        b.fillRect(x, yy, len, 2);
      }
    }
    for (let k = 0; k < 800; k++) {
      c.fillStyle = Math.random() > 0.5 ? `rgba(60,30,10,${rand(0.1, 0.3)})` : `rgba(220,150,70,${rand(0.1, 0.3)})`;
      c.fillRect(Math.random() * w, Math.random() * h, rand(1, 3), rand(1, 2));
    }
  }, { repeat: [1, 1] });
  const leaf = texturePair(128, 256, (c, b, w, h) => {
    c.fillStyle = '#76803f';
    c.fillRect(0, 0, w, h);
    b.fillStyle = gray(128);
    b.fillRect(0, 0, w, h);
    for (let k = 0; k < 25; k++) {
      const x = Math.random() * w;
      const y = Math.random() * h;
      const r = rand(10, 30);
      const g = c.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, Math.random() > 0.5 ? 'rgba(90,100,44,0.5)' : 'rgba(150,140,80,0.4)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = g;
      c.fillRect(x - r, y - r, r * 2, r * 2);
    }
    // midrib and side veins
    c.strokeStyle = 'rgba(200,196,130,0.85)';
    b.strokeStyle = gray(220);
    c.lineWidth = b.lineWidth = 2.5;
    for (const ctx of [c, b]) {
      ctx.beginPath();
      ctx.moveTo(w / 2, 0);
      ctx.lineTo(w / 2, h);
      ctx.stroke();
    }
    c.lineWidth = b.lineWidth = 1;
    c.strokeStyle = 'rgba(180,180,110,0.5)';
    b.strokeStyle = gray(190);
    for (let y = 14; y < h - 10; y += 14) {
      for (const ctx of [c, b]) {
        for (const s of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(w / 2, y);
          ctx.quadraticCurveTo(w / 2 + s * w * 0.25, y - 10, w / 2 + s * w * 0.48, y - 24);
          ctx.stroke();
        }
      }
    }
    // dry brown edges
    const g = c.createLinearGradient(0, 0, w, 0);
    g.addColorStop(0, 'rgba(110,80,40,0.6)');
    g.addColorStop(0.18, 'rgba(110,80,40,0)');
    g.addColorStop(0.82, 'rgba(110,80,40,0)');
    g.addColorStop(1, 'rgba(110,80,40,0.6)');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
  }, { repeat: [1, 1] });
  // ShapeGeometry uv = raw shape coords: map the leaf (x ±0.085, y ±0.32) to 0..1
  for (const t of [leaf.map, leaf.bump]) {
    t.repeat.set(1 / 0.17, 1 / 0.64);
    t.offset.set(0.5, 0.5);
  }

  const std = (o) => new THREE.MeshStandardMaterial(o);
  const phys = (o) => new THREE.MeshPhysicalMaterial(o);
  S = {
    chili: phys({ map: chili.map, bumpMap: chili.bump, bumpScale: 3, roughness: 0.42, clearcoat: 0.5, clearcoatRoughness: 0.35 }),
    calyx: std({ color: 0x5d5a2a, roughness: 0.8 }),
    anise: std({ map: anise.map, bumpMap: anise.bump, bumpScale: 2.5, roughness: 0.9 }),
    aniseSeed: phys({ color: 0x6e3c1a, roughness: 0.3, clearcoat: 0.8, clearcoatRoughness: 0.2 }),
    pod: std({ map: pod.map, bumpMap: pod.bump, bumpScale: 1.5, roughness: 0.75 }),
    bark: std({ map: bark.map, bumpMap: bark.bump, bumpScale: 3, roughness: 0.92, side: THREE.DoubleSide }),
    barkIn: std({ map: barkIn.map, bumpMap: barkIn.bump, bumpScale: 2, roughness: 0.85, side: THREE.DoubleSide }),
    clove: std({ map: clove.map, bumpMap: clove.bump, bumpScale: 2, roughness: 0.85 }),
    pepper: std({ map: pepper.map, bumpMap: pepper.bump, bumpScale: 4, roughness: 0.85 }),
    leaf: std({ map: leaf.map, bumpMap: leaf.bump, bumpScale: 1.5, roughness: 0.75, side: THREE.DoubleSide }),
    cori: std({ map: cori.map, bumpMap: cori.bump, bumpScale: 1.5, roughness: 0.8 }),
    turmeric: std({ map: skin.map, bumpMap: skin.bump, bumpScale: 1.2, roughness: 0.85 }),
    geo: {},
  };
  return S;
}

/** Lathe with a radial modulation (ridges) — used for pods and seeds. */
function ribbedLathe(points, segs, ribs, depth) {
  const g = new THREE.LatheGeometry(points.map(([x, y]) => V2(x, y)), segs);
  const pos = g.attributes.position;
  for (let n = 0; n < pos.count; n++) {
    const x = pos.getX(n);
    const z = pos.getZ(n);
    const a = Math.atan2(z, x);
    const d = 1 + depth * Math.cos(a * ribs);
    pos.setX(n, x * d);
    pos.setZ(n, z * d);
  }
  g.computeVertexNormals();
  return g;
}

/** Dried red chilli: wrinkled, slightly flattened and curved. */
export function makeChiliGeometry() {
  const pts = [
    [0.002, 0], [0.018, 0.04], [0.04, 0.16], [0.062, 0.36], [0.078, 0.58], [0.084, 0.76], [0.074, 0.86], [0.04, 0.905], [0.002, 0.915],
  ].map(([x, y]) => V2(x, y));
  const g = new THREE.LatheGeometry(pts, 28);
  const pos = g.attributes.position;
  const s = rand(0, 6);
  for (let n = 0; n < pos.count; n++) {
    let x = pos.getX(n);
    const y = pos.getY(n);
    let z = pos.getZ(n);
    const a = Math.atan2(z, x);
    // creases running along the pod
    const w = 1 + 0.07 * Math.sin(a * 7 + y * 6 + s) + 0.04 * Math.sin(a * 13 - y * 11);
    x *= w;
    z *= w * 0.72; // flattened, as dried chillies are
    const k = 1 - y / 0.915;
    x += 0.24 * k * k; // curve towards the tip
    pos.setXYZ(n, x, y, z);
  }
  g.computeVertexNormals();
  g.translate(-0.1, -0.46, 0);
  return g;
}

function chili() {
  const m = shared();
  m.geo.chili ??= [0, 1, 2].map(() => makeChiliGeometry());
  m.geo.calyx ??= ribbedLathe([[0.002, 0.03], [0.07, 0.0], [0.085, -0.025], [0.05, -0.04], [0.002, -0.035]], 20, 5, 0.25);
  const grp = new THREE.Group();
  grp.add(new THREE.Mesh(m.geo.chili[Math.floor(Math.random() * 3)], m.chili));
  const cap = new THREE.Mesh(m.geo.calyx, m.calyx);
  cap.position.set(-0.1, 0.45, 0);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.017, 0.16, 8), m.calyx);
  stem.position.set(-0.09, 0.53, 0);
  stem.rotation.z = -0.3;
  grp.add(cap, stem);
  return grp;
}

/** Star anise: 8 woody boat-shaped carpels, each split open on a shiny seed. */
function starAnise() {
  const m = shared();
  if (!m.geo.carpel) {
    const g = new THREE.SphereGeometry(1, 20, 12);
    const pos = g.attributes.position;
    for (let n = 0; n < pos.count; n++) {
      const x = pos.getX(n);
      let y = pos.getY(n);
      let z = pos.getZ(n);
      const t = (x + 1) / 2; // 0 = centre, 1 = tip
      const taper = 1 - 0.45 * t * t;
      if (y > 0) y *= 0.55 + 0.45 * Math.abs(z); // open seam on top
      y *= taper;
      z *= taper * (1 + 0.06 * Math.sin(x * 9));
      pos.setXYZ(n, x * 0.15 + 0.15, y * 0.066, z * 0.06);
    }
    g.computeVertexNormals();
    m.geo.carpel = g;
    m.geo.aniseSeed = new THREE.SphereGeometry(1, 14, 10);
    m.geo.hub = new THREE.CylinderGeometry(0.035, 0.03, 0.06, 12);
  }
  const grp = new THREE.Group();
  const n = Math.random() > 0.3 ? 8 : 7;
  for (let k = 0; k < n; k++) {
    const arm = new THREE.Group();
    arm.rotation.y = (k / n) * Math.PI * 2 + rand(-0.08, 0.08);
    const s = rand(0.85, 1.08);
    const c = new THREE.Mesh(m.geo.carpel, m.anise);
    c.scale.setScalar(s);
    c.rotation.z = rand(-0.08, 0.12);
    arm.add(c);
    const seed = new THREE.Mesh(m.geo.aniseSeed, m.aniseSeed);
    seed.scale.set(0.034 * s, 0.018, 0.016);
    seed.position.set(0.13 * s, 0.026, 0);
    arm.add(seed);
    grp.add(arm);
  }
  grp.add(new THREE.Mesh(m.geo.hub, m.anise));
  grp.scale.setScalar(1.1);
  return grp;
}

/** Green cardamom: pointed pod with three soft ridges. */
function cardamom() {
  const m = shared();
  m.geo.pod ??= ribbedLathe([
    [0.001, -0.1], [0.022, -0.085], [0.045, -0.045], [0.052, 0], [0.048, 0.045], [0.03, 0.085], [0.01, 0.11], [0.004, 0.13],
  ], 24, 3, 0.12);
  const mesh = new THREE.Mesh(m.geo.pod, m.pod);
  mesh.scale.setScalar(1.25);
  return mesh;
}

/** Cinnamon quill: bark rolled into a double scroll, with thickness. */
function cinnamon() {
  const m = shared();
  if (!m.geo.quill) {
    const L = 0.7;
    const sheet = (inset, flip) => new ParametricGeometry((u, v, target) => {
      const ang = u * Math.PI * 2 * 1.45;
      const r = 0.07 - u * 0.032 - inset + 0.002 * Math.sin(v * 40 + u * 7);
      const x = Math.cos(ang) * r * flip;
      const z = Math.sin(ang) * r;
      target.set(x + 0.02 * flip, (v - 0.5) * L, z);
    }, 40, 10);
    m.geo.quill = [sheet(0, 1), sheet(0.006, 1), sheet(0, -1), sheet(0.006, -1)];
  }
  const grp = new THREE.Group();
  m.geo.quill.forEach((g, k) => grp.add(new THREE.Mesh(g, k % 2 ? m.barkIn : m.bark)));
  return grp;
}

/** Clove: tapered stem, four sepals and a round bud. */
function clove() {
  const m = shared();
  if (!m.geo.cloveStem) {
    m.geo.cloveStem = new THREE.CylinderGeometry(0.022, 0.011, 0.24, 6);
    m.geo.sepal = new THREE.ConeGeometry(0.018, 0.06, 6);
    m.geo.bud = lumpGeometry(0.03, { detail: 2, amount: 0.1, stretch: [1, 1, 1] });
  }
  const grp = new THREE.Group();
  grp.add(new THREE.Mesh(m.geo.cloveStem, m.clove));
  for (let k = 0; k < 4; k++) {
    const s = new THREE.Mesh(m.geo.sepal, m.clove);
    const a = (k / 4) * Math.PI * 2;
    s.position.set(Math.cos(a) * 0.022, 0.14, Math.sin(a) * 0.022);
    s.rotation.set(Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5);
    grp.add(s);
  }
  const bud = new THREE.Mesh(m.geo.bud, m.clove);
  bud.position.y = 0.16;
  grp.add(bud);
  return grp;
}

function peppercorns() {
  const m = shared();
  m.geo.pepper ??= [0, 1, 2].map(() => lumpGeometry(0.04, { detail: 2, amount: 0.12, stretch: [1, 1, 1] }));
  const grp = new THREE.Group();
  for (let k = 0; k < 4; k++) {
    const p = new THREE.Mesh(m.geo.pepper[k % 3], m.pepper);
    p.position.set(rand(-0.1, 0.1), rand(-0.1, 0.1), rand(-0.1, 0.1));
    p.rotation.set(rand(0, 6), rand(0, 6), 0);
    grp.add(p);
  }
  return grp;
}

/** Dried bay leaf: pointed ellipse, gently curled, with a raised midrib. */
function bayLeaf() {
  const m = shared();
  if (!m.geo.leaf) {
    const s = new THREE.Shape();
    s.moveTo(0, -0.32);
    s.bezierCurveTo(0.1, -0.22, 0.095, 0.12, 0, 0.32);
    s.bezierCurveTo(-0.095, 0.12, -0.1, -0.22, 0, -0.32);
    const g = new THREE.ShapeGeometry(s, 24);
    // curl across the width and along the length
    const pos = g.attributes.position;
    for (let n = 0; n < pos.count; n++) {
      const x = pos.getX(n);
      const y = pos.getY(n);
      pos.setZ(n, 1.6 * x * x - 0.25 * y * y + 0.01 * Math.sin(y * 30));
    }
    g.computeVertexNormals();
    m.geo.leaf = g;
    m.geo.rib = new THREE.CylinderGeometry(0.0035, 0.005, 0.6, 5);
  }
  const grp = new THREE.Group();
  grp.add(new THREE.Mesh(m.geo.leaf, m.leaf));
  const rib = new THREE.Mesh(m.geo.rib, m.leaf);
  rib.position.z = 0.002;
  grp.add(rib);
  return grp;
}

function coriander() {
  const m = shared();
  m.geo.cori ??= ribbedLathe([
    [0.001, -0.045], [0.025, -0.038], [0.042, -0.018], [0.045, 0], [0.042, 0.02], [0.026, 0.038], [0.006, 0.046], [0.003, 0.054],
  ], 24, 12, 0.018);
  const grp = new THREE.Group();
  for (let k = 0; k < 4; k++) {
    const p = new THREE.Mesh(m.geo.cori, m.cori);
    p.position.set(rand(-0.09, 0.09), rand(-0.09, 0.09), rand(-0.09, 0.09));
    p.rotation.set(rand(0, 6), rand(0, 6), 0);
    grp.add(p);
  }
  return grp;
}

/** Turmeric rhizome: knobbly finger with growth rings and a side shoot. */
function turmericRoot() {
  const m = shared();
  m.geo.rhizome ??= [
    lumpGeometry(0.06, { detail: 3, amount: 0.12, stretch: [1, 3.4, 0.9] }),
    lumpGeometry(0.045, { detail: 2, amount: 0.15, stretch: [1, 2.2, 0.9] }),
  ];
  const grp = new THREE.Group();
  grp.add(new THREE.Mesh(m.geo.rhizome[0], m.turmeric));
  const side = new THREE.Mesh(m.geo.rhizome[1], m.turmeric);
  side.position.set(0.05, 0.05, 0);
  side.rotation.z = -0.9;
  grp.add(side);
  return grp;
}

const MAKERS = { chili, starAnise, cardamom, cinnamon, clove, peppercorns, bayLeaf, coriander, turmericRoot };
const WEIGHTS = [
  ['chili', 18], ['starAnise', 15], ['cardamom', 14], ['cinnamon', 12], ['clove', 11],
  ['peppercorns', 9], ['bayLeaf', 10], ['coriander', 6], ['turmericRoot', 5],
];

export function makeSpice(type) {
  if (!type) {
    let r = Math.random() * WEIGHTS.reduce((s, [, w]) => s + w, 0);
    for (const [k, w] of WEIGHTS) {
      if ((r -= w) <= 0) {
        type = k;
        break;
      }
    }
  }
  const obj = MAKERS[type || 'chili']();
  obj.traverse((o) => {
    if (o.isMesh) o.castShadow = true;
  });
  return obj;
}


/** Floating spices orbiting around a point. */
export function createSpiceOrbit(parent, { count, rMin, rMax, yMin, yMax, scale = [0.9, 1.4] }) {
  const items = [];
  for (let k = 0; k < count; k++) {
    const obj = makeSpice();
    obj.scale.setScalar(rand(scale[0], scale[1]));
    obj.rotation.set(rand(0, 6), rand(0, 6), rand(0, 6));
    parent.add(obj);
    items.push({
      obj,
      r: rand(rMin, rMax),
      a0: rand(0, Math.PI * 2),
      y: rand(yMin, yMax),
      speed: rand(0.03, 0.09) * (Math.random() < 0.8 ? 1 : -1),
      amp: rand(0.05, 0.22),
      bob: rand(0.4, 1.0),
      ph: rand(0, 6),
      rv: new THREE.Vector3(rand(-0.5, 0.5), rand(-0.5, 0.5), rand(-0.5, 0.5)),
    });
  }
  return {
    update(adt, t) {
      for (const s of items) {
        const a = s.a0 + s.speed * t;
        s.obj.position.set(Math.cos(a) * s.r, s.y + Math.sin(t * s.bob + s.ph) * s.amp, Math.sin(a) * s.r);
        s.obj.rotation.x += s.rv.x * adt;
        s.obj.rotation.y += s.rv.y * adt;
        s.obj.rotation.z += s.rv.z * adt;
      }
    },
  };
}

/* ---------------------------------------------------------------- vapore */

export function createSteam(parent, {
  count = 8, origin = new THREE.Vector3(), spread = 0.25, height = 1.4,
  size = [0.25, 0.9], color = 0xffffff, opacity = 0.14, speed = 0.35,
} = {}) {
  const tex = softDotTexture();
  const items = [];
  const reset = (it, initial) => {
    it.life = (height / speed) * rand(0.8, 1.2);
    it.age = initial ? Math.random() * it.life : 0;
    it.ox = rand(-spread, spread);
    it.oz = rand(-spread, spread);
    it.drift = rand(-0.15, 0.15);
    it.ph = rand(0, 6);
  };
  for (let k = 0; k < count; k++) {
    const mat = new THREE.SpriteMaterial({ map: tex, color, transparent: true, opacity: 0, depthWrite: false });
    const s = new THREE.Sprite(mat);
    parent.add(s);
    const it = { s };
    reset(it, true);
    items.push(it);
  }
  return {
    update(adt, t) {
      for (const it of items) {
        it.age += adt;
        if (it.age > it.life) reset(it, false);
        const k = it.age / it.life;
        it.s.position.set(
          origin.x + it.ox + Math.sin(t * 0.9 + it.ph) * 0.12 * k + it.drift * k * height,
          origin.y + k * height,
          origin.z + it.oz
        );
        const sc = size[0] + (size[1] - size[0]) * k;
        it.s.scale.set(sc, sc, 1);
        it.s.material.opacity = Math.sin(Math.PI * k) * opacity;
      }
    },
  };
}

/* ---------------------------------------------------------------- riso */

const BIRYANI_COLORS = [
  [0xf6f0e2, 55], [0xf2b33c, 24], [0xe2782c, 12], [0xcf9450, 9],
];

/** Instanced rice grains. sample() must return { pos, normal } in local space. */
export function riceGrains(count, sample, colors = BIRYANI_COLORS) {
  const geo = new THREE.CapsuleGeometry(0.016, 0.07, 2, 6);
  const mat = new THREE.MeshStandardMaterial({ roughness: 0.5 });
  const mesh = new THREE.InstancedMesh(geo, mat, count);
  const dummy = new THREE.Object3D();
  const c = new THREE.Color();
  const tangent = new THREE.Vector3();
  // colors: weighted list [[hex, weight]] or a function (pos) => hex
  const byPos = typeof colors === 'function';
  const total = byPos ? 0 : colors.reduce((s, [, w]) => s + w, 0);
  for (let k = 0; k < count; k++) {
    const { pos, normal } = sample();
    dummy.position.copy(pos);
    tangent.set(rand(-1, 1), rand(-1, 1), rand(-1, 1)).cross(normal).normalize();
    dummy.quaternion.setFromUnitVectors(UP, tangent);
    const len = rand(0.8, 1.15);
    dummy.scale.set(rand(0.85, 1.1), len, rand(0.85, 1.1));
    dummy.updateMatrix();
    mesh.setMatrixAt(k, dummy.matrix);
    if (byPos) {
      c.setHex(colors(pos));
    } else {
      let r = Math.random() * total;
      for (const [hex, w] of colors) {
        if ((r -= w) <= 0) {
          c.setHex(hex);
          break;
        }
      }
    }
    mesh.setColorAt(k, c);
  }
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.castShadow = true;
  return mesh;
}

/** Random point on the upper half of an ellipsoid (sx, sy, sz). */
export function ellipsoidSampler(sx, sy, sz, minY = 0.05) {
  return () => {
    const cosT = rand(minY, 1);
    const sinT = Math.sqrt(1 - cosT * cosT);
    const phi = rand(0, Math.PI * 2);
    const pos = new THREE.Vector3(sx * sinT * Math.cos(phi), sy * cosT, sz * sinT * Math.sin(phi));
    const normal = new THREE.Vector3(pos.x / (sx * sx), pos.y / (sy * sy), pos.z / (sz * sz)).normalize();
    pos.addScaledVector(normal, 0.01);
    return { pos, normal };
  };
}

export function leafGeometry(len = 0.12, wid = 0.06) {
  const s = new THREE.Shape();
  s.moveTo(0, -len / 2);
  s.quadraticCurveTo(wid, 0, 0, len / 2);
  s.quadraticCurveTo(-wid, 0, 0, -len / 2);
  return new THREE.ShapeGeometry(s, 6);
}
