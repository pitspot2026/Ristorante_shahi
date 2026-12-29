import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import {
  makeRenderer, softDotTexture, createLoop, studioEnv, rand, LOW, REDUCED,
} from './utils.js';
import { createSpiceOrbit } from './props.js';
import {
  domeMaps, pizzaMaps, emberCrackTexture, emberBedTexture, brickMaps, floorMaps,
  hammeredBump, naanMaps, foodMaps, brassPlateMaps, woodMaps,
} from './textures.js';
import { wobblyLathe, naanGeometry, lumpGeometry, seekhGeometry } from './shapes.js';

const HEARTH = 0.57; // height of the cooking floor
const MOUTH_W = 0.58; // half width of the mouth
const MOUTH_LEG = 0.22; // straight part below the arch
const CHIMNEY = new THREE.Vector3(0, HEARTH + 2.1, 0); // where smoke and sparks come out

/* ------------------------------------------------------------ forno */

/** Hemispherical vault with uv.y proportional to the angle, so tile rows keep their height. */
function domeGeometry(r, h, amp) {
  const P = 44;
  const pts = Array.from({ length: P }, (_, k) => {
    const a = (k / (P - 1)) * (Math.PI / 2);
    return [Math.max(0.001, Math.cos(a) * r), Math.sin(a) * h];
  });
  const g = wobblyLathe(pts, 120, { H: h, amp });
  const uv = g.attributes.uv;
  for (let n = 0; n < uv.count; n++) uv.setY(n, (n % P) / (P - 1));
  return g;
}

/** Removes the triangles behind the brick arch (front = +z). */
function cutMouth(g) {
  const pos = g.attributes.position;
  const src = g.index.array;
  const out = [];
  const W = MOUTH_W + 0.1;
  for (let k = 0; k < src.length; k += 3) {
    const t = [src[k], src[k + 1], src[k + 2]];
    const x = t.reduce((s, n) => s + pos.getX(n), 0) / 3;
    const y = t.reduce((s, n) => s + pos.getY(n), 0) / 3;
    const z = t.reduce((s, n) => s + pos.getZ(n), 0) / 3;
    const inside = y < MOUTH_LEG ? Math.abs(x) < W : Math.hypot(x, y - MOUTH_LEG) < W;
    if (!(z > 0 && inside)) out.push(...t);
  }
  g.setIndex(out);
  return g;
}

function archGeometry(r0, r1, depth) {
  const s = new THREE.Shape();
  s.moveTo(-r1, 0);
  s.lineTo(-r1, MOUTH_LEG);
  s.absarc(0, MOUTH_LEG, r1, Math.PI, 0, true);
  s.lineTo(r1, 0);
  s.lineTo(r0, 0);
  s.lineTo(r0, MOUTH_LEG);
  s.absarc(0, MOUTH_LEG, r0, 0, Math.PI, false);
  s.lineTo(-r0, 0);
  return new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 32 });
}

/** One arch brick, centred on the +x axis: instances are rotated around the arch centre. */
function wedgeGeometry(r0, r1, angle, depth) {
  const a = angle / 2 - 0.012;
  const s = new THREE.Shape();
  s.absarc(0, 0, r1, -a, a, false);
  s.lineTo(Math.cos(a) * r0, Math.sin(a) * r0);
  s.absarc(0, 0, r0, a, -a, true);
  return new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 4 });
}

/**
 * Groups identical pieces (same geometry and material) into one InstancedMesh:
 * one draw call instead of one per piece. place(dummy, k) positions the k-th piece.
 */
function instanced(geometry, material, count, place, colors) {
  const mesh = new THREE.InstancedMesh(geometry, material, count);
  const d = new THREE.Object3D();
  for (let k = 0; k < count; k++) {
    d.position.set(0, 0, 0);
    d.rotation.set(0, 0, 0);
    d.scale.setScalar(1);
    place(d, k);
    d.updateMatrix();
    mesh.setMatrixAt(k, d.matrix);
    if (colors) mesh.setColorAt(k, colors(k));
  }
  return mesh;
}

