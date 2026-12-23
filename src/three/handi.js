import * as THREE from 'three';
import { makeRenderer, canvasTexture, createLoop, envTexture, rand, LOW } from './utils.js';
import { createSteam, riceGrains, createSpiceOrbit, leafGeometry } from './props.js';

const V2 = (x, y) => new THREE.Vector2(x, y);

export function initHandi(canvas, container) {
  const renderer = makeRenderer(canvas, { alpha: true });
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  scene.environment = envTexture(renderer);
  scene.environmentIntensity = 0.9;

  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 50);

  scene.add(new THREE.HemisphereLight(0xffe0c0, 0x2a160c, 0.8));
  const key = new THREE.DirectionalLight(0xffd8a8, 2);
  key.position.set(-3, 5, 4);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xff9040, 1.5);
  rim.position.set(3, 2, -4);
  scene.add(rim);

  const pot = new THREE.Group();
  scene.add(pot);

  const copper = new THREE.MeshStandardMaterial({ color: 0xc8703f, metalness: 1, roughness: 0.3 });
  const brass = new THREE.MeshStandardMaterial({ color: 0xd8aa48, metalness: 1, roughness: 0.28 });

  const body = new THREE.Mesh(
    new THREE.LatheGeometry([
      [0.001, 0], [0.55, 0], [0.92, 0.14], [1.14, 0.48], [1.12, 0.84], [0.96, 1.08], [0.86, 1.18],
      [0.9, 1.3], [0.96, 1.34], [0.92, 1.37], [0.84, 1.31], [0.8, 1.18], [0.001, 1.18],
    ].map(([x, y]) => V2(x, y)), 64),
    copper
  );
  pot.add(body);

  const band = new THREE.Mesh(new THREE.TorusGeometry(1.135, 0.03, 8, 64), brass);
  band.rotation.x = Math.PI / 2;
  band.position.y = 0.66;
  pot.add(band);

  [-1, 1].forEach((side) => {
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.035, 8, 20, Math.PI), brass);
    handle.position.set(side * 1.04, 1.0, 0);
    handle.rotation.set(0, side > 0 ? Math.PI / 2 : -Math.PI / 2, 0);
    pot.add(handle);
  });

  // biryani in superficie
  const surfY = 1.2;
  const rice = new THREE.Mesh(
    new THREE.SphereGeometry(1, 40, 12, 0, Math.PI * 2, 0, Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: 0xe9c77a, roughness: 0.75 })
  );
  rice.scale.set(0.86, 0.14, 0.86);
  rice.position.y = surfY - 0.04;
  pot.add(rice);
  const sample = () => {
    const r = Math.sqrt(Math.random()) * 0.82;
    const a = rand(0, Math.PI * 2);
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    const y = surfY - 0.04 + 0.14 * Math.sqrt(Math.max(0, 1 - (r / 0.86) ** 2)) + 0.012;
    return { pos: new THREE.Vector3(x, y, z), normal: new THREE.Vector3(0, 1, 0) };
  };
  pot.add(riceGrains(LOW ? 260 : 520, sample));
  const herb = new THREE.MeshStandardMaterial({ color: 0x3f8a2e, roughness: 0.6, side: THREE.DoubleSide });
  const leaf = leafGeometry(0.13, 0.06);
  for (let k = 0; k < 9; k++) {
    const { pos } = sample();
    const m = new THREE.Mesh(leaf, herb);
    m.position.copy(pos).setY(pos.y + 0.01);
    m.rotation.set(-Math.PI / 2 + rand(-0.3, 0.3), 0, rand(0, 6));
    pot.add(m);
  }

  // ombra di contatto finta
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(3.4, 3.4),
    new THREE.MeshBasicMaterial({
      map: canvasTexture(128, 128, (ctx, w) => {
        const g = ctx.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
        g.addColorStop(0, 'rgba(0,0,0,0.65)');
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
    count: LOW ? 8 : 14, origin: new THREE.Vector3(0, 1.4, 0),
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

  createLoop({ container, renderer, scene, camera, update, onResize });
}
