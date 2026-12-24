import * as THREE from 'three';
import {
  makeRenderer, softDotTexture, createLoop, studioEnv, rand, LOW, REDUCED,
} from './utils.js';
import { createSpiceOrbit } from './props.js';
import {
  clayMaps, innerMaps, emberCrackTexture, emberBedTexture, brickMaps, floorMaps,
  hammeredBump, naanMaps, foodMaps, brassPlateMaps,
} from './textures.js';
import { wobblyLathe, naanGeometry, lumpGeometry, seekhGeometry } from './shapes.js';

const UP = new THREE.Vector3(0, 1, 0);
const H = 2.6; // tandoor height (for texture mapping)
const FLOOR = 1.12; // height of the coal bed inside

// exterior → lip → start of the inside
const OUTER = [
  [1.0, 0], [1.14, 0.18], [1.24, 0.5], [1.29, 0.9], [1.27, 1.3], [1.18, 1.7], [1.02, 2.05],
  [0.86, 2.3], [0.78, 2.42], [0.75, 2.5], [0.72, 2.56], [0.66, 2.58], [0.615, 2.54], [0.6, 2.46],
];
const INNER = [
  [0.6, 2.46], [0.64, 2.25], [0.78, 1.9], [0.9, 1.5], [0.93, 1.25], [0.9, FLOOR], [0.001, FLOOR],
];

function innerRadius(y) {
  for (let k = 0; k < INNER.length - 2; k++) {
    const [r0, y0] = INNER[k];
    const [r1, y1] = INNER[k + 1];
    if (y <= y0 && y >= y1) return r0 + ((y - y0) / (y1 - y0)) * (r1 - r0);
  }
  return 0.9;
}

/* ------------------------------------------------------------ helpers */

function between(mesh, a, b) {
  const dir = new THREE.Vector3().subVectors(b, a);
  mesh.position.copy(a).addScaledVector(dir, 0.5);
  mesh.quaternion.setFromUnitVectors(UP, dir.normalize());
}

/* Flame tongue: noise-driven shader on a camera-facing (around Y) plane. */
const FLAME_VS = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;
const FLAME_FS = /* glsl */ `
uniform float uTime;
uniform float uSeed;
uniform float uIntensity;
varying vec2 vUv;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 5; i++) { v += a * noise(p); p *= 2.07; a *= 0.5; }
  return v;
}
void main() {
  float y = vUv.y;
  float t = uTime * 1.8 + uSeed * 7.0;
  float n = fbm(vec2(vUv.x * 3.0 + uSeed * 3.1, y * 3.2 - t));
  float n2 = fbm(vec2(vUv.x * 6.0 - uSeed, y * 6.0 - t * 1.6));
  float x = (vUv.x - 0.5) + (n - 0.5) * 0.45 * (0.2 + y);
  float width = mix(0.36, 0.015, pow(y, 0.75));
  float shape = 1.0 - smoothstep(width * 0.25, width, abs(x));
  float top = 1.0 - smoothstep(0.25, 0.95, y + (n2 - 0.5) * 0.55);
  float a = shape * top * smoothstep(0.0, 0.12, y);
  if (a < 0.003) discard;
  float core = pow(a, 2.4);
  vec3 col = mix(vec3(0.75, 0.12, 0.01), vec3(1.0, 0.48, 0.08), smoothstep(0.0, 0.6, a));
  col = mix(col, vec3(1.0, 0.86, 0.5), core);
  gl_FragColor = vec4(col * a * uIntensity, 1.0);
}`;

