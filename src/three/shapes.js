import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { rand } from './utils.js';

/**
 * Lathe with a hand-made wobble. uv.y = height / H so textures can be
 * painted by height. Seam normals are averaged so no vertical line shows.
 */
export function wobblyLathe(points, segs, { H, amp = 0.012, ampAt = () => 1 } = {}) {
  const pts = points.map(([x, y]) => new THREE.Vector2(x, y));
  const g = new THREE.LatheGeometry(pts, segs);
  const pos = g.attributes.position;
  const uv = g.attributes.uv;
  for (let n = 0; n < pos.count; n++) {
    const x = pos.getX(n);
    const y = pos.getY(n);
    const z = pos.getZ(n);
    const a = Math.atan2(z, x);
    const d = 1 + amp * ampAt(y) * (
      Math.sin(a * 5 + y * 2.1) * 0.6 + Math.sin(a * 13 - y * 5.3) * 0.3 + Math.sin(a * 3 + y * 7.0) * 0.3
    );
    pos.setXYZ(n, x * d, y, z * d);
    uv.setY(n, y / H);
  }
  g.computeVertexNormals();
  const nor = g.attributes.normal;
  const P = pts.length;
  const v = new THREE.Vector3();
  const w = new THREE.Vector3();
  for (let j = 0; j < P; j++) {
    const a = j;
    const b = segs * P + j;
    v.fromBufferAttribute(nor, a);
    w.fromBufferAttribute(nor, b);
    v.add(w).normalize();
    nor.setXYZ(a, v.x, v.y, v.z);
    nor.setXYZ(b, v.x, v.y, v.z);
  }
  return g;
}

/**
 * Leavened flatbread: an egg-shaped disc with puffed bubbles on top.
 * Local axes: x = width, z = length (pointy end towards +z), y = up.
 * Returns { geometry, spots } where spots are bubble centres in uv space,
 * to be charred by naanMaps().
 */
export function naanGeometry({
  halfW = 0.42, front = 0.66, back = 0.56, thick = 0.05, bubbles = 12, rings = 24, segs = 72, cup = 0, curl = null,
} = {}) {
  const w1 = rand(0, 6);
  const w2 = rand(0, 6);
  const w3 = rand(0, 6);
  const bub = [];
  for (let k = 0; k < bubbles; k++) {
    const r = Math.sqrt(Math.random()) * 0.8;
    const a = rand(0, Math.PI * 2);
    bub.push({
      x: Math.cos(a) * r * halfW,
      z: Math.sin(a) * r * (Math.sin(a) > 0 ? front : back),
      s: rand(0.05, 0.12) * halfW * 2,
      h: rand(0.5, 1.1) * thick * 0.9,
    });
  }
  const R = (t) => {
    const c = Math.cos(t);
    const s = Math.sin(t);
    const b = s > 0 ? front : back;
    const pinch = 1 - 0.14 * Math.max(0, s) ** 3;
    // hand-stretched, slightly irregular outline (integer frequencies keep it closed)
    const wob = 1 + 0.05 * Math.sin(3 * t + w1) + 0.03 * Math.sin(5 * t + w2) + 0.015 * Math.sin(9 * t + w3);
    return (1 / Math.sqrt((c / halfW) ** 2 + (s / b) ** 2)) * pinch * wob;
  };
  // rounded profile (vertical tangent at the rim) so the edge has thickness
  const round = (r) => Math.sqrt(Math.max(0, 1 - r ** 10));
  const height = (x, z, r) => {
    const edge = round(r);
    let y = thick * edge * (0.7 + 0.2 * Math.sin(x * 9 + z * 7) + 0.1 * Math.sin(x * 23 - z * 17));
    y += thick * 0.28 * Math.exp(-(((r - 0.88) / 0.08) ** 2)); // slightly puffy rim
    y += cup * r * r;
    for (const b of bub) {
      const d2 = (x - b.x) ** 2 + (z - b.z) ** 2;
      y += b.h * Math.exp(-d2 / (b.s * b.s)) * edge;
    }
    return y;
  };

  // curl: { at, radius, angle } bends the part with x > at upwards around an
  // axis parallel to z, like a naan whose side has lifted while cooling
  const put = (p, x, y, z) => {
    if (!curl || x <= curl.at) return p.push(x, y, z);
    const { at, radius: rf, angle: am } = curl;
    const s = x - at;
    const th = s / rf;
    if (th <= am) return p.push(at + (rf - y) * Math.sin(th), rf - (rf - y) * Math.cos(th), z);
    const rest = s - am * rf;
    return p.push(
      at + rf * Math.sin(am) + rest * Math.cos(am) - y * Math.sin(am),
      rf - rf * Math.cos(am) + rest * Math.sin(am) + y * Math.cos(am),
      z,
    );
  };
  const L = front + back;
  const build = (top, reverse) => {
    const p = [];
    const uv = [];
    const idx = [];
    put(p, 0, top ? height(0, 0, 0) : -thick * 0.35, 0);
    uv.push(halfW / (2 * halfW), back / L);
    for (let i = 1; i <= rings; i++) {
      const r = Math.sin((i / rings) * Math.PI / 2); // denser towards the rim
      for (let j = 0; j <= segs; j++) {
        const t = (j / segs) * Math.PI * 2;
        const rr = R(t) * r;
        const x = Math.cos(t) * rr;
        const z = Math.sin(t) * rr;
        put(p, x, top ? height(x, z, r) : -thick * 0.35 * round(r) + cup * r * r, z);
        uv.push((x + halfW) / (2 * halfW), (z + back) / L);
      }
    }
    const row = segs + 1;
    for (let j = 0; j < segs; j++) idx.push(0, 1 + j + 1, 1 + j);
    for (let i = 1; i < rings; i++) {
      for (let j = 0; j < segs; j++) {
        const a = 1 + (i - 1) * row + j;
        const b = a + row;
        idx.push(a, a + 1, b, a + 1, b + 1, b);
      }
    }
    if (reverse) for (let k = 0; k < idx.length; k += 3) [idx[k + 1], idx[k + 2]] = [idx[k + 2], idx[k + 1]];
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    return g;
  };
  // make sure the top faces up and the bottom faces down
  const probe = build(true, false);
  probe.computeVertexNormals();
  const flip = probe.attributes.normal.getY(0) < 0;
  const top = build(true, flip);
  const bottom = build(false, !flip);
  const geometry = mergeGeometries([top, bottom]);
  geometry.computeVertexNormals();
  const spots = bub.map((b) => [(b.x + halfW) / (2 * halfW), (b.z + back) / L, (b.s / (2 * halfW)) * 0.55]);
  return { geometry, spots };
}