let _tandoori;
/** Chicken marinated in yogurt and spices, charred at the edges. */
function tandooriMat() {
  if (_tandoori) return _tandoori;
  const maps = foodMaps('#c4441c', [
    { color: 'rgba(40,10,2,A)', count: 140, r: [2, 10], alpha: [0.4, 0.95], bump: -0.6 },
    { color: 'rgba(240,120,40,A)', count: 60, r: [4, 14], alpha: [0.2, 0.4] },
  ]);
  _tandoori = new THREE.MeshStandardMaterial({ map: maps.map, bumpMap: maps.bump, bumpScale: 2, roughness: 0.5 });
  return _tandoori;
}

let _topping;
/** Shared glossy material for peppers and chillies; the colour comes from each instance. */
function toppingMat() {
  return (_topping ||= new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 }));
}

/** Pizza Shahi: tomato, mozzarella, tandoori chicken, peppers and green chilli. */
function createPizza(R) {
  const grp = new THREE.Group();
  const geo = new THREE.LatheGeometry([
    [0.001, 0.022], [0.5, 0.022], [0.8, 0.024], [0.85, 0.045], [0.9, 0.075], [0.95, 0.075], [0.99, 0.05], [1, 0.025], [0.97, 0.004], [0.001, 0],
  ].map(([x, y]) => new THREE.Vector2(x * R, y * (R / 0.4))), 72);
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  const s = rand(0, 6);
  for (let n = 0; n < pos.count; n++) {
    const x = pos.getX(n);
    const z = pos.getZ(n);
    uv.setXY(n, x / (2 * R) + 0.5, z / (2 * R) + 0.5);
    const a = Math.atan2(z, x);
    const r = Math.hypot(x, z) / R;
    // hand-stretched outline, uneven rim
    const d = 1 + r * (0.02 * Math.sin(3 * a + s) + 0.012 * Math.sin(7 * a - s));
    const puff = r > 0.82 ? 1 + 0.25 * Math.sin(9 * a + s) * Math.sin(4 * a) : 1;
    pos.setXYZ(n, x * d, pos.getY(n) * puff, z * d);
  }
  geo.computeVertexNormals();
  const maps = pizzaMaps();
  // standard material: the clearcoat sheen was not visible at this distance
  grp.add(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({
    map: maps.map, bumpMap: maps.bump, bumpScale: 2, roughness: 0.55, side: THREE.DoubleSide,
  })));
  const top = 0.024 * (R / 0.4);
  const place = (max, y) => (d) => {
    const r = Math.sqrt(Math.random()) * max * R;
    const a = rand(0, Math.PI * 2);
    d.position.set(Math.cos(a) * r, top + y, Math.sin(a) * r);
    d.rotation.y = rand(0, 6);
  };
  // toppings: one draw call per kind instead of one per piece
  const chunk = lumpGeometry(0.08 * R, { amount: 0.35, stretch: [1.3, 0.6, 1] });
  grp.add(instanced(chunk, tandooriMat(), 11, (d, k) => {
    place(0.7, 0.02 * R)(d);
    d.scale.set(rand(0.85, 1.15), rand(0.85, 1.1), rand(0.85, 1.15)); // keeps the pieces irregular
  }));
  const strip = new THREE.TorusGeometry(0.13 * R, 0.016 * R, 5, 14, Math.PI * 0.8);
  strip.rotateX(-Math.PI / 2);
  const pepperColors = [new THREE.Color(0xc22a16), new THREE.Color(0xe0a020)];
  grp.add(instanced(strip, toppingMat(), 10, place(0.7, 0.014 * R), (k) => pepperColors[k % 2]));
  const ring = new THREE.TorusGeometry(0.03 * R, 0.011 * R, 5, 12);
  ring.rotateX(-Math.PI / 2);
  const greenColor = new THREE.Color(0x3f8a1e);
  grp.add(instanced(ring, toppingMat(), 9, place(0.74, 0.012 * R), () => greenColor));
  return grp;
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

