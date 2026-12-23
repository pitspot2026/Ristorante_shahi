import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { MeshSurfaceSampler } from 'three/addons/math/MeshSurfaceSampler.js';
import {
  makeRenderer, canvasTexture, createLoop, studioEnv, rand, LOW,
} from './utils.js';
import {
  createSteam, riceGrains, leafGeometry, makeChiliGeometry, makeSpice,
} from './props.js';
import {
  foodMaps, naanMaps, woodMaps, aoDecal, texturePair,
} from './textures.js';
import { naanGeometry, lumpGeometry } from './shapes.js';

const PLATE_TOP = 0.02;
const BOWL_R = 2.25;

/* ------------------------------------------------------------ textures */

function ringsTexture() {
  return canvasTexture(512, 512, (ctx, w) => {
    ctx.fillStyle = 'rgb(62,62,62)';
    ctx.fillRect(0, 0, w, w);
    ctx.lineWidth = 1.5;
    for (let r = 2; r < w / 2; r += 2) {
      const v = Math.floor(rand(52, 74));
      ctx.strokeStyle = `rgb(${v},${v},${v})`;
      ctx.beginPath();
      ctx.arc(w / 2, w / 2, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    // light scratches and fingerprints of use
    for (let k = 0; k < 60; k++) {
      const v = Math.floor(rand(72, 92));
      ctx.strokeStyle = `rgba(${v},${v},${v},0.35)`;
      ctx.lineWidth = rand(0.5, 1.2);
      const x = rand(0, w);
      const y = rand(0, w);
      const a = rand(0, Math.PI * 2);
      const l = rand(6, 40);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
      ctx.stroke();
    }
  }, { srgb: false });
}

/* Sauce surfaces: colour mottling, oil droplets and ground spices. */
const SAUCES = {
  tikka: () => foodMaps('#c2561f', [
    { color: 'rgba(140,40,8,A)', count: 34, r: [10, 40], alpha: [0.2, 0.4] },
    { color: 'rgba(240,160,100,A)', count: 44, r: [8, 30], alpha: [0.2, 0.45], bump: 0.3 },
    { color: 'rgba(250,236,214,A)', count: 6, r: [6, 18], alpha: [0.3, 0.6] },
    { color: 'rgba(236,104,18,A)', count: 90, r: [1.5, 5], alpha: [0.5, 0.95], hard: true, bump: 0.5 },
    { color: 'rgba(60,18,4,A)', count: 320, r: [0.5, 1.4], alpha: [0.4, 0.8], hard: true },
  ]),
  palak: () => texturePair(512, 512, (c, b, w) => {
    const C = w / 2;
    c.fillStyle = '#2f5119';
    c.fillRect(0, 0, w, w);
    b.fillStyle = 'rgb(128,128,128)';
    b.fillRect(0, 0, w, w);
    const blob = (ctx, x, y, r, col) => {
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, col);
      g.addColorStop(1, col.replace(/[\d.]+\)$/, '0)'));
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    };
    // tonal variation of the purée
    for (let k = 0; k < 60; k++) blob(c, rand(0, w), rand(0, w), rand(20, 70), `rgba(${rand(60, 90) | 0},${rand(100, 130) | 0},34,0.3)`);
    for (let k = 0; k < 50; k++) blob(c, rand(0, w), rand(0, w), rand(15, 50), 'rgba(16,34,8,0.35)');
    // fine flecks of chopped leaf (light and dark) — the typical texture of palak
    for (let k = 0; k < 5000; k++) {
      const x = rand(0, w);
      const y = rand(0, w);
      const dark = Math.random() > 0.45;
      c.fillStyle = dark ? `rgba(14,30,6,${rand(0.4, 0.8)})` : `rgba(${rand(110, 150) | 0},${rand(150, 180) | 0},60,${rand(0.3, 0.6)})`;
      c.save();
      c.translate(x, y);
      c.rotate(rand(0, 3.14));
      c.fillRect(0, 0, rand(1.5, 5), rand(1, 2.2));
      c.restore();
      b.fillStyle = dark ? 'rgba(60,60,60,0.6)' : 'rgba(210,210,210,0.6)';
      b.fillRect(x, y, 2.5, 2);
    }
    // ghee pooling where the sauce meets the bowl, a few drops inside
    const rim = c.createRadialGradient(C, C, C * 0.72, C, C, C);
    rim.addColorStop(0, 'rgba(196,150,40,0)');
    rim.addColorStop(0.75, 'rgba(196,150,40,0.45)');
    rim.addColorStop(1, 'rgba(176,120,30,0.7)');
    c.fillStyle = rim;
    c.fillRect(0, 0, w, w);
    for (let k = 0; k < 40; k++) {
      const a = rand(0, Math.PI * 2);
      const r = Math.sqrt(Math.random()) * C * 0.9;
      blob(c, C + Math.cos(a) * r, C + Math.sin(a) * r, rand(3, 9), 'rgba(214,170,60,0.55)');
    }
  }),
  daal: () => foodMaps('#d49422', [
    { color: 'rgba(244,196,86,A)', count: 34, r: [10, 40], alpha: [0.25, 0.5] },
    { color: 'rgba(196,112,18,A)', count: 520, r: [1, 2.5], alpha: [0.4, 0.8], hard: true, bump: 0.5 },
    { color: 'rgba(222,86,16,A)', count: 60, r: [2, 6], alpha: [0.5, 0.9], hard: true, bump: 0.4 },
  ]),
  chana: () => foodMaps('#7a3e18', [
    { color: 'rgba(50,16,4,A)', count: 50, r: [6, 28], alpha: [0.25, 0.5] },
    { color: 'rgba(170,90,40,A)', count: 40, r: [6, 24], alpha: [0.2, 0.4], bump: 0.3 },
    { color: 'rgba(214,96,24,A)', count: 70, r: [1.5, 5], alpha: [0.5, 0.9], hard: true, bump: 0.5 },
    { color: 'rgba(40,14,4,A)', count: 260, r: [0.5, 1.4], alpha: [0.4, 0.8], hard: true },
  ]),
  raita: () => foodMaps('#eee8d8', [
    { color: 'rgba(220,212,190,A)', count: 40, r: [8, 30], alpha: [0.3, 0.6], bump: -0.3 },
    { color: 'rgba(255,255,250,A)', count: 40, r: [6, 20], alpha: [0.3, 0.6], bump: 0.4 },
    { color: 'rgba(80,130,50,A)', count: 130, r: [0.6, 1.6], alpha: [0.6, 0.9], hard: true },
  ]),
  gulab: () => foodMaps('#a85a14', [
    { color: 'rgba(214,140,40,A)', count: 30, r: [10, 40], alpha: [0.3, 0.5] },
    { color: 'rgba(120,50,8,A)', count: 30, r: [10, 40], alpha: [0.2, 0.4] },
  ]),
};