function createFlames(parent, count) {
  const geo = new THREE.PlaneGeometry(0.62, 1.05, 1, 1);
  geo.translate(0, 0.52, 0);
  const items = [];
  for (let k = 0; k < count; k++) {
    const mat = new THREE.ShaderMaterial({
      vertexShader: FLAME_VS,
      fragmentShader: FLAME_FS,
      uniforms: { uTime: { value: 0 }, uSeed: { value: Math.random() }, uIntensity: { value: 1.6 } },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    const m = new THREE.Mesh(geo, mat);
    const a = (k / count) * Math.PI * 2 + rand(-0.3, 0.3);
    const r = k === 0 ? 0 : rand(0.15, 0.34);
    m.position.set(Math.cos(a) * r, 2.12, Math.sin(a) * r);
    const s = rand(0.75, 1.15);
    m.scale.set(s, s * rand(0.9, 1.25), s);
    m.renderOrder = 2;
    parent.add(m);
    items.push(m);
  }
  return {
    update(t, camera, fl) {
      for (const m of items) {
        m.rotation.y = Math.atan2(camera.position.x - m.position.x, camera.position.z - m.position.z);
        m.material.uniforms.uTime.value = t;
        m.material.uniforms.uIntensity.value = 1.6 * fl;
      }
    },
  };
}

function createSparks(scene, count, boost) {
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);
  const vel = new Float32Array(count * 3);
  const age = new Float32Array(count);
  const life = new Float32Array(count);
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const mat = new THREE.PointsMaterial({
    size: 0.06, map: softDotTexture(), vertexColors: true, transparent: true,
    depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
  });
  const pts = new THREE.Points(geo, mat);
  pts.frustumCulled = false;
  scene.add(pts);

  const spawn = (i, initial) => {
    const j = i * 3;
    const r = Math.random() * 0.45;
    const a = Math.random() * Math.PI * 2;
    vel[j] = rand(-0.25, 0.25);
    vel[j + 1] = rand(0.9, 2.4);
    vel[j + 2] = rand(-0.25, 0.25);
    life[i] = rand(1.0, 2.6);
    age[i] = initial ? Math.random() * life[i] : 0;
    pos[j] = Math.cos(a) * r + vel[j] * age[i];
    pos[j + 1] = 2.4 + vel[j + 1] * age[i];
    pos[j + 2] = Math.sin(a) * r + vel[j + 2] * age[i];
  };
  for (let i = 0; i < count; i++) spawn(i, true);

  return {
    update(dt, t) {
      for (let i = 0; i < count; i++) {
        age[i] += dt;
        if (age[i] > life[i]) spawn(i, false);
        const j = i * 3;
        vel[j] += Math.sin(t * 2 + i) * 0.6 * dt;
        vel[j + 2] += Math.cos(t * 1.7 + i * 1.3) * 0.6 * dt;
        vel[j + 1] -= 0.15 * dt;
        pos[j] += vel[j] * dt;
        pos[j + 1] += vel[j + 1] * dt;
        pos[j + 2] += vel[j + 2] * dt;
        const k = age[i] / life[i];
        const f = (1 - k) * (1 - k) * boost * (0.6 + 0.4 * Math.sin(t * 30 + i));
        col[j] = f;
        col[j + 1] = (0.4 + 0.4 * (1 - k)) * f;
        col[j + 2] = 0.1 * f * (1 - k);
      }
      geo.attributes.position.needsUpdate = true;
      geo.attributes.color.needsUpdate = true;
    },
  };
}

function createSmoke(scene, count) {
  const tex = softDotTexture();
  const items = [];
  const reset = (it, initial) => {
    it.life = rand(4, 7);
    it.age = initial ? Math.random() * it.life : 0;
    it.x = rand(-0.3, 0.3);
    it.z = rand(-0.3, 0.3);
    it.dx = rand(-0.25, 0.35);
  };
  for (let k = 0; k < count; k++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({
      map: tex, color: 0x8a7468, transparent: true, opacity: 0, depthWrite: false,
    }));
    scene.add(s);
    const it = { s };
    reset(it, true);
    items.push(it);
  }
  return {
    update(dt, t) {
      for (const it of items) {
        it.age += dt;
        if (it.age > it.life) reset(it, false);
        const k = it.age / it.life;
        it.s.position.set(it.x + it.dx * k * 3 + Math.sin(t * 0.5 + it.life) * 0.2, 2.9 + k * 4.2, it.z);
        const sc = 0.8 + k * 3.2;
        it.s.scale.set(sc, sc, 1);
        it.s.material.opacity = Math.sin(Math.PI * k) * 0.09;
      }
    },
  };
}

/* ------------------------------------------------------------ scena */