function createFlames(parent, count, at) {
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
    const r = k === 0 ? 0 : rand(0.1, 0.24);
    m.position.set(at.x + Math.cos(a) * r, 0.05, at.z + Math.sin(a) * r);
    const s = rand(0.6, 0.85);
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
    const r = Math.random() * 0.12;
    const a = Math.random() * Math.PI * 2;
    vel[j] = rand(-0.25, 0.25);
    vel[j + 1] = rand(0.9, 2.4);
    vel[j + 2] = rand(-0.25, 0.25);
    life[i] = rand(1.0, 2.6);
    age[i] = initial ? Math.random() * life[i] : 0;
    pos[j] = Math.cos(a) * r + vel[j] * age[i];
    pos[j + 1] = CHIMNEY.y + vel[j + 1] * age[i];
    pos[j + 2] = CHIMNEY.z + Math.sin(a) * r + vel[j + 2] * age[i];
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
    it.x = rand(-0.1, 0.1);
    it.z = CHIMNEY.z + rand(-0.1, 0.1);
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
        it.s.position.set(it.x + it.dx * k * 3 + Math.sin(t * 0.5 + it.life) * 0.2 * k, CHIMNEY.y + 0.1 + k * 4.2, it.z);
        const sc = 0.35 + k * 3.2;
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
  renderer.shadowMap.type = THREE.PCFShadowMap;
  // forno, tavolo e cibi sono fermi (si muove solo la telecamera): l'ombra si calcola una volta sola
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  renderer.toneMappingExposure = LOW ? 1.5 : 1.1; // without bloom the scene looks darker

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
  scene.add(new THREE.HemisphereLight(0xa89080, 0x1a120c, 0.9));
  const key = new THREE.DirectionalLight(0xffe6c8, 2.3);
  key.position.set(-5, 8, 6);
  key.castShadow = !LOW;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 30 });
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.normalBias = 0.03;
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xffa468, 1.2);
  rim.position.set(4, 5, -7);
  scene.add(rim);
  const fireLight = new THREE.PointLight(0xff9448, 5, 9, 2);
  fireLight.position.set(0, HEARTH + 0.55, 1.75); // glow spilling out of the mouth
  scene.add(fireLight);
  const innerLight = new THREE.PointLight(0xff7a28, 6, 3, 2);
  innerLight.position.set(-0.4, HEARTH + 0.5, -0.2);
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

  // basamento in mattoni con piano di lavoro in pietra
  const bricks = brickMaps([4, 2]);
  const base = new THREE.Mesh(
    new THREE.BoxGeometry(3.6, 1.05, 4.0),
    new THREE.MeshStandardMaterial({ map: bricks.map, bumpMap: bricks.bump, bumpScale: 3, roughness: 0.9 })
  );
  base.position.set(0, -0.075, 0.35);
  const slab = new THREE.Mesh(
    new RoundedBoxGeometry(3.8, 0.12, 4.2, 3, 0.03),
    new THREE.MeshStandardMaterial({ color: 0x6b5444, roughness: 0.7, bumpMap: floor.bump, bumpScale: 0.4 })
  );
  slab.position.set(0, HEARTH - 0.06, 0.35);
  for (const m of [base, slab]) {
    m.castShadow = m.receiveShadow = true;
    scene.add(m);
  }

  /* ---------------- forno da pizza */
  const oven = new THREE.Group();
  oven.position.y = HEARTH;
  scene.add(oven);

  // cupola a mosaico, aperta davanti
  const tiles = domeMaps();
  const dome = new THREE.Mesh(
    cutMouth(domeGeometry(1.42, 1.34, 0.01)),
    new THREE.MeshPhysicalMaterial({
      map: tiles.map, bumpMap: tiles.bump, bumpScale: 2.5, roughness: 0.5,
      clearcoat: 0.35, clearcoatRoughness: 0.35, side: THREE.DoubleSide,
    })
  );
  dome.castShadow = dome.receiveShadow = true;
  oven.add(dome);

  // volta interna in mattoni refrattari, illuminata dal fuoco
  const vault = brickMaps([7, 3]);
  const innerMat = new THREE.MeshStandardMaterial({
    map: vault.map, bumpMap: vault.bump, bumpScale: 2, roughness: 0.95,
    emissive: 0xff5a18, emissiveMap: vault.map, emissiveIntensity: 1, side: THREE.DoubleSide,
  });
  oven.add(new THREE.Mesh(cutMouth(domeGeometry(1.3, 1.2, 0)), innerMat));

  // piano di cottura in pietra
  const stone = floorMaps(2);
  const hearth = new THREE.Mesh(
    new THREE.CircleGeometry(1.32, 48),
    new THREE.MeshStandardMaterial({ color: 0xffd2a8, map: stone.map, bumpMap: stone.bump, bumpScale: 0.8, roughness: 0.9, emissive: 0x5a1c06, emissiveIntensity: 0.5 })
  );
  hearth.rotation.x = -Math.PI / 2;
  hearth.position.y = 0.006;
  oven.add(hearth);

  // bocca: arco di mattoni
  const mortar = new THREE.Mesh(
    archGeometry(MOUTH_W + 0.012, MOUTH_W + 0.225, 0.68),
    new THREE.MeshStandardMaterial({ color: 0x5a4638, roughness: 1 })
  );
  mortar.position.z = 0.8;
  mortar.castShadow = mortar.receiveShadow = true;
  oven.add(mortar);
  const grain = foodMaps('#ffffff', [
    { color: 'rgba(60,24,10,A)', count: 260, r: [1, 5], alpha: [0.15, 0.4], bump: -0.4 },
    { color: 'rgba(30,14,8,A)', count: 14, r: [20, 60], alpha: [0.1, 0.3] },
  ]);
  for (const tx of [grain.map, grain.bump]) {
    tx.wrapS = tx.wrapT = THREE.RepeatWrapping;
    tx.repeat.set(2, 2);
  }
  const brickMat = new THREE.MeshStandardMaterial({ map: grain.map, bumpMap: grain.bump, bumpScale: 2, roughness: 0.88 });
  const dummy = new THREE.Object3D();
  const tint = new THREE.Color();
  const brickTint = () => tint.setHSL(rand(0.035, 0.055), rand(0.45, 0.6), rand(0.27, 0.38));
  const WEDGES = 13;
  const wedges = new THREE.InstancedMesh(wedgeGeometry(MOUTH_W, MOUTH_W + 0.24, Math.PI / WEDGES, 0.72), brickMat, WEDGES);
  for (let k = 0; k < WEDGES; k++) {
    dummy.position.set(0, MOUTH_LEG, 0.8);
    dummy.rotation.set(0, 0, ((k + 0.5) / WEDGES) * Math.PI);
    dummy.updateMatrix();
    wedges.setMatrixAt(k, dummy.matrix);
    wedges.setColorAt(k, brickTint());
  }
  const legs = new THREE.InstancedMesh(new THREE.BoxGeometry(0.24, MOUTH_LEG / 2 - 0.012, 0.72), brickMat, 4);
  for (let k = 0; k < 4; k++) {
    dummy.position.set((k % 2 ? 1 : -1) * (MOUTH_W + 0.12), (Math.floor(k / 2) + 0.5) * (MOUTH_LEG / 2), 0.8 + 0.36);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    legs.setMatrixAt(k, dummy.matrix);
    legs.setColorAt(k, brickTint());
  }
  for (const m of [wedges, legs]) {
    m.castShadow = m.receiveShadow = true;
    oven.add(m);
  }

  // canna fumaria in rame al centro della cupola
  const flueMat = new THREE.MeshStandardMaterial({ color: 0xb0623a, metalness: 1, roughness: 0.38, bumpMap: hammeredBump([4, 6]), bumpScale: 0.5 });
  const flue = new THREE.Mesh(new THREE.LatheGeometry([
    [0.3, 1.26], [0.3, 1.33], [0.2, 1.4], [0.165, 1.5], [0.16, 2.0], [0.185, 2.0], [0.185, 2.06], [0.15, 2.06], [0.14, 1.9],
  ].map(([x, y]) => new THREE.Vector2(x, y)), 40), flueMat);
  flue.material.side = THREE.DoubleSide;
  flue.castShadow = true;
  oven.add(flue);
  const cowl = new THREE.Mesh(new THREE.ConeGeometry(0.27, 0.16, 40), flueMat);
  cowl.position.y = 2.27;
  cowl.castShadow = true;
  oven.add(cowl);
  const stay = new THREE.CylinderGeometry(0.01, 0.01, 0.2, 6);
  for (let k = 0; k < 4; k++) {
    const m = new THREE.Mesh(stay, flueMat);
    const a = (k / 4) * Math.PI * 2 + 0.6;
    m.position.set(Math.cos(a) * 0.168, 2.12, Math.sin(a) * 0.168);
    oven.add(m);
  }

  /* ---------------- fuoco: brace e ceppi, di lato rispetto ai cibi */
  const FIRE = new THREE.Vector3(-0.3, 0, -0.55);
  const bed = new THREE.Mesh(
    new THREE.CircleGeometry(0.44, 32),
    new THREE.MeshBasicMaterial({ map: emberBedTexture(), toneMapped: false })
  );
  bed.rotation.x = -Math.PI / 2;
  bed.position.set(FIRE.x, 0.012, FIRE.z);
  oven.add(bed);
  const crack = emberCrackTexture();
  const coalMat = new THREE.MeshStandardMaterial({
    color: 0x1a1412, roughness: 0.95, emissive: 0xffffff, emissiveMap: crack, emissiveIntensity: 1.5,
  });
  const coalCount = LOW ? 30 : 60;
  const coals = new THREE.InstancedMesh(lumpGeometry(0.05, { detail: 1, amount: 0.35, stretch: [1.2, 0.7, 1] }), coalMat, coalCount);
  for (let k = 0; k < coalCount; k++) {
    const r = Math.sqrt(Math.random()) * 0.46;
    const a = rand(0, Math.PI * 2);
    dummy.position.set(FIRE.x + Math.cos(a) * r, rand(0.02, 0.06), FIRE.z + Math.sin(a) * r);
    dummy.rotation.set(rand(0, 6), rand(0, 6), rand(0, 6));
    dummy.scale.setScalar(rand(0.6, 1.4));
    dummy.updateMatrix();
    coals.setMatrixAt(k, dummy.matrix);
  }
  oven.add(coals);
  const logGeo = new THREE.CylinderGeometry(0.06, 0.07, 0.62, 10);
  [[0.4, 0.09, 0.1], [2.2, 0.1, -0.08], [1.3, 0.2, 0.16]].forEach(([ry, y, tilt]) => {
    const log = new THREE.Mesh(logGeo, coalMat);
    log.position.set(FIRE.x, y, FIRE.z);
    log.rotation.set(0, ry, Math.PI / 2 + tilt, 'YXZ');
    oven.add(log);
  });
  const flames = createFlames(oven, LOW ? 4 : 6, FIRE);

  const halo = new THREE.Sprite(new THREE.SpriteMaterial({
    map: softDotTexture(), color: 0xff7a2a, transparent: true, opacity: 0.2,
    blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false,
  }));
  halo.position.set(0, 0.45, 1.7);
  halo.scale.set(2.4, 2, 1);
  oven.add(halo);

  /* ---------------- dentro il forno: pizza e naan */
  const pizzaIn = createPizza(0.34);
  pizzaIn.position.set(0.16, 0.012, 0.42);
  oven.add(pizzaIn);
  const addNaan = (parent, opts, x, y, z, ry) => {
    const { geometry, spots } = naanGeometry(opts);
    const maps = naanMaps(spots);
    const naan = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({
      map: maps.map, bumpMap: maps.bump, bumpScale: 1.5, roughness: 0.68,
    }));
    naan.position.set(x, y, z);
    naan.rotation.set(rand(-0.03, 0.03), ry, rand(-0.03, 0.03));
    naan.castShadow = naan.receiveShadow = true;
    parent.add(naan);
  };
  addNaan(oven, { halfW: 0.2, front: 0.3, back: 0.25, thick: 0.035, bubbles: 7, rings: 12, segs: 48 }, 0.55, 0.025, -0.2, 0.9);

  /* ---------------- sul piano: pizza sulla pala, piastra con il grill */
  const LEDGE = 0.008;
  const peelWood = woodMaps([0.6, 0.6]);
  const peelMat = new THREE.MeshStandardMaterial({ color: 0xffd9a8, map: peelWood.map, bumpMap: peelWood.bump, bumpScale: 0.6, roughness: 0.7 });
  peelMat.color.multiplyScalar(2.4);
  const peel = new THREE.Group();
  const blade = new THREE.Mesh(new THREE.CylinderGeometry(0.47, 0.47, 0.025, 48), peelMat);
  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.025, 0.75), peelMat);
  handle.position.z = 0.75;
  peel.add(blade, handle);
  const pizzaOut = createPizza(0.4);
  pizzaOut.position.y = 0.014;
  peel.add(pizzaOut);
  peel.position.set(1.18, LEDGE + 0.013, 1.86);
  peel.rotation.y = 0.75;
  peel.traverse((o) => { o.castShadow = o.receiveShadow = true; });
  oven.add(peel);

  const iron = new THREE.MeshStandardMaterial({ color: 0x24211f, metalness: 0.7, roughness: 0.55, bumpMap: hammeredBump([3, 2]), bumpScale: 0.4 });
  const grill = new THREE.Group();
  const plate = new THREE.Mesh(new THREE.LatheGeometry([
    [0.001, 0], [0.4, 0], [0.46, 0.05], [0.47, 0.055], [0.465, 0.065], [0.4, 0.022], [0.001, 0.022],
  ].map(([x, y]) => new THREE.Vector2(x, y)), 56), iron);
  plate.scale.x = 1.25;
  grill.add(plate);
  const char = foodMaps('#8c4220', [
    { color: 'rgba(30,10,4,A)', count: 160, r: [2, 9], alpha: [0.4, 0.9], bump: -0.6 },
    { color: 'rgba(200,110,60,A)', count: 80, r: [3, 10], alpha: [0.15, 0.35], bump: 0.4 },
    { color: 'rgba(255,190,120,A)', count: 60, r: [1, 3], alpha: [0.2, 0.4] },
  ]);
  const seekhMat = new THREE.MeshStandardMaterial({ map: char.map, bumpMap: char.bump, bumpScale: 2, roughness: 0.55 });
  const tikkaMat = tandooriMat();
  grill.add(instanced(seekhGeometry(0.055, 0.42), seekhMat, 3, (d, k) => {
    d.position.set(-0.2 + rand(-0.02, 0.02), 0.075, -0.18 + k * 0.15);
    d.rotation.set(0, rand(0, 6), Math.PI / 2 + rand(-0.04, 0.04), 'ZYX');
  }));
  grill.add(instanced(lumpGeometry(0.075, { amount: 0.28, stretch: [1.1, 0.8, 1] }), tikkaMat, 7, (d, k) => {
    const a = (k / 6) * Math.PI * 2;
    const r = k === 6 ? 0 : 0.13;
    d.position.set(0.27 + Math.cos(a) * r, k === 6 ? 0.13 : 0.07, Math.sin(a) * r * 1.3);
    d.rotation.set(rand(-0.3, 0.3), rand(0, 6), rand(-0.3, 0.3)); // each piece shows a different side
  }));
  const onionMat = new THREE.MeshStandardMaterial({ color: 0xdcb4c8, roughness: 0.45 });
  grill.add(instanced(new THREE.TorusGeometry(0.055, 0.008, 6, 24), onionMat, 5, (d) => {
    d.position.set(rand(-0.3, 0.2), 0.04, 0.27 + rand(-0.03, 0.03));
    d.rotation.x = Math.PI / 2 + rand(-0.3, 0.3);
  }));
  grill.position.set(-1.12, LEDGE, 1.86);
  grill.rotation.y = 0.15;
  grill.traverse((o) => { o.castShadow = o.receiveShadow = true; });
  oven.add(grill);

  /* ---------------- allestimento: tavolino con piatto in ottone e naan, lota di rame */
  const tableWood = woodMaps([1, 1]);
  const table = new THREE.Mesh(
    new THREE.CylinderGeometry(1.04, 0.98, 0.42, 56),
    new THREE.MeshStandardMaterial({ map: tableWood.map, bumpMap: tableWood.bump, bumpScale: 1.2, roughness: 0.6 })
  );
  table.position.set(3.05, -0.39, 1.25);
  table.castShadow = table.receiveShadow = true;
  scene.add(table);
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
  tray.position.set(3.05, -0.16, 1.25);
  tray.receiveShadow = tray.castShadow = true;
  scene.add(tray);

  // naan impilati: spessi, con il bordo gonfio, leggermente incurvati
  const naanY = -0.16 + 0.018;
  [
    { dx: -0.05, dz: 0.04, cup: 0.0, ry: 0.4 },
    { dx: 0.06, dz: -0.05, cup: -0.035, ry: 2.1 },
    { dx: -0.02, dz: 0.02, cup: -0.05, ry: 3.6 },
  ].forEach((o, k) => {
    const thick = 0.045;
    addNaan(
      scene, { halfW: 0.34, front: 0.5, back: 0.42, thick, bubbles: 11, cup: o.cup },
      3.05 + o.dx, naanY + thick * 0.35 + k * 0.062 - o.cup * 0.35, 1.25 + o.dz, o.ry
    );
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
  lota.position.set(-2.6, -0.6, 0.6);
  lota.castShadow = true;
  scene.add(lota);

  // spezie, scintille, fumo
  const before = new Set(scene.children);
  const spices = createSpiceOrbit(scene, {
    count: LOW ? 20 : 30, rMin: 2.7, rMax: 3.8, yMin: 1.1, yMax: 4.6, scale: [0.6, 0.95],
  });
  // le spezie volano in aria: la loro ombra non si vede, ma costerebbe un disegno in più a fotogramma
  scene.children.filter((o) => !before.has(o)).forEach((o) => o.traverse((m) => (m.castShadow = false)));
  const sparks = createSparks(scene, LOW ? 20 : 45, 1 + HDR * 1.2);
  const smoke = createSmoke(scene, LOW ? 6 : 10);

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
    // from a side view of the whole oven to the front, looking into the mouth
    const theta = -0.55 + e * 0.6 + mouse.x * 0.12;
    const radius = (9.6 - e * 4.1) * distScale;
    const height = 2.7 - e * 0.6 - mouse.y * 0.3;
    camera.position.set(Math.sin(theta) * radius, height, Math.cos(theta) * radius);
    look.set(0, 1.3 - e * 0.3, 0);
    camera.lookAt(look);

    const fl = reduced ? 1 : 0.86 + Math.sin(t * 13) * 0.06 + Math.sin(t * 7.3 + 1) * 0.07 + Math.sin(t * 23.1) * 0.04;
    const slow = reduced ? 1 : 0.85 + Math.sin(t * 1.3) * 0.1 + Math.sin(t * 2.9 + 2) * 0.05;
    fireLight.intensity = 5 * fl;
    innerLight.intensity = 6 * fl;
    bed.material.color.setScalar((0.85 + 0.2 * fl) * (1 + HDR * 0.5));
    coalMat.emissiveIntensity = (1.3 + HDR * 1.4) * slow;
    innerMat.emissiveIntensity = (1.0 + HDR * 0.6) * slow;
    halo.material.opacity = 0.2 * fl;
    flames.update(t, camera, fl * (HDR ? 0.5 : 1)); // bloom adds its own brightness

    spices.update(adt, t);
    sparks.update(adt, t);
    smoke.update(adt, t);
    return Math.abs(pTarget - p) > 0.0005;
  }

  function onResize(w, h) {
    const aspect = w / h;
    distScale = aspect < 1 ? Math.min(1.9, 1.15 / aspect) : 1;
    scene.fog.near = 10 * distScale; // on phones the camera is further away
    scene.fog.far = 24 * distScale;
    if (w > 900) camera.setViewOffset(w, h, -w * 0.17, 0, w, h);
    else camera.setViewOffset(w, h, 0, h * 0.2, w, h);
    bloom?.setSize(w, h);
  }

  const loop = createLoop({
    container, renderer, scene, camera, update, onResize,
    render: bloom ? bloom.render : undefined,
    compileTarget: bloom ? bloom.target : null,
  });

  return {
    ready: loop.ready,
    setProgress(v) {
      pTarget = v;
      loop.kick();
    },
  };
}
