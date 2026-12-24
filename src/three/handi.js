import * as THREE from 'three';
import { MeshSurfaceSampler } from 'three/addons/math/MeshSurfaceSampler.js';
import { makeRenderer, canvasTexture, createLoop, studioEnv, rand, LOW } from './utils.js';
import { createSteam, riceGrains, createSpiceOrbit, leafGeometry, makeSpice } from './props.js';
import { copperMaps, tinMaps, engravedBandMaps, riceBaseMaps, foodMaps } from './textures.js';
import { lumpGeometry } from './shapes.js';

const V2 = (x, y) => new THREE.Vector2(x, y);

export function initHandi(canvas, container) {
  const renderer = makeRenderer(canvas, { alpha: true });
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  scene.environment = studioEnv(renderer);
  scene.environmentIntensity = 1.0;

  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 50);

  scene.add(new THREE.HemisphereLight(0xffe0c0, 0x2a160c, 0.5));
  const key = new THREE.DirectionalLight(0xffd8a8, 2.2);
  key.position.set(-3, 5, 4);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xff9040, 1.6);
  rim.position.set(3, 2, -4);
  scene.add(rim);

  const pot = new THREE.Group();
  scene.add(pot);

  /* ---------------------------------------------------------- corpo in rame */
  // profilo esterno: fondo piatto, pancia larga, collo stretto, bordo svasato
  const body = new THREE.SplineCurve([
    V2(0.001, 0), V2(0.42, 0), V2(0.64, 0.035), V2(0.87, 0.14), V2(1.04, 0.31), V2(1.125, 0.5),
    V2(1.125, 0.66), V2(1.065, 0.84), V2(0.975, 0.98), V2(0.895, 1.08), V2(0.872, 1.16),
    V2(0.9, 1.24), V2(0.948, 1.285),
  ]).getSpacedPoints(96);
  // bordo arrotolato (cordone) che chiude verso l'interno
  const bead = [];
  const bc = V2(0.958, 1.305);
  for (let k = 1; k <= 14; k++) {
    const a = -Math.PI / 2.6 + (k / 14) * (Math.PI + Math.PI / 2.6);
    bead.push(V2(bc.x + Math.cos(a) * 0.032, bc.y + Math.sin(a) * 0.032));
  }
  const outerPts = [...body, ...bead];
  const rAt = (y) => {
    for (let k = 1; k < body.length; k++) {
      if (body[k].y >= y) {
        const p = body[k - 1];
        const q = body[k];
        return p.x + ((y - p.y) / (q.y - p.y || 1)) * (q.x - p.x);
      }
    }
    return body[body.length - 1].x;
  };

  const cu = copperMaps(outerPts.map((p) => p.y));
  const copper = new THREE.MeshPhysicalMaterial({
    color: 0xffffff, map: cu.map, metalness: 1, roughness: 1, roughnessMap: cu.rough,
    bumpMap: cu.bump, bumpScale: 2.4, clearcoat: 0.25, clearcoatRoughness: 0.35,
  });
  const outer = new THREE.Mesh(new THREE.LatheGeometry(outerPts, 96), copper);
  pot.add(outer);

  // interno stagnato (kalai): visibile tra il bordo e il riso
  const innerPts = [
    V2(bc.x - 0.032, bc.y), V2(0.9, 1.27), V2(0.874, 1.22), V2(0.85, 1.16), V2(0.836, 1.08), V2(0.836, 1.0), V2(0.001, 1.0),
  ];
  const tin = tinMaps();
  const inner = new THREE.Mesh(
    new THREE.LatheGeometry(new THREE.SplineCurve(innerPts.slice(0, 6)).getSpacedPoints(24).concat([innerPts[6]]), 96),
    new THREE.MeshStandardMaterial({ map: tin.map, bumpMap: tin.bump, bumpScale: 0.6, metalness: 0.9, roughness: 0.38, side: THREE.DoubleSide })
  );
  pot.add(inner);

  /* ---------------------------------------------------------- ottone: fascia, maniglie, rivetti */
  const bandMaps = engravedBandMaps(12);
  const brass = new THREE.MeshPhysicalMaterial({ color: 0xd9a948, metalness: 1, roughness: 0.3, clearcoat: 0.3 });
  const bandY = 0.585;
  const bandR = Math.max(rAt(bandY - 0.06), rAt(bandY), rAt(bandY + 0.06)) + 0.006;
  const band = new THREE.Mesh(
    new THREE.CylinderGeometry(bandR, bandR, 0.13, 128, 1, true),
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff, map: bandMaps.map, bumpMap: bandMaps.bump, bumpScale: 1.4,
      metalness: 1, roughness: 0.32, clearcoat: 0.3,
    })
  );
  band.position.y = bandY;
  pot.add(band);
  for (const dy of [-0.068, 0.068]) {
    const edge = new THREE.Mesh(new THREE.TorusGeometry(bandR, 0.009, 8, 128), brass);
    edge.rotation.x = Math.PI / 2;
    edge.position.y = bandY + dy;
    pot.add(edge);
  }
  const rivetGeo = new THREE.SphereGeometry(0.016, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2);
  for (let k = 0; k < 16; k++) {
    const a = (k / 16) * Math.PI * 2;
    const rv = new THREE.Mesh(rivetGeo, brass);
    rv.position.set(Math.cos(a) * bandR, bandY, Math.sin(a) * bandR);
    rv.lookAt(rv.position.x * 2, bandY, rv.position.z * 2);
    rv.rotateX(Math.PI / 2);
    pot.add(rv);
  }

  // maniglie ad anello: occhiello rivettato sul collo, anello che poggia sulla spalla
  const lugY = 1.02;
  const lugR = rAt(lugY);
  const plateGeo = new THREE.BoxGeometry(0.026, 0.16, 0.12);
  const loopGeo = new THREE.TorusGeometry(0.032, 0.012, 8, 20);
  const ringGeo = new THREE.TorusGeometry(0.15, 0.019, 12, 48);
  const smallRivet = new THREE.SphereGeometry(0.011, 8, 6);
  [0, Math.PI].forEach((phi) => {
    const h = new THREE.Group();
    h.rotation.y = phi;
    const plate = new THREE.Mesh(plateGeo, brass);
    plate.position.set(lugR + 0.01, lugY, 0);
    plate.rotation.z = 0.6; // segue la pendenza del collo
    h.add(plate);
    for (const dz of [-0.035, 0.035]) {
      const r = new THREE.Mesh(smallRivet, brass);
      r.position.set(lugR + 0.026, lugY + 0.045, dz);
      h.add(r);
    }
    const loop = new THREE.Mesh(loopGeo, brass);
    loop.position.set(lugR + 0.045, lugY - 0.02, 0);
    h.add(loop);
    const pivot = new THREE.Group();
    pivot.position.set(lugR + 0.05, lugY - 0.05, 0);
    pivot.rotation.z = 0.72; // inclinato verso l'esterno: appoggiato sulla spalla
    const ring = new THREE.Mesh(ringGeo, brass);
    ring.position.y = -0.15;
    ring.rotation.y = Math.PI / 2;
    pivot.add(ring);
    h.add(pivot);
    pot.add(h);
  });

  /* ---------------------------------------------------------- biryani in superficie */
  const surfY = 1.12;
  const RR = 0.842;
  const riceGeo = new THREE.RingGeometry(0.001, RR, 72, 18);
  riceGeo.rotateX(-Math.PI / 2);
  {
    const pos = riceGeo.attributes.position;
    const s1 = rand(0, 6);
    for (let n = 0; n < pos.count; n++) {
      const x = pos.getX(n);
      const z = pos.getZ(n);
      const r = Math.hypot(x, z) / RR;
      const dome = 0.075 * (1 - r * r);
      const lumps = 0.018 * Math.sin(x * 9 + s1) * Math.sin(z * 8 - s1) + 0.01 * Math.sin(x * 23 + z * 19);
      const climb = 0.03 * THREE.MathUtils.smoothstep(r, 0.86, 1); // il riso risale lungo la parete
      pos.setY(n, surfY + dome + lumps + climb);
    }
    riceGeo.computeVertexNormals();
  }
  const rb = riceBaseMaps([4, 4]);
  const riceBed = new THREE.Mesh(riceGeo, new THREE.MeshStandardMaterial({ map: rb.map, bumpMap: rb.bump, bumpScale: 1.2, roughness: 0.75 }));
  pot.add(riceBed);

  const sampler = new MeshSurfaceSampler(riceBed).build();
  const sample = () => {
    const pos = new THREE.Vector3();
    const normal = new THREE.Vector3();
    // niente chicchi sul bordo estremo: sporgerebbero attraverso la parete
    do sampler.sample(pos, normal);
    while (Math.hypot(pos.x, pos.z) > RR - 0.07);
    pos.addScaledVector(normal, rand(0.004, 0.022));
    return { pos, normal };
  };
  const p1 = rand(0, 6);
  const riceColor = (p) => {
    const f = Math.sin(p.x * 5 + p1) + Math.sin(p.z * 4.3 - p1) + Math.sin((p.x - p.z) * 7);
    const r = Math.random();
    if (f > 1.1) return r < 0.55 ? 0xf2a93a : r < 0.8 ? 0xe07a2c : 0xf6efe0;
    if (f > 0.3) return r < 0.4 ? 0xf2c060 : 0xf5ecdb;
    return r < 0.08 ? 0xe9b250 : r < 0.15 ? 0xd9c7a0 : 0xf7f1e4;
  };
  pot.add(riceGrains(LOW ? 900 : 1900, sample, riceColor));

  // pollo in masala, semi-sepolto
  const meatMaps = foodMaps('#9a5a2e', [
    { color: 'rgba(196,120,60,A)', count: 40, r: [6, 22], alpha: [0.3, 0.6] },
    { color: 'rgba(60,26,8,A)', count: 90, r: [2, 8], alpha: [0.4, 0.8], bump: -0.6 },
    { color: 'rgba(230,170,110,A)', count: 60, r: [1, 3], alpha: [0.3, 0.5], bump: 0.4 },
  ]);
  const meat = new THREE.MeshStandardMaterial({ map: meatMaps.map, bumpMap: meatMaps.bump, bumpScale: 2.5, roughness: 0.72 });
  const chunks = [0, 1, 2].map(() => lumpGeometry(0.12, { amount: 0.42, stretch: [1.3, 0.7, 1.05] }));
  for (let k = 0; k < 6; k++) {
    const { pos, normal } = sample();
    const m = new THREE.Mesh(chunks[k % 3], meat);
    m.position.copy(pos).addScaledVector(normal, -0.06);
    m.rotation.set(rand(0, 6), rand(0, 6), rand(0, 6));
    pot.add(m);
  }
  // spezie intere
  for (const [type, sc] of [['starAnise', 0.36], ['bayLeaf', 0.4], ['cardamom', 0.65], ['clove', 0.6], ['cinnamon', 0.32]]) {
    const { pos, normal } = sample();
    const sp = makeSpice(type);
    sp.scale.setScalar(sc);
    sp.position.copy(pos);
    sp.lookAt(pos.clone().add(normal));
    sp.rotateX(type === 'bayLeaf' || type === 'starAnise' ? 0 : Math.PI / 2);
    pot.add(sp);
  }
  // cipolla fritta (birista)
  const onion = new THREE.MeshStandardMaterial({ color: 0x6e3410, roughness: 0.55 });
  const strand = new THREE.TorusGeometry(0.045, 0.007, 4, 12, Math.PI * 1.2);
  for (let k = 0; k < 30; k++) {
    const { pos } = sample();
    const m = new THREE.Mesh(strand, onion);
    m.position.copy(pos);
    m.rotation.set(rand(0, 6), rand(0, 6), rand(0, 6));
    pot.add(m);
  }
  // menta e coriandolo
  const mint = new THREE.MeshStandardMaterial({ color: 0x3f8a2e, roughness: 0.55, side: THREE.DoubleSide });
  const cori = new THREE.MeshStandardMaterial({ color: 0x5aa23a, roughness: 0.6, side: THREE.DoubleSide });
  const leafBig = leafGeometry(0.11, 0.055);
  const leafSmall = leafGeometry(0.06, 0.04);
  for (let k = 0; k < 14; k++) {
    const { pos, normal } = sample();
    const m = new THREE.Mesh(k % 2 ? leafSmall : leafBig, k % 2 ? cori : mint);
    m.position.copy(pos).addScaledVector(normal, 0.008);
    m.lookAt(m.position.clone().add(normal));
    m.rotateZ(rand(0, 6));
    m.rotateX(rand(-0.3, 0.3));
    pot.add(m);
  }

  /* ---------------------------------------------------------- ombra di contatto finta */
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(3.4, 3.4),
    new THREE.MeshBasicMaterial({
      map: canvasTexture(128, 128, (ctx, w) => {
        const g = ctx.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
        g.addColorStop(0, 'rgba(0,0,0,0.7)');
        g.addColorStop(0.45, 'rgba(0,0,0,0.35)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, w);
      }),
      transparent: true, depthWrite: false,
    })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.002;
  scene.add(shadow);

  const steam = createSteam(scene, {
    count: LOW ? 8 : 14, origin: new THREE.Vector3(0, 1.3, 0),
    spread: 0.4, height: 2.2, size: [0.4, 1.4], opacity: 0.16, speed: 0.4,
  });
  const spices = createSpiceOrbit(scene, {
    count: LOW ? 8 : 14, rMin: 1.7, rMax: 2.6, yMin: 0.3, yMax: 2.4, scale: [0.8, 1.1],
  });

  function update({ dt, t, reduced }) {
    const adt = reduced ? 0 : dt;
    pot.rotation.y += adt * 0.15;
    steam.update(adt, t);
    spices.update(adt, t);
    return false;
  }

  function onResize(w, h) {
    const tanHalf = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const dist = Math.max(2.3 / tanHalf, 3.0 / (tanHalf * (w / h)));
    camera.position.set(0, dist * 0.42, dist * 0.9);
    camera.lookAt(0, 1.0, 0);
  }

  return createLoop({ container, renderer, scene, camera, update, onResize });
}