/* ------------------------------------------------------------ cibo in ciotola */

const CAP_R = 2.0;
const CAP_W = 0.605;
const SURF_Y = 0.3;
const THETA = Math.asin(CAP_W / CAP_R);
const CAP_CY = SURF_Y - CAP_R * Math.cos(THETA);
const surfaceY = (x, z) => CAP_CY + Math.sqrt(CAP_R * CAP_R - x * x - z * z);

function foodSurface(maps, {
  rough = 0.45, lump = 0.012, coat = 0.6, coatRough = 0.25, bump = 1.5,
} = {}) {
  const g = new THREE.SphereGeometry(CAP_R, 64, 14, 0, Math.PI * 2, 0, THETA);
  const pos = g.attributes.position;
  const uv = g.attributes.uv;
  const v = new THREE.Vector3();
  const s = rand(0, 10);
  for (let n = 0; n < pos.count; n++) {
    v.fromBufferAttribute(pos, n);
    const d = Math.hypot(v.x, v.z) / CAP_W;
    const edge = 1 - Math.min(1, d) ** 4;
    const bump = (Math.sin(v.x * 23 + v.z * 5 + s) + Math.sin(v.z * 19 + v.x * 7) + Math.sin((v.x + v.z) * 31 + s)) * lump * edge;
    // meniscus: the sauce climbs a little up the bowl wall
    const men = Math.max(0, d - 0.9) * 0.12;
    v.multiplyScalar(1 + (bump + men) / CAP_R);
    pos.setXYZ(n, v.x, v.y, v.z);
    uv.setXY(n, v.x / (2 * CAP_W) + 0.5, v.z / (2 * CAP_W) + 0.5);
  }
  g.translate(0, CAP_CY, 0);
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshPhysicalMaterial({
    map: maps.map, bumpMap: maps.bump, bumpScale: bump, roughness: rough,
    clearcoat: coat, clearcoatRoughness: coatRough,
  }));
  m.receiveShadow = true;
  return m;
}

function scatter(group, count, maxR, make, sink = 0.02) {
  for (let k = 0; k < count; k++) {
    const r = Math.sqrt(Math.random()) * maxR;
    const a = rand(0, Math.PI * 2);
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    const m = make(k);
    m.position.set(x, surfaceY(x, z) - sink, z);
    if (!m.userData.keepRot) m.rotation.set(rand(0, 6), rand(0, 6), rand(0, 6));
    m.castShadow = true;
    group.add(m);
  }
}

function flat(m) {
  m.userData.keepRot = true;
  m.rotation.set(-Math.PI / 2 + rand(-0.3, 0.3), 0, rand(0, 6));
  return m;
}

const herbMat = new THREE.MeshStandardMaterial({ color: 0x3c8a2a, roughness: 0.5, side: THREE.DoubleSide });
const herbGeos = [leafGeometry(0.09, 0.05), leafGeometry(0.07, 0.045), leafGeometry(0.11, 0.05)];
const herb = () => flat(new THREE.Mesh(herbGeos[Math.floor(Math.random() * 3)], herbMat));

let _charMaps;
function chickenMat() {
  _charMaps ??= foodMaps('#b9481c', [
    { color: 'rgba(214,96,40,A)', count: 40, r: [6, 20], alpha: [0.3, 0.5] },
    { color: 'rgba(48,12,2,A)', count: 120, r: [2, 9], alpha: [0.5, 0.95], bump: -0.6 },
    { color: 'rgba(250,200,150,A)', count: 40, r: [1, 3], alpha: [0.2, 0.4] },
  ]);
  return new THREE.MeshPhysicalMaterial({
    map: _charMaps.map, bumpMap: _charMaps.bump, bumpScale: 2, roughness: 0.5, clearcoat: 0.4, clearcoatRoughness: 0.35,
  });
}

