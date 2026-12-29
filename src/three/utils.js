import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { REDUCED, LOW } from '../env.js';

export { REDUCED, LOW };

export const rand = (a, b) => a + Math.random() * (b - a);
export const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

export function makeRenderer(canvas, { alpha = false } = {}) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: !LOW,
    alpha,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, LOW ? 1.25 : 1.75));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1;
  return renderer;
}

export function envTexture(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const tex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();
  return tex;
}

/**
 * Warm "studio" environment for reflections: a dark room with a big soft
 * box overhead and a few warm strips, so metals pick up believable highlights.
 */
export function studioEnv(renderer, { fire = false } = {}) {
  const s = new THREE.Scene();
  const room = new THREE.Mesh(
    new THREE.BoxGeometry(24, 14, 24),
    new THREE.MeshBasicMaterial({ color: 0x24160e, side: THREE.BackSide })
  );
  room.position.y = 5;
  s.add(room);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(24, 24), new THREE.MeshBasicMaterial({ color: 0x3a2418 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -1.9;
  s.add(floor);
  const panel = (w, h, color, k, x, y, z) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), side: THREE.DoubleSide })
    );
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    s.add(m);
  };
  panel(9, 6, 0xffe4c0, 5, -4, 10, 3);
  panel(3, 9, 0xffb070, 2.6, 10, 3, -4);
  panel(12, 2, 0xfff2e0, 1.4, 0, 5, -10);
  panel(4, 5, 0xffcf90, 1.6, -10, 2, -5);
  if (fire) panel(4, 3, 0xff7a2a, 4, 0, 1, 0.01);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const tex = pmrem.fromScene(s, 0.02).texture;
  pmrem.dispose();
  return tex;
}

export function canvasTexture(w, h, draw, { repeat, srgb = true } = {}) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  if (repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat[0], repeat[1]);
  }
  return t;
}

let _dot;
export function softDotTexture() {
  if (_dot) return _dot;
  _dot = canvasTexture(64, 64, (ctx, w) => {
    const g = ctx.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.35, 'rgba(255,255,255,0.45)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, w);
  });
  return _dot;
}

/** Speckle noise (grayscale) used to give food surfaces some texture. */
let _noise;
export function noiseTexture() {
  if (_noise) return _noise;
  _noise = canvasTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#d8d8d8';
    ctx.fillRect(0, 0, w, h);
    for (let n = 0; n < 2600; n++) {
      const v = Math.floor(rand(150, 255));
      ctx.fillStyle = `rgba(${v},${v},${v},${rand(0.2, 0.6)})`;
      ctx.beginPath();
      ctx.arc(Math.random() * w, Math.random() * h, rand(0.6, 3), 0, Math.PI * 2);
      ctx.fill();
    }
  }, { repeat: [1, 1] });
  return _noise;
}

/**
 * Render loop that only runs while the canvas is on screen.
 * With reduced motion it renders on demand (scroll / pointer / resize).
 * update({dt, t, reduced}) returns true while something is still settling.
 */
export function createLoop({ container, renderer, scene, camera, update, onResize, render, compileTarget = null }) {
  let visible = false;
  let raf = 0;
  let last = 0;
  let t = 0;

  // Risoluzione adattiva: se la scheda grafica non regge (meno di ~40 fotogrammi al secondo),
  // la risoluzione del 3D scende un po' alla volta fino a tornare fluida, mai sotto il 75%.
  // Sui dispositivi potenti resta piena. Si abbassa soltanto, così non oscilla.
  // Decide sulla mediana di 40 fotogrammi, due volte di fila: i picchi isolati (per esempio
  // mentre si prepara un'altra scena) non contano.
  const maxPR = renderer.getPixelRatio();
  const minPR = Math.max(0.75, maxPR * 0.5);
  let skip = 0;
  let slow = 0;
  const win = [];
  const adapt = (ms) => {
    if (skip > 0) return void skip--; // primi fotogrammi dopo l'avvio o una modifica: non affidabili
    win.push(ms);
    if (win.length < 40) return;
    const median = win.sort((a, b) => a - b)[20];
    win.length = 0;
    slow = median > 25 ? slow + 1 : 0;
    const pr = renderer.getPixelRatio();
    if (slow >= 2 && pr > minPR) {
      renderer.setPixelRatio(Math.max(minPR, pr * 0.85));
      slow = 0;
      skip = 15;
      resize();
    }
  };

  const frame = (now) => {
    raf = -1; // fotogramma in corso: un resize() chiamato da qui non deve avviare un secondo ciclo
    const ms = now - last;
    const dt = Math.min(ms / 1000, 1 / 20);
    last = now;
    if (!REDUCED) adapt(ms);
    if (!REDUCED) t += dt;
    const busy = update({ dt, t, reduced: REDUCED });
    if (render) render();
    else renderer.render(scene, camera);
    raf = 0;
    if (visible && (!REDUCED || busy)) raf = requestAnimationFrame(frame);
  };

  // shader compilati in parallelo (KHR_parallel_shader_compile) prima del primo frame:
  // la pagina non si blocca mentre la scheda grafica prepara i materiali
  // Senza l'estensione: un primo disegno subito, che compila tutto in un colpo
  // (le scene successive arrivano qui nei momenti liberi, non mentre si scorre).
  let compiled = false;
  const parallel = renderer.extensions.has('KHR_parallel_shader_compile') && renderer.compileAsync;
  const draw = () => (render ? render() : renderer.render(scene, camera));
  // dopo la compilazione parallela, un disegno fuori vista prepara il resto (ombre, trasparenze, post-processing)
  // compileTarget: se la scena viene disegnata su un'immagine intermedia (bloom), gli shader
  // sono diversi da quelli per lo schermo (niente tone mapping): vanno compilati per quel bersaglio.
  const compile = () => {
    const prev = renderer.getRenderTarget();
    if (compileTarget) renderer.setRenderTarget(compileTarget);
    const p = renderer.compileAsync(scene, camera); // crea i programmi subito, poi attende in parallelo
    renderer.setRenderTarget(prev);
    return p;
  };
  const warm = parallel
    ? Promise.race([compile(), new Promise((r) => setTimeout(r, 8000))]).then(draw)
    : Promise.resolve().then(draw);
  // carica in anticipo le texture sulla scheda grafica (altrimenti avviene al primo frame visibile)
  const upload = () => {
    const seen = new Set();
    scene.traverse((o) => {
      for (const m of [].concat(o.material || [])) {
        for (const v of Object.values(m)) {
          if (v?.isTexture && !seen.has(v)) {
            seen.add(v);
            renderer.initTexture(v);
          }
        }
      }
    });
  };
  const ready = warm
    .then(upload)
    .catch(() => {})
    .then(() => {
      compiled = true;
      kick();
    });

  const kick = () => {
    if (!raf && visible && compiled) {
      last = performance.now();
      skip = 20;
      slow = 0;
      win.length = 0;
      raf = requestAnimationFrame(frame);
    }
  };

  const resize = () => {
    const w = container.clientWidth;
    const h = container.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    onResize?.(w, h);
    camera.updateProjectionMatrix();
    kick();
  };

  new ResizeObserver(resize).observe(container);
  new IntersectionObserver(
    ([e]) => {
      visible = e.isIntersecting;
      if (visible) kick();
    },
    { rootMargin: '150px' }
  ).observe(container);
  resize();

  return { kick, ready };
}