export async function initHero(canvas, container) {
  const renderer = makeRenderer(canvas);
  renderer.shadowMap.enabled = !LOW;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  const BG = new THREE.Color(0x140b07);
  scene.background = BG;
  scene.fog = new THREE.Fog(BG, 10, 24);
  scene.environment = studioEnv(renderer, { fire: true });
  scene.environmentIntensity = 0.35;

  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 60);

  let bloom = null;
  if (!LOW) {
    const { createBloom } = await import('./post.js');
    bloom = createBloom(renderer, scene, camera, { strength: 0.38, radius: 0.5, threshold: 1.1 });
  }
  const HDR = bloom ? 1 : 0; // extra brightness only matters when bloom is on

  // luci
  scene.add(new THREE.HemisphereLight(0x8a6450, 0x120a06, 0.7));
  const key = new THREE.DirectionalLight(0xffd9a8, 1.5);
  key.position.set(-5, 8, 6);
  key.castShadow = !LOW;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 30 });
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.normalBias = 0.03;
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xff8a40, 1.4);
  rim.position.set(4, 5, -7);
  scene.add(rim);
  const fireLight = new THREE.PointLight(0xff7a2a, 32, 14, 2);
  fireLight.position.set(0, 3.0, 0);
  scene.add(fireLight);
  const innerLight = new THREE.PointLight(0xff5a10, 9, 3, 2);
  innerLight.position.set(0, 1.5, 0);
  scene.add(innerLight);

  // pavimento in cotto
  const floor = floorMaps(24);
  const ground = new THREE.Mesh(
    new THREE.CircleGeometry(30, 64),
    new THREE.MeshStandardMaterial({ map: floor.map, bumpMap: floor.bump, bumpScale: 0.8, roughness: 0.9 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.6;
  ground.receiveShadow = true;
  scene.add(ground);

  // basamento in mattoni
  const bricks = brickMaps([4, 1]);
  const stoneTop = new THREE.MeshStandardMaterial({ color: 0x4a3426, roughness: 0.85, bumpMap: floor.bump, bumpScale: 1 });
  const plinth = new THREE.Mesh(
    new THREE.CylinderGeometry(1.8, 1.95, 0.6, 8),
    [new THREE.MeshStandardMaterial({ map: bricks.map, bumpMap: bricks.bump, bumpScale: 3, roughness: 0.9 }), stoneTop, stoneTop]
  );
  plinth.position.y = -0.3;
  plinth.rotation.y = Math.PI / 8;
  plinth.castShadow = plinth.receiveShadow = true;
  scene.add(plinth);

  /* ---------------- tandoor */
  const clay = clayMaps(H, [1.0, 1.3]);
  const outer = new THREE.Mesh(
    wobblyLathe(OUTER, 96, { H, amp: 0.014, ampAt: (y) => (y > 2.4 ? 0.5 : 1) }),
    new THREE.MeshStandardMaterial({
      map: clay.map, bumpMap: clay.bump, bumpScale: 2.2, roughness: 0.9, side: THREE.DoubleSide,
    })
  );
  outer.castShadow = outer.receiveShadow = true;
  scene.add(outer);

  const inner = innerMaps(H, FLOOR + 0.02, 1.85);
  const innerMat = new THREE.MeshStandardMaterial({
    map: inner.map, bumpMap: clay.bump, bumpScale: 1.5, roughness: 0.95,
    emissive: 0xffffff, emissiveMap: inner.emissive, emissiveIntensity: 1.2, side: THREE.DoubleSide,
  });
  const innerWall = new THREE.Mesh(wobblyLathe(INNER, 96, { H, amp: 0.008 }), innerMat);
  innerWall.receiveShadow = true;
  scene.add(innerWall);

  // letto di brace + carboni
  const bed = new THREE.Mesh(
    new THREE.CircleGeometry(0.9, 48),
    new THREE.MeshBasicMaterial({ map: emberBedTexture(), toneMapped: false })
  );
  bed.rotation.x = -Math.PI / 2;
  bed.position.y = FLOOR + 0.005;
  scene.add(bed);

  const crack = emberCrackTexture();
  const coalMat = new THREE.MeshStandardMaterial({
    color: 0x1a1412, roughness: 0.95, emissive: 0xffffff, emissiveMap: crack, emissiveIntensity: 1.5,
  });
  const ashMat = new THREE.MeshStandardMaterial({
    color: 0x6b625c, roughness: 1, emissive: 0xff5a14, emissiveIntensity: 0.25,
  });
  const coalGeo = lumpGeometry(0.07, { detail: 1, amount: 0.35, stretch: [1.2, 0.7, 1] });
  const coalCount = LOW ? 40 : 90;
  const coals = new THREE.InstancedMesh(coalGeo, coalMat, coalCount);
  const ash = new THREE.InstancedMesh(coalGeo, ashMat, Math.floor(coalCount / 3));
  const dummy = new THREE.Object3D();
  const placeCoal = (mesh, n) => {
    for (let k = 0; k < n; k++) {
      const r = Math.sqrt(Math.random()) * 0.8;
      const a = rand(0, Math.PI * 2);
      dummy.position.set(Math.cos(a) * r, FLOOR + rand(0.02, 0.07), Math.sin(a) * r);
      dummy.rotation.set(rand(0, 6), rand(0, 6), rand(0, 6));
      dummy.scale.setScalar(rand(0.6, 1.4));
      dummy.updateMatrix();
      mesh.setMatrixAt(k, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
    scene.add(mesh);
  };
  placeCoal(coals, coalCount);
  placeCoal(ash, Math.floor(coalCount / 3));

  // naan attaccati alla parete interna
  for (let k = 0; k < 3; k++) {
    const { geometry, spots } = naanGeometry({ halfW: 0.19, front: 0.27, back: 0.23, thick: 0.028, bubbles: 7, rings: 10, segs: 40 });
    const maps = naanMaps(spots);
    const pos = geometry.attributes.position;
    const a0 = (k / 3) * Math.PI * 2 + 0.9;
    const Y0 = rand(1.72, 1.85);
    for (let n = 0; n < pos.count; n++) {
      const x = pos.getX(n);
      const y = pos.getY(n);
      const z = pos.getZ(n);
      const Y = Y0 + z;
      const R = innerRadius(Y) - 0.012 - y;
      const ang = a0 + x / R;
      pos.setXYZ(n, Math.cos(ang) * R, Y, Math.sin(ang) * R);
    }
    geometry.computeVertexNormals();
    const naan = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({
      map: maps.map, bumpMap: maps.bump, roughness: 0.85, side: THREE.DoubleSide,
      emissive: 0xff6a20, emissiveIntensity: 0.12,
    }));
    scene.add(naan);
  }

  // fuoco
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({
    map: softDotTexture(), color: 0xff7a2a, transparent: true, opacity: 0.3,
    blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false,
  }));
  halo.position.set(0, 2.85, 0);
  halo.scale.set(3.2, 3.2, 1);
  scene.add(halo);
  const flames = createFlames(scene, LOW ? 4 : 6);

  /* ---------------- spiedini */
  const steel = new THREE.MeshStandardMaterial({ color: 0x8c8784, metalness: 1, roughness: 0.48 });
  const char = foodMaps('#8c4220', [
    { color: 'rgba(30,10,4,A)', count: 160, r: [2, 9], alpha: [0.4, 0.9], bump: -0.6 },
    { color: 'rgba(200,110,60,A)', count: 80, r: [3, 10], alpha: [0.15, 0.35], bump: 0.4 },
    { color: 'rgba(255,190,120,A)', count: 60, r: [1, 3], alpha: [0.2, 0.4] },
  ]);
  const seekhMat = new THREE.MeshStandardMaterial({ map: char.map, bumpMap: char.bump, bumpScale: 2, roughness: 0.55 });
  const tikkaMaps = foodMaps('#c4441c', [
    { color: 'rgba(40,10,2,A)', count: 140, r: [2, 10], alpha: [0.4, 0.95], bump: -0.6 },
    { color: 'rgba(240,120,40,A)', count: 60, r: [4, 14], alpha: [0.2, 0.4] },
  ]);
  const tikkaMat = new THREE.MeshStandardMaterial({ map: tikkaMaps.map, bumpMap: tikkaMaps.bump, bumpScale: 2, roughness: 0.5 });
  const onionMat = new THREE.MeshStandardMaterial({ color: 0xe8c8b0, roughness: 0.5, emissive: 0x401000, emissiveIntensity: 0.2 });
  const pepperMat = new THREE.MeshStandardMaterial({ color: 0x2f6b1e, roughness: 0.4 });

  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * Math.PI * 2 + 0.6;
    const A = new THREE.Vector3(Math.cos(a) * 0.22, 1.3, Math.sin(a) * 0.22);
    const B = new THREE.Vector3(Math.cos(a) * 0.86, 3.4, Math.sin(a) * 0.86);
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, A.distanceTo(B), 6), steel);
    between(rod, A, B);
    rod.castShadow = true;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.013, 8, 18), steel);
    ring.position.copy(B);
    ring.quaternion.copy(rod.quaternion);
    ring.rotateX(Math.PI / 2);
    scene.add(rod, ring);

    if (k === 1) {
      // chicken tikka: pezzi irregolari alternati a cipolla e peperone
      const pieces = 5;
      for (let p = 0; p < pieces; p++) {
        const t = 0.4 + (p / (pieces - 1)) * 0.34;
        const at = A.clone().lerp(B, t);
        const veg = p % 2 === 1;
        const m = veg
          ? new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.025, 0.12), p === 1 ? onionMat : pepperMat)
          : new THREE.Mesh(lumpGeometry(0.085, { amount: 0.28, stretch: [1.1, 0.9, 1] }), tikkaMat);
        m.position.copy(at);
        m.quaternion.copy(rod.quaternion);
        m.rotateY(rand(0, 6));
        m.castShadow = true;
        scene.add(m);
      }
    } else {
      const kebab = new THREE.Mesh(seekhGeometry(0.085, 0.55), seekhMat);
      between(kebab, A.clone().lerp(B, 0.4), A.clone().lerp(B, 0.72));
      kebab.rotateY(rand(0, 6));
      kebab.castShadow = true;
      scene.add(kebab);
    }
  }

  /* ---------------- allestimento: piatto in ottone con naan, lota di rame */
  // piatto d'ottone inciso: profilo con bordo rialzato e cordone arrotolato
  const plateMaps = brassPlateMaps();
  const brass = new THREE.MeshStandardMaterial({
    color: 0xffffff, map: plateMaps.map, metalness: 1, roughness: 0.34, bumpMap: plateMaps.bump, bumpScale: 1.2,
  });
  const rimCurve = new THREE.SplineCurve([
    [0.66, 0], [0.74, 0.012], [0.8, 0.045], [0.85, 0.09], [0.88, 0.118], [0.9, 0.13],
  ].map(([x, y]) => new THREE.Vector2(x, y))).getPoints(24);
  const TR = 0.92;
  const trayGeo = new THREE.LatheGeometry([
    new THREE.Vector2(0.001, -0.02), new THREE.Vector2(0.6, -0.02), new THREE.Vector2(0.64, -0.005),
    ...rimCurve,
    // rolled bead on the lip
    ...Array.from({ length: 13 }, (_, k) => {
      const a = -Math.PI / 2 + (k / 12) * Math.PI * 1.6;
      return new THREE.Vector2(0.905 + Math.cos(a) * 0.016, 0.142 + Math.sin(a) * 0.016);
    }),
    new THREE.Vector2(0.875, 0.14), new THREE.Vector2(0.84, 0.11), new THREE.Vector2(0.78, 0.06),
    new THREE.Vector2(0.72, 0.03), new THREE.Vector2(0.66, 0.018), new THREE.Vector2(0.001, 0.018),
  ], 128);
  {
    const pos = trayGeo.attributes.position;
    const uv = trayGeo.attributes.uv;
    for (let n = 0; n < pos.count; n++) uv.setXY(n, pos.getX(n) / (2 * TR) + 0.5, pos.getZ(n) / (2 * TR) + 0.5);
  }
  const tray = new THREE.Mesh(trayGeo, brass);
  tray.position.set(2.75, -0.58, 1.15);
  tray.receiveShadow = tray.castShadow = true;
  scene.add(tray);

  // naan impilati: spessi, con il bordo gonfio, leggermente incurvati
  const naanY = -0.58 + 0.018;
  [
    { dx: -0.05, dz: 0.04, cup: 0.0, ry: 0.4 },
    { dx: 0.06, dz: -0.05, cup: -0.035, ry: 2.1 },
    { dx: -0.02, dz: 0.02, cup: -0.05, ry: 3.6 },
  ].forEach((o, k) => {
    const thick = 0.045;
    const { geometry, spots } = naanGeometry({ halfW: 0.34, front: 0.5, back: 0.42, thick, bubbles: 11, cup: o.cup });
    const maps = naanMaps(spots);
    const naan = new THREE.Mesh(geometry, new THREE.MeshPhysicalMaterial({
      map: maps.map, bumpMap: maps.bump, bumpScale: 1.5, roughness: 0.72,
      clearcoat: 0.18, clearcoatRoughness: 0.5, sheen: 0.5, sheenColor: 0xffd9a0, sheenRoughness: 0.6,
    }));
    naan.position.set(2.75 + o.dx, naanY + thick * 0.35 + k * 0.062 - o.cup * 0.35, 1.15 + o.dz);
    naan.rotation.set(rand(-0.03, 0.03), o.ry, rand(-0.03, 0.03));
    naan.castShadow = naan.receiveShadow = true;
    scene.add(naan);
  });
  // lota: smooth spun-copper profile (spline) + very light hammering
  const body = new THREE.SplineCurve([
    [0.2, 0.015], [0.26, 0.04], [0.35, 0.1], [0.41, 0.21], [0.425, 0.32], [0.39, 0.44],
    [0.29, 0.56], [0.18, 0.645], [0.135, 0.72], [0.14, 0.79], [0.175, 0.86], [0.222, 0.9],
  ].map(([x, y]) => new THREE.Vector2(x, y))).getPoints(90);
  const lotaProfile = [
    new THREE.Vector2(0.001, 0), new THREE.Vector2(0.185, 0), new THREE.Vector2(0.198, 0.006),
    ...body,
    new THREE.Vector2(0.228, 0.906), new THREE.Vector2(0.224, 0.914), new THREE.Vector2(0.212, 0.912),
    new THREE.Vector2(0.19, 0.89), new THREE.Vector2(0.15, 0.83), new THREE.Vector2(0.12, 0.75),
  ];
  const lotaMat = new THREE.MeshStandardMaterial({
    color: 0xc8703f, metalness: 1, roughness: 0.3, bumpMap: hammeredBump([9, 5]), bumpScale: 0.5,
  });
  const lota = new THREE.Mesh(new THREE.LatheGeometry(lotaProfile, 128), lotaMat);
  lota.position.set(-2.3, -0.6, -1.3);
  lota.castShadow = true;
  scene.add(lota);

  // spezie, scintille, fumo
  const spices = createSpiceOrbit(scene, {
    count: LOW ? 24 : 40, rMin: 2.3, rMax: 3.9, yMin: 0.2, yMax: 4.6, scale: [0.6, 0.95],
  });
  const sparks = createSparks(scene, LOW ? 70 : 160, 1 + HDR * 1.2);
  const smoke = createSmoke(scene, LOW ? 8 : 14);

  /* -------------------------------------------------- interazione */
  const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  if (!REDUCED) {
    window.addEventListener('pointermove', (e) => {
      mouse.tx = (e.clientX / window.innerWidth) * 2 - 1;
      mouse.ty = (e.clientY / window.innerHeight) * 2 - 1;
    }, { passive: true });
  }

  let pTarget = 0;
  let distScale = 1;
  let p = 0;
  const look = new THREE.Vector3();
  const ease = (x) => (x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2);

  function update({ dt, t, reduced }) {
    const adt = reduced ? 0 : dt;
    p += (pTarget - p) * (reduced ? 1 : 1 - Math.exp(-dt * 5));
    if (!reduced) {
      const km = 1 - Math.exp(-dt * 3);
      mouse.x += (mouse.tx - mouse.x) * km;
      mouse.y += (mouse.ty - mouse.y) * km;
    }
    const e = ease(p);
    const theta = -0.55 + e * 0.95 + mouse.x * 0.12;
    const radius = (9.6 - e * 3.6) * distScale;
    const height = 2.7 + e * 3.4 - mouse.y * 0.3;
    camera.position.set(Math.sin(theta) * radius, height, Math.cos(theta) * radius);
    look.set(0, 1.55 - e * 0.25, 0);
    camera.lookAt(look);

    const fl = reduced ? 1 : 0.86 + Math.sin(t * 13) * 0.06 + Math.sin(t * 7.3 + 1) * 0.07 + Math.sin(t * 23.1) * 0.04;
    const slow = reduced ? 1 : 0.85 + Math.sin(t * 1.3) * 0.1 + Math.sin(t * 2.9 + 2) * 0.05;
    fireLight.intensity = 32 * fl;
    innerLight.intensity = 9 * fl;
    bed.material.color.setScalar((0.85 + 0.2 * fl) * (1 + HDR * 0.5));
    coalMat.emissiveIntensity = (1.3 + HDR * 1.4) * slow;
    innerMat.emissiveIntensity = (1.0 + HDR * 0.6) * slow;
    halo.material.opacity = 0.2 * fl;
    flames.update(t, camera, fl * (1 + HDR * 0.2));

    spices.update(adt, t);
    sparks.update(adt, t);
    smoke.update(adt, t);
    return Math.abs(pTarget - p) > 0.0005;
  }

  function onResize(w, h) {
    const aspect = w / h;
    distScale = aspect < 1 ? Math.min(1.9, 1.15 / aspect) : 1;
    if (w > 900) camera.setViewOffset(w, h, -w * 0.17, 0, w, h);
    else camera.setViewOffset(w, h, 0, h * 0.2, w, h);
    bloom?.setSize(w, h);
  }

  const loop = createLoop({
    container, renderer, scene, camera, update, onResize, render: bloom ? bloom.render : undefined,
  });

  return {
    ready: loop.ready,
    setProgress(v) {
      pTarget = v;
      loop.kick();
    },
  };
}