const FOODS = {
  tikka(g) {
    g.add(foodSurface(SAUCES.tikka(), { rough: 0.4, lump: 0.016, coat: 0.7 }));
    const mat = chickenMat();
    const geos = [0, 1, 2].map(() => lumpGeometry(0.1, { amount: 0.3, stretch: [1.15, 0.75, 1] }));
    scatter(g, 8, 0.42, (k) => new THREE.Mesh(geos[k % 3], mat), 0.04);
    const cream = new THREE.MeshPhysicalMaterial({ color: 0xf6eedf, roughness: 0.35, clearcoat: 0.5 });
    const swirl = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.016, 8, 48, Math.PI * 1.6), cream);
    swirl.scale.y = 0.45;
    swirl.rotation.x = -Math.PI / 2;
    swirl.position.y = SURF_Y + 0.09;
    g.add(swirl);
    scatter(g, 10, 0.5, herb, -0.005);
  },
  palak(g) {
    g.add(foodSurface(SAUCES.palak(), { rough: 0.6, lump: 0.016, coat: 0.45, coatRough: 0.3, bump: 3 }));
    // paneer: blocchi irregolari, porosi, con qualche faccia dorata e velati di salsa
    const maps = texturePair(256, 256, (c, b, w) => {
      c.fillStyle = '#f1e8d0';
      c.fillRect(0, 0, w, w);
      b.fillStyle = 'rgb(150,150,150)';
      b.fillRect(0, 0, w, w);
      for (let k = 0; k < 900; k++) {
        const x = rand(0, w);
        const y = rand(0, w);
        const r = rand(0.6, 2.2);
        c.fillStyle = `rgba(200,186,150,${rand(0.3, 0.7)})`;
        b.fillStyle = 'rgba(40,40,40,0.8)';
        for (const ctx of [c, b]) {
          ctx.beginPath();
          ctx.arc(x, y, r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      // pan-seared patches
      for (let k = 0; k < 10; k++) {
        const x = rand(0, w);
        const y = rand(0, w);
        const r = rand(14, 40);
        const g = c.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, 'rgba(196,130,50,0.75)');
        g.addColorStop(1, 'rgba(196,130,50,0)');
        c.fillStyle = g;
        c.fillRect(x - r, y - r, r * 2, r * 2);
      }
      // green sauce clinging to the cubes
      for (let k = 0; k < 140; k++) {
        c.fillStyle = `rgba(${rand(30, 70) | 0},${rand(70, 110) | 0},24,${rand(0.3, 0.7)})`;
        c.fillRect(rand(0, w), rand(0, w), rand(1, 5), rand(1, 3));
      }
    });
    const mat = new THREE.MeshStandardMaterial({ map: maps.map, bumpMap: maps.bump, bumpScale: 1.5, roughness: 0.72 });
    const geos = [0, 1, 2].map(() => new RoundedBoxGeometry(rand(0.11, 0.14), rand(0.09, 0.11), rand(0.1, 0.13), 2, 0.018));
    scatter(g, 9, 0.44, (k) => {
      const m = new THREE.Mesh(geos[k % 3], mat);
      m.userData.keepRot = true;
      m.rotation.set(rand(-0.35, 0.35), rand(0, 6), rand(-0.35, 0.35));
      return m;
    }, 0.025);
    // filo di panna a spirale
    const cream = new THREE.MeshPhysicalMaterial({ color: 0xf6efe0, roughness: 0.3, clearcoat: 0.7 });
    const pts = [];
    for (let k = 0; k <= 60; k++) {
      const t = k / 60;
      const a = t * Math.PI * 3.2 + 0.4;
      const r = 0.05 + t * 0.26;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      pts.push(new THREE.Vector3(x, surfaceY(x, z) + 0.006, z));
    }
    const swirl = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 120, 0.011, 6), cream);
    swirl.scale.y = 1;
    g.add(swirl);
    // julienne di zenzero e peperoncino verde
    const ginger = new THREE.MeshStandardMaterial({ color: 0xe6cf8a, roughness: 0.5 });
    const stick = new THREE.BoxGeometry(0.07, 0.007, 0.007);
    scatter(g, 12, 0.4, () => flat(new THREE.Mesh(stick, ginger)), -0.004);
    const greenChili = new THREE.MeshPhysicalMaterial({ color: 0x3f8a1e, roughness: 0.35, clearcoat: 0.6 });
    const ring = new THREE.TorusGeometry(0.018, 0.006, 6, 14);
    scatter(g, 4, 0.35, () => flat(new THREE.Mesh(ring, greenChili)), -0.004);
  },
  daal(g) {
    g.add(foodSurface(SAUCES.daal(), { rough: 0.35, lump: 0.007, coat: 0.8, coatRough: 0.15 }));
    const cumin = new THREE.MeshStandardMaterial({ color: 0x4a2a14, roughness: 0.8 });
    const seed = new THREE.CapsuleGeometry(0.008, 0.03, 2, 4);
    scatter(g, 30, 0.5, () => new THREE.Mesh(seed, cumin), 0);
    const garlic = new THREE.MeshStandardMaterial({ color: 0xc8883c, roughness: 0.6 });
    const chip = new THREE.BoxGeometry(0.03, 0.008, 0.022);
    scatter(g, 14, 0.4, () => new THREE.Mesh(chip, garlic), -0.002);
    const chili = new THREE.Mesh(makeChiliGeometry(), new THREE.MeshPhysicalMaterial({ color: 0x6a140c, roughness: 0.4, clearcoat: 0.6 }));
    chili.scale.setScalar(0.3);
    chili.rotation.set(Math.PI / 2, 0, 0.8);
    chili.position.set(-0.15, SURF_Y + 0.1, 0.1);
    g.add(chili);
    scatter(g, 6, 0.45, herb, -0.005);
  },
  chana(g) {
    g.add(foodSurface(SAUCES.chana(), { rough: 0.4, lump: 0.014, coat: 0.6 }));
    const maps = foodMaps('#d2a05c', [
      { color: 'rgba(150,90,40,A)', count: 30, r: [6, 20], alpha: [0.3, 0.6] },
      { color: 'rgba(110,50,20,A)', count: 40, r: [2, 6], alpha: [0.3, 0.6] },
    ]);
    const mat = new THREE.MeshPhysicalMaterial({ map: maps.map, roughness: 0.5, clearcoat: 0.5, clearcoatRoughness: 0.3 });
    const geos = [0, 1].map(() => lumpGeometry(0.045, { detail: 2, amount: 0.12, stretch: [1, 0.92, 1.05] }));
    scatter(g, 26, 0.5, (k) => new THREE.Mesh(geos[k % 2], mat), 0.014);
    const onion = new THREE.MeshPhysicalMaterial({ color: 0xe9d0e2, roughness: 0.3, clearcoat: 0.6 });
    const ring = new THREE.TorusGeometry(0.05, 0.007, 6, 20);
    scatter(g, 5, 0.4, () => flat(new THREE.Mesh(ring, onion)), -0.01);
    scatter(g, 7, 0.5, herb, -0.005);
  },
  raita(g) {
    g.add(foodSurface(SAUCES.raita(), { rough: 0.55, lump: 0.005, coat: 0.2, bump: 1 }));
    const cuc = new THREE.MeshStandardMaterial({ color: 0xb8d48a, roughness: 0.4 });
    const skin = new THREE.MeshStandardMaterial({ color: 0x3f6b24, roughness: 0.5 });
    const tom = new THREE.MeshPhysicalMaterial({ color: 0xc8301e, roughness: 0.35, clearcoat: 0.6 });
    const cube = new RoundedBoxGeometry(0.05, 0.04, 0.05, 1, 0.01);
    scatter(g, 12, 0.5, (k) => new THREE.Mesh(cube, k % 3 ? cuc : skin), 0.022);
    scatter(g, 7, 0.5, () => new THREE.Mesh(cube, tom), 0.022);
    const paprika = new THREE.MeshStandardMaterial({ color: 0xa8381a, roughness: 0.95 });
    const dot = new THREE.CircleGeometry(0.01, 6);
    scatter(g, 40, 0.22, () => flat(new THREE.Mesh(dot, paprika)), -0.003);
    scatter(g, 3, 0.3, herb, -0.005);
  },
  gulab(g) {
    // sciroppo trasparente color ambra: si vedono il fondo della ciotola e le palline immerse
    const syrup = foodSurface(SAUCES.gulab(), { lump: 0.002 });
    syrup.material = LOW
      ? new THREE.MeshPhysicalMaterial({
        color: 0xdc9536, roughness: 0.05, transparent: true, opacity: 0.5, clearcoat: 1, clearcoatRoughness: 0.03, depthWrite: false,
      })
      : new THREE.MeshPhysicalMaterial({
        color: 0xffffff, roughness: 0.03, transmission: 1, thickness: 0.28, ior: 1.42,
        attenuationColor: 0xd98a22, attenuationDistance: 0.45, clearcoat: 1, clearcoatRoughness: 0.02,
      });
    syrup.renderOrder = 3;
    g.add(syrup);
    // fili di zafferano galleggianti
    const saffron = new THREE.MeshStandardMaterial({ color: 0xb8240c, roughness: 0.5 });
    const thread = new THREE.CylinderGeometry(0.003, 0.004, 0.06, 4);
    for (let k = 0; k < 6; k++) {
      const m = new THREE.Mesh(thread, saffron);
      const a = rand(0, Math.PI * 2);
      const r = rand(0.1, 0.48);
      m.position.set(Math.cos(a) * r, surfaceY(Math.cos(a) * r, Math.sin(a) * r) + 0.002, Math.sin(a) * r);
      m.rotation.set(Math.PI / 2, 0, rand(0, 6));
      g.add(m);
    }
    // marrone caramellato tendente all'arancio, molto lucido (imbevuto di sciroppo)
    const maps = foodMaps('#6e3c1e', [
      { color: 'rgba(150,86,44,A)', count: 34, r: [12, 44], alpha: [0.3, 0.55] },
      { color: 'rgba(60,28,12,A)', count: 30, r: [8, 30], alpha: [0.25, 0.5] },
      { color: 'rgba(96,50,24,A)', count: 300, r: [0.6, 2], alpha: [0.2, 0.45], hard: true, bump: 0.4 },
    ]);
    const mat = new THREE.MeshPhysicalMaterial({
      map: maps.map, bumpMap: maps.bump, bumpScale: 0.5, roughness: 0.3,
      clearcoat: 1, clearcoatRoughness: 0.05,
    });
    const geo = lumpGeometry(0.16, { detail: 4, amount: 0.035, stretch: [1, 0.95, 1.02] });
    [0, 1, 2].forEach((k) => {
      const a = (k / 3) * Math.PI * 2 + 0.3;
      const m = new THREE.Mesh(geo, mat);
      m.position.set(Math.cos(a) * 0.24, SURF_Y - 0.05, Math.sin(a) * 0.24);
      m.scale.set(1, 0.94, 1);
      m.rotation.set(rand(0, 6), rand(0, 6), 0);
      m.castShadow = true;
      g.add(m);
    });
    const pista = new THREE.MeshStandardMaterial({ color: 0x86a843, roughness: 0.55 });
    const sliver = new THREE.BoxGeometry(0.04, 0.008, 0.015);
    [0, 1, 2].forEach((k) => {
      const a = (k / 3) * Math.PI * 2 + 0.3;
      for (let s = 0; s < 4; s++) {
        const m = new THREE.Mesh(sliver, pista);
        m.position.set(Math.cos(a) * 0.24 + rand(-0.05, 0.05), SURF_Y + 0.1, Math.sin(a) * 0.24 + rand(-0.05, 0.05));
        m.rotation.set(rand(-0.4, 0.4), rand(0, 6), rand(-0.4, 0.4));
        g.add(m);
      }
    });
  },
};