/** Irregular rounded chunk (meat, paneer crumbs, charcoal…). */
export function lumpGeometry(radius = 0.1, { detail = 2, amount = 0.22, stretch = [1, 0.75, 1.2] } = {}) {
  let g = new THREE.IcosahedronGeometry(radius, detail);
  g.deleteAttribute('normal');
  g.deleteAttribute('uv');
  g = mergeVertices(g);
  const s1 = rand(0, 10);
  const s2 = rand(0, 10);
  const s3 = rand(0, 10);
  const pos = g.attributes.position;
  const v = new THREE.Vector3();
  for (let n = 0; n < pos.count; n++) {
    v.fromBufferAttribute(pos, n);
    const f = v.clone().normalize();
    const d = 1 + amount * (
      Math.sin(f.x * 3.1 + s1) * Math.sin(f.y * 2.7 + s2) * 0.6
      + Math.sin(f.z * 5.3 + s3) * Math.sin(f.x * 4.1 + s1) * 0.3
      + Math.sin(f.y * 9 + f.z * 7 + s2) * 0.12
    );
    v.multiplyScalar(d);
    pos.setXYZ(n, v.x * stretch[0], v.y * stretch[1], v.z * stretch[2]);
  }
  g.computeVertexNormals();
  // spherical uv so a texture can be mapped
  const uv = new Float32Array(pos.count * 2);
  for (let n = 0; n < pos.count; n++) {
    v.fromBufferAttribute(pos, n).normalize();
    uv[n * 2] = 0.5 + Math.atan2(v.z, v.x) / (Math.PI * 2);
    uv[n * 2 + 1] = 0.5 + Math.asin(v.y) / Math.PI;
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
}

/** Seekh kebab: minced meat on a skewer with finger ridges along its length. */
export function seekhGeometry(radius = 0.085, length = 0.55) {
  const g = new THREE.CapsuleGeometry(radius, length, 6, 20, 24);
  const pos = g.attributes.position;
  const s = rand(0, 10);
  for (let n = 0; n < pos.count; n++) {
    const x = pos.getX(n);
    const y = pos.getY(n);
    const z = pos.getZ(n);
    const a = Math.atan2(z, x);
    const along = Math.max(0, 1 - Math.abs(y) / (length / 2 + radius * 0.4));
    const d = 1 + along * (0.1 * Math.sin(y * 48 + Math.sin(a * 2 + s) * 0.8) + 0.05 * Math.sin(a * 3 + y * 9 + s));
    pos.setXYZ(n, x * d, y, z * d);
  }
  g.computeVertexNormals();
  return g;
}