/* ------------------------------------------------------------ scena */

export function initThali(canvas, container, { dishes, onSelect }) {
  const renderer = makeRenderer(canvas);
  renderer.shadowMap.enabled = !LOW;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  const BG = new THREE.Color(0x1c110b);
  scene.background = BG;
  scene.fog = new THREE.Fog(BG, 12, 26);
  scene.environment = studioEnv(renderer);
  scene.environmentIntensity = 1.0;

  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 60);

  scene.add(new THREE.HemisphereLight(0xffe8c8, 0x2a1a10, 0.35));
  const key = new THREE.DirectionalLight(0xffe2b8, 2.4);
  key.position.set(-4, 8, 3);
  key.castShadow = !LOW;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -4.5, right: 4.5, top: 4.5, bottom: -4.5, near: 1, far: 20 });
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.normalBias = 0.02;
  key.shadow.bias = -0.0004;
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xffa060, 1.0);
  rim.position.set(4, 3, -5);
  scene.add(rim);

  // tavolo in legno scuro
  const wood = woodMaps([6, 6]);
  const table = new THREE.Mesh(
    new THREE.PlaneGeometry(40, 40),
    new THREE.MeshStandardMaterial({ map: wood.map, bumpMap: wood.bump, bumpScale: 1.2, roughness: 0.55 })
  );
  table.rotation.x = -Math.PI / 2;
  table.receiveShadow = true;
  scene.add(table);
  const plateAO = aoDecal(3.9, 0.7);
  plateAO.position.y = 0.004;
  scene.add(plateAO);

  const tray = new THREE.Group();
  scene.add(tray);

  const steel = new THREE.MeshStandardMaterial({ color: 0xcfcfcf, metalness: 1, roughness: 0.2 });
  const brushed = new THREE.MeshStandardMaterial({
    color: 0xd6d6d6, metalness: 1, roughness: 1, roughnessMap: ringsTexture(),
  });

  // fondo piatto (disco) + bordo rialzato (tornio)
  const base = new THREE.Mesh(new THREE.CircleGeometry(2.92, 96), brushed);
  base.rotation.x = -Math.PI / 2;
  base.position.y = PLATE_TOP;
  base.receiveShadow = true;
  tray.add(base);
  const plate = new THREE.Mesh(
    new THREE.LatheGeometry([
      [2.9, PLATE_TOP], [3.05, 0.06], [3.2, 0.22], [3.3, 0.32], [3.34, 0.335],
      [3.37, 0.32], [3.36, 0.29], [3.25, 0.17], [3.1, 0.03], [2.9, 0],
    ].map(([x, y]) => new THREE.Vector2(x, y)), 128),
    steel
  );
  plate.receiveShadow = plate.castShadow = true;
  tray.add(plate);

  const bowlGeo = new THREE.LatheGeometry([
    [0.001, 0], [0.46, 0], [0.5, 0.01], [0.56, 0.05], [0.66, 0.36], [0.69, 0.415], [0.705, 0.435], [0.69, 0.45],
    [0.665, 0.435], [0.63, 0.4], [0.54, 0.09], [0.44, 0.05], [0.001, 0.05],
  ].map(([x, y]) => new THREE.Vector2(x, y)), 72);

  const ringMat = () => new THREE.MeshBasicMaterial({
    color: 0xf0c050, transparent: true, opacity: 0, depthWrite: false, toneMapped: false,
  });
  const proxyMat = new THREE.MeshBasicMaterial({ visible: false });
  const steams = [];
  const D = [];

  const addAO = (x, z, r, o) => {
    const ao = aoDecal(r, o);
    ao.position.set(x, PLATE_TOP + 0.004, z);
    tray.add(ao);
  };

  let bowlIndex = 0;
  const bowlCount = dishes.filter((d) => FOODS[d.kind]).length;

  for (const dish of dishes) {
    const group = new THREE.Group();
    let angle = null;
    let ringR = 0.77;
    let proxy;

    if (FOODS[dish.kind]) {
      angle = (bowlIndex++ / bowlCount) * Math.PI * 2;
      group.position.set(Math.sin(angle) * BOWL_R, PLATE_TOP, Math.cos(angle) * BOWL_R);
      const bowl = new THREE.Mesh(bowlGeo, steel);
      bowl.castShadow = bowl.receiveShadow = true;
      group.add(bowl);
      FOODS[dish.kind](group);
      addAO(group.position.x, group.position.z, 0.85, 0.55);
      proxy = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.6, 0.55, 16), proxyMat);
      proxy.position.y = 0.27;
      if (['tikka', 'daal', 'chana'].includes(dish.kind)) {
        steams.push(createSteam(tray, {
          count: LOW ? 4 : 7,
          origin: group.position.clone().setY(0.5),
          spread: 0.2, height: 1.3, size: [0.2, 0.75], opacity: 0.08,
        }));
      }
    } else if (dish.kind === 'biryani') {
      group.position.set(-0.45, PLATE_TOP, -0.2);
      // mucchio irregolare: emisfero deformato, cima fuori centro, contorno frastagliato
      const moundGeo = new THREE.SphereGeometry(1, 72, 36, 0, Math.PI * 2, 0, Math.PI / 2);
      {
        const pos = moundGeo.attributes.position;
        const v = new THREE.Vector3();
        const s1 = rand(0, 6);
        const s2 = rand(0, 6);
        for (let n = 0; n < pos.count; n++) {
          v.fromBufferAttribute(pos, n);
          const a = Math.atan2(v.z, v.x);
          const h = v.y; // 0 at the base, 1 at the top
          const outline = 1 + 0.09 * Math.sin(3 * a + s1) + 0.05 * Math.sin(5 * a + s2) + 0.03 * Math.sin(11 * a);
          const lumps = 0.05 * Math.sin(v.x * 7 + s1) * Math.sin(v.z * 6 + s2) + 0.03 * Math.sin(v.x * 17 + v.z * 13);
          const r = 0.82 * outline * (1 + lumps);
          // flatter, slumped top, peak pushed off-centre
          const y = 0.4 * Math.pow(h, 0.85) * (1 + 0.7 * lumps) * (1 + 0.18 * (v.x * 0.6 - v.z * 0.4));
          pos.setXYZ(n, v.x * r, Math.max(0, y), v.z * r);
        }
        moundGeo.computeVertexNormals();
      }
      // base del mucchio dipinta come riso fitto (chicchi chiari, fessure appena più scure, striature di zafferano):
      // tra i chicchi 3D si vede altro riso, non un fondo marrone (importante sul telefono, dove i chicchi sono meno)
      const riceBase = texturePair(512, 256, (c, b, w, h) => {
        c.fillStyle = '#c9b48a';
        c.fillRect(0, 0, w, h);
        b.fillStyle = 'rgb(70,70,70)';
        b.fillRect(0, 0, w, h);
        for (let k = 0; k < 140; k++) {
          // chiazze di zafferano / masala, come nella stratificazione del biryani
          const x = rand(0, w);
          const y = rand(0, h);
          const r = rand(10, 34);
          const g = c.createRadialGradient(x, y, 0, x, y, r);
          const col = Math.random() < 0.6 ? '236,160,52' : '214,112,40';
          g.addColorStop(0, `rgba(${col},0.55)`);
          g.addColorStop(1, `rgba(${col},0)`);
          c.fillStyle = g;
          c.fillRect(x - r, y - r, r * 2, r * 2);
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
            ctx.moveTo(x - Math.cos(ang) * len / 2, y - Math.sin(ang) * len / 2);
            ctx.lineTo(x + Math.cos(ang) * len / 2, y + Math.sin(ang) * len / 2);
            ctx.stroke();
          }
        }
      });
      for (const t of [riceBase.map, riceBase.bump]) {
        t.wrapS = t.wrapT = THREE.RepeatWrapping;
        t.repeat.set(3, 1.5);
      }
      const mound = new THREE.Mesh(
        moundGeo,
        new THREE.MeshStandardMaterial({ map: riceBase.map, bumpMap: riceBase.bump, bumpScale: 1.2, roughness: 0.75 })
      );
      mound.castShadow = mound.receiveShadow = true;
      group.add(mound);
      addAO(group.position.x, group.position.z, 1.15, 0.6);

      const surf = new MeshSurfaceSampler(mound).build();
      const sample = () => {
        const pos = new THREE.Vector3();
        const normal = new THREE.Vector3();
        surf.sample(pos, normal);
        pos.addScaledVector(normal, rand(0.005, 0.03)); // grains pile in layers
        return { pos, normal };
      };
      // colour in patches, like layered biryani: white basmati with saffron / masala streaks
      const p1 = rand(0, 6);
      const riceColor = (p) => {
        const f = Math.sin(p.x * 5 + p1) + Math.sin(p.z * 4.3 - p1) + Math.sin((p.x - p.z) * 7 + p.y * 9);
        const r = Math.random();
        if (f > 1.1) return r < 0.55 ? 0xf2a93a : r < 0.8 ? 0xe07a2c : 0xf6efe0;
        if (f > 0.3) return r < 0.4 ? 0xf2c060 : 0xf5ecdb;
        return r < 0.08 ? 0xe9b250 : r < 0.15 ? 0xd9c7a0 : 0xf7f1e4;
      };
      group.add(riceGrains(LOW ? 1600 : 2600, sample, riceColor));
      // a few grains fallen on the plate
      const spill = () => {
        const a = rand(0, Math.PI * 2);
        const r = rand(0.82, 1.12);
        return { pos: new THREE.Vector3(Math.cos(a) * r, 0.014, Math.sin(a) * r), normal: new THREE.Vector3(0, 1, 0) };
      };
      group.add(riceGrains(LOW ? 30 : 70, spill, riceColor));

      // pollo semi-sepolto nel riso
      // pollo in masala secca: più bruno e opaco di quello nel sugo
      const meatMaps = foodMaps('#9a5a2e', [
        { color: 'rgba(196,120,60,A)', count: 40, r: [6, 22], alpha: [0.3, 0.6] },
        { color: 'rgba(60,26,8,A)', count: 90, r: [2, 8], alpha: [0.4, 0.8], bump: -0.6 },
        { color: 'rgba(230,170,110,A)', count: 60, r: [1, 3], alpha: [0.3, 0.5], bump: 0.4 },
      ]);
      const meat = new THREE.MeshStandardMaterial({ map: meatMaps.map, bumpMap: meatMaps.bump, bumpScale: 2.5, roughness: 0.75 });
      const chunks = [0, 1, 2].map(() => lumpGeometry(0.14, { amount: 0.42, stretch: [1.3, 0.7, 1.05] }));
      for (let k = 0; k < 6; k++) {
        const { pos, normal } = sample();
        const m = new THREE.Mesh(chunks[k % 3], meat);
        m.position.copy(pos).addScaledVector(normal, -0.075);
        m.rotation.set(rand(0, 6), rand(0, 6), rand(0, 6));
        m.castShadow = true;
        group.add(m);
      }
      // spezie intere tipiche del biryani
      for (const [type, sc] of [['starAnise', 0.38], ['bayLeaf', 0.4], ['cardamom', 0.7], ['clove', 0.6]]) {
        const { pos, normal } = sample();
        const sp = makeSpice(type);
        sp.scale.setScalar(sc);
        sp.position.copy(pos);
        sp.lookAt(pos.clone().add(normal));
        sp.rotateX(type === 'bayLeaf' || type === 'starAnise' ? 0 : Math.PI / 2);
        group.add(sp);
      }
      // cipolla fritta (birista)
      const onion = new THREE.MeshStandardMaterial({ color: 0x6e3410, roughness: 0.6 });
      const strand = new THREE.TorusGeometry(0.05, 0.008, 4, 12, Math.PI * 1.2);
      for (let k = 0; k < 26; k++) {
        const { pos } = sample();
        const m = new THREE.Mesh(strand, onion);
        m.position.copy(pos);
        m.rotation.set(rand(0, 6), rand(0, 6), rand(0, 6));
        group.add(m);
      }
      for (let k = 0; k < 10; k++) {
        const { pos, normal } = sample();
        const m = new THREE.Mesh(herbGeos[k % 3], herbMat);
        m.position.copy(pos).addScaledVector(normal, 0.01);
        m.lookAt(m.position.clone().add(normal));
        m.rotateZ(rand(0, 6));
        group.add(m);
      }
      ringR = 0.97;
      proxy = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 0.88, 0.5, 16), proxyMat);
      proxy.position.y = 0.22;
      steams.push(createSteam(tray, {
        count: LOW ? 4 : 7, origin: group.position.clone().setY(0.5),
        spread: 0.35, height: 1.4, size: [0.25, 0.85], opacity: 0.08,
      }));
    } else if (dish.kind === 'naan') {
      group.position.set(0.7, PLATE_TOP + 0.02, 0.48);
      group.rotation.y = 1.05;
      const { geometry, spots } = naanGeometry({
        halfW: 0.5, front: 0.78, back: 0.66, thick: 0.055, bubbles: 18, cup: -0.025,
        curl: { at: 0.19, radius: 0.22, angle: 0.75 },
      });
      const maps = naanMaps(spots);
      // brushed with ghee: soft sheen on a matte bread
      const naan = new THREE.Mesh(geometry, new THREE.MeshPhysicalMaterial({
        map: maps.map, bumpMap: maps.bump, bumpScale: 1.8, roughness: 0.7,
        clearcoat: 0.45, clearcoatRoughness: 0.32, sheen: 0.4, sheenColor: 0xffdca0, sheenRoughness: 0.6,
      }));
      naan.castShadow = naan.receiveShadow = true;
      group.add(naan);
      addAO(group.position.x, group.position.z, 0.95, 0.45);
      // semi di nigella, coriandolo e qualche pezzetto d'aglio dorato, adagiati sulla superficie
      const nigella = new THREE.MeshPhysicalMaterial({ color: 0x15100c, roughness: 0.4, clearcoat: 0.6 });
      const seedGeo = new THREE.SphereGeometry(1, 8, 6);
      const garlic = new THREE.MeshStandardMaterial({ color: 0xe2b462, roughness: 0.55 });
      const chip = new THREE.BoxGeometry(0.022, 0.008, 0.016);
      const ray = new THREE.Raycaster();
      const down = new THREE.Vector3(0, -1, 0);
      const nrm = new THREE.Vector3();
      for (let k = 0; k < 120; k++) {
        const x = rand(-0.43, 0.41);
        const z = rand(-0.6, 0.7);
        ray.set(new THREE.Vector3(x, 1, z), down);
        const hit = ray.intersectObject(naan, false)[0];
        if (!hit) continue;
        nrm.copy(hit.face.normal);
        let m;
        if (k % 6 === 0) m = new THREE.Mesh(herbGeos[k % 3], herbMat);
        else if (k % 9 === 1) m = new THREE.Mesh(chip, garlic);
        else {
          m = new THREE.Mesh(seedGeo, nigella);
          m.scale.set(0.013, 0.006, 0.008);
        }
        m.position.copy(hit.point).addScaledVector(nrm, 0.004);
        m.lookAt(m.position.clone().add(nrm));
        m.rotateX(Math.PI / 2);
        m.rotateY(rand(0, 6));
        group.add(m);
      }
      ringR = 0.82;
      proxy = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.25, 1.5), proxyMat);
    } else {
      continue;
    }

    proxy.userData.dishId = dish.id;
    group.add(proxy);
    tray.add(group);

    const ring = new THREE.Mesh(new THREE.RingGeometry(ringR, ringR + 0.05, 64), ringMat());
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(group.position.x, PLATE_TOP + 0.012, group.position.z);
    ring.renderOrder = 2;
    tray.add(ring);

    D.push({ id: dish.id, group, ring, proxy, angle, baseY: group.position.y, lift: 0 });
  }

  const proxies = D.map((d) => d.proxy);

  /* -------------------------------------------------- interazione */
  let rot = 0.35;
  let vel = 0;
  let snapTo = null;
  let idle = 0;
  let hover = null;
  let selected = null;
  let down = null;
  let dragging = false;

  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  function pickAt(e) {
    const r = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
    const hit = raycaster.intersectObjects(proxies, false)[0];
    return hit ? hit.object.userData.dishId : null;
  }

  function setSelected(id) {
    selected = id;
    idle = 0;
    const d = D.find((x) => x.id === id);
    if (d && d.angle !== null) {
      let delta = (-d.angle - rot) % (Math.PI * 2);
      if (delta > Math.PI) delta -= Math.PI * 2;
      if (delta < -Math.PI) delta += Math.PI * 2;
      snapTo = rot + delta;
      vel = 0;
    }
    loop.kick();
  }

  canvas.style.touchAction = 'pan-y';
  canvas.addEventListener('pointerdown', (e) => {
    down = { x: e.clientX, last: e.clientX, time: performance.now(), moved: 0, id: e.pointerId };
    vel = 0;
    idle = 0;
  });
  canvas.addEventListener('pointermove', (e) => {
    if (down && e.pointerId === down.id) {
      const dx = e.clientX - down.last;
      const now = performance.now();
      down.moved += Math.abs(dx);
      if (down.moved > 6) {
        if (!dragging) {
          dragging = true;
          snapTo = null;
          canvas.setPointerCapture(e.pointerId);
          canvas.classList.add('dragging');
        }
        rot += dx * 0.01;
        vel = (dx * 0.01) / Math.max((now - down.time) / 1000, 1 / 120);
      }
      down.last = e.clientX;
      down.time = now;
    } else if (e.pointerType === 'mouse') {
      const h = pickAt(e);
      if (h !== hover) {
        hover = h;
        canvas.style.cursor = h ? 'pointer' : 'grab';
      }
    }
    loop.kick();
  });
  const end = (e, cancelled) => {
    if (!down) return;
    if (!dragging && !cancelled) {
      const id = pickAt(e);
      setSelected(id);
      onSelect(id);
    }
    if (dragging && performance.now() - down.time > 80) vel = 0;
    dragging = false;
    down = null;
    canvas.classList.remove('dragging');
    loop.kick();
  };
  canvas.addEventListener('pointerup', (e) => end(e, false));
  canvas.addEventListener('pointercancel', (e) => end(e, true));
  canvas.addEventListener('pointerleave', () => {
    if (!dragging) hover = null;
    loop.kick();
  });

  function update({ dt, t, reduced }) {
    const adt = reduced ? 0 : dt;
    let busy = false;
    idle += dt;

    if (!dragging) {
      if (snapTo !== null) {
        const d = snapTo - rot;
        rot += d * (reduced ? 1 : 1 - Math.exp(-dt * 5));
        if (Math.abs(d) < 0.001) {
          rot = snapTo;
          snapTo = null;
        } else busy = true;
      } else {
        rot += vel * dt;
        vel *= Math.exp(-dt * 3);
        if (Math.abs(vel) > 0.002) busy = true;
        if (!selected && idle > 4 && !reduced) rot += 0.08 * dt;
      }
    }
    tray.rotation.y = rot;

    const k = reduced ? 1 : 1 - Math.exp(-dt * 10);
    for (const d of D) {
      const active = d.id === hover || d.id === selected;
      const lt = active ? 0.14 : 0;
      d.lift += (lt - d.lift) * k;
      d.group.position.y = d.baseY + d.lift;
      const ot = d.id === selected ? 0.95 : d.id === hover ? 0.55 : 0;
      d.ring.material.opacity += (ot - d.ring.material.opacity) * k;
      if (Math.abs(lt - d.lift) > 0.001) busy = true;
    }

    for (const s of steams) s.update(adt, t);
    return busy;
  }

  function onResize(w, h) {
    const aspect = w / h;
    const tanHalf = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const dist = Math.max(3.1 / tanHalf, 3.9 / (tanHalf * aspect));
    const elev = THREE.MathUtils.degToRad(52);
    camera.position.set(0, Math.sin(elev) * dist, Math.cos(elev) * dist);
    camera.lookAt(0, 0, 0.1);
  }

  const loop = createLoop({ container, renderer, scene, camera, update, onResize });

  return {
    select(id) {
      setSelected(id);
    },
  };
}
