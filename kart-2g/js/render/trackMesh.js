// Всё, что строится из данных трассы: асфальт, поребрики, обочина, покрышки, ворота старта, props.
import * as THREE from 'three';
import { onExtra } from '../core/track.js';
import { box, canvasTexture, merge, part, random } from './geometry.js';

const LINE = 0.16;
// Плоские слои: земля ниже перемычек, перемычки ниже основной ленты (y = 0)
export const GROUND_Y = -0.06;
export const EXTRA_Y = -0.02;
const FONT = '"Avenir Next Condensed", "Roboto Condensed", "Arial Narrow", Arial, sans-serif';

/**
 * Лента вдоль трассы. band(i) → { a, b, ya, yb, color } для участка i→i+1
 * (a < b — смещения вправо от осевой) или null, если на участке ленты нет.
 * Текстура привязана к координатам сцены, поэтому на стыках полос нет швов.
 */
function ribbon({ samples, open = false }, band) {
  const pos = [];
  const col = [];
  const uv = [];
  const n = samples.length;
  const c = new THREE.Color();
  for (let i = 0; i < (open ? n - 1 : n); i++) {
    const q = band(i, (i + 1) % n);
    if (!q) continue;
    const s0 = samples[i];
    const s1 = samples[(i + 1) % n];
    const P = (s, off, y) => [s.x + s.nx * off, (s.y ?? 0) + y, s.z + s.nz * off];
    const [a0, b0, a1, b1] = [q.a0 ?? q.a, q.b0 ?? q.b, q.a1 ?? q.a, q.b1 ?? q.b];
    const A = P(s0, a0, q.ya ?? 0);
    const B = P(s0, b0, q.yb ?? q.ya ?? 0);
    const C = P(s1, a1, q.ya ?? 0);
    const D = P(s1, b1, q.yb ?? q.ya ?? 0);
    pos.push(...A, ...B, ...C, ...B, ...D, ...C);
    for (const p of [A, B, C, B, D, C]) uv.push(p[0] / 5, p[2] / 5);
    const paint = (v) => { c.set(v).toArray(paint.out, 0); col.push(...paint.out); };
    paint.out = [0, 0, 0];
    const [ca0, cb0, ca1, cb1] = q.colors ?? [q.color, q.color, q.color, q.color];
    [ca0, cb0, ca1, cb0, cb1, ca1].forEach(paint);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}

/** Смещение накатанной траектории: внутрь поворота, сглажено по 24 м. */
function racingLine(track) {
  const n = track.samples.length;
  return track.samples.map((c, i) => {
    let sum = 0;
    for (let k = -12; k <= 12; k++) sum += track.samples[(i + k + n) % n].curvature;
    const room = c.w / 2 - 1.3;
    return Math.max(-room, Math.min(room, (sum / 25) * 38));
  });
}

const CLEAN = '#7d8288'; // асфальт без накатанной резины

function asphalt(track) {
  const line = racingLine(track);
  const strips = 14;
  const clean = new THREE.Color(CLEAN);
  const rubber = new THREE.Color('#565a60');
  const shade = (off, i) => {
    const d = (off - line[i]) / 1.25;
    return clean.clone().lerp(rubber, Math.exp(-d * d));
  };
  const parts = [];
  for (let k = 0; k < strips; k++) {
    parts.push(ribbon(track, (i, j) => {
      const at = (s, q) => { const h = track.samples[s].w / 2 - LINE; return -h + (2 * h * q) / strips; };
      const [a0, b0, a1, b1] = [at(i, k), at(i, k + 1), at(j, k), at(j, k + 1)];
      return { a0, b0, a1, b1, colors: [shade(a0, i), shade(b0, i), shade(a1, j), shade(b1, j)] };
    }));
  }
  const grain = canvasTexture(256, 256, (ctx, w, h) => {
    const rnd = random(3);
    ctx.fillStyle = '#dcdcdc';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 9000; i++) {
      const v = 185 + Math.floor(rnd() * 70);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      const s = 1 + rnd() * 1.6;
      ctx.fillRect(rnd() * w, rnd() * h, s, s);
    }
  });
  grain.wrapS = grain.wrapT = THREE.RepeatWrapping;
  grain.anisotropy = 4;
  parts.push(...extraRibbons(track));
  return new THREE.Mesh(concat(parts), new THREE.MeshLambertMaterial({ vertexColors: true, map: grain }));
}

function concat(geometries) {
  const out = new THREE.BufferGeometry();
  for (const name of ['position', 'normal', 'color', 'uv']) {
    const size = geometries[0].attributes[name].itemSize;
    const total = geometries.reduce((s, g) => s + g.attributes[name].array.length, 0);
    const arr = new Float32Array(total);
    let o = 0;
    for (const g of geometries) { arr.set(g.attributes[name].array, o); o += g.attributes[name].array.length; }
    out.setAttribute(name, new THREE.BufferAttribute(arr, size));
  }
  return out;
}

/** Перемычки и пит-лейн: тот же асфальт чуть ниже ленты; кромка прерывается на примыканиях. */
function extraRibbons(track) {
  const parts = [];
  track.extras.forEach((e, k) => {
    const y = EXTRA_Y - k * 0.004; // у каждой свой уровень: на пересечениях ничего не мерцает
    const half = e.width / 2;
    const road = { samples: e.samples, open: true };
    parts.push(ribbon(road, () => ({ a: LINE - half, b: half - LINE, ya: y, color: CLEAN })));
    for (const side of [-1, 1]) {
      const [a, b] = side > 0 ? [half - LINE, half] : [-half, LINE - half];
      parts.push(ribbon(road, (i) => {
        const p = e.samples[i];
        const x = p.x + p.nx * half * side;
        const z = p.z + p.nz * half * side;
        const joined = track.extras.some((o) => o !== e && onExtra(o, x, z, 0.1));
        return { a, b, ya: y, color: joined ? CLEAN : '#f2f3ee' };
      }));
    }
  });
  return parts;
}

/** Кромочные линии, поребрики и, если трасса идёт в коридоре, трава до барьера. */
function borders(track) {
  const parts = [];
  for (const side of [0, 1]) {
    const span = (lo, hi) => (side ? { a: lo, b: hi } : { a: -hi, b: -lo });
    const half = (i) => track.samples[i].w / 2;
    const kerb = (i) => track.kerbs[side][i];
    const ends = (i, j, lo, hi) => {
      const p = span(lo(i), hi(i));
      const q = span(lo(j), hi(j));
      return { a0: p.a, b0: p.b, a1: q.a, b1: q.b };
    };
    parts.push(ribbon(track, (i, j) => ({ ...ends(i, j, (k) => half(k) - LINE, half), color: '#f2f3ee' })));
    // Плоский крашеный поребрик
    parts.push(ribbon(track, (i, j) => kerb(i) && {
      ...ends(i, j, half, (k) => half(k) + kerb(i)),
      color: Math.floor(i / 2) % 2 ? '#d5301f' : '#f6f4ec',
    }));
    if (!track.barriers) continue;
    parts.push(ribbon(track, (i, j) => ({
      ...ends(i, j, (k) => half(k) + kerb(i), (k) => track.barriers[side][k] + 0.75),
      color: Math.floor(i / 8) % 2 ? '#74a549' : '#7cad4f',
    })));
  }
  return new THREE.Mesh(concat(parts), new THREE.MeshLambertMaterial({ vertexColors: true }));
}

/** Стопки покрышек. Один инстанс — две покрышки; куски по клеткам сцены отсекаются целиком. */
function tyreStacks(spots) {
  const profile = [[0.29, 0], [0.33, 0.14], [0.28, 0.3], [0.33, 0.46], [0.28, 0.58], [0.15, 0.58]];
  const stack = new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), 8);
  const material = new THREE.MeshLambertMaterial({ color: '#ffffff', flatShading: true });
  const chunks = new Map();
  spots.forEach((p) => {
    const id = `${Math.floor(p.x / 55)},${Math.floor(p.z / 55)}`;
    if (!chunks.has(id)) chunks.set(id, []);
    chunks.get(id).push(p);
  });
  const group = new THREE.Group();
  const m = new THREE.Matrix4();
  const c = new THREE.Color();
  for (const list of chunks.values()) {
    const mesh = new THREE.InstancedMesh(stack, material, list.length);
    list.forEach((p, i) => {
      mesh.setMatrixAt(i, m.makeRotationY(i * 0.7).setPosition(p.x, p.y, p.z));
      mesh.setColorAt(i, c.set(p.color));
    });
    mesh.computeBoundingSphere();
    group.add(mesh);
  }
  return group;
}

/** Ограждение участка из bounds: стенка из покрышек или глухой забор с баннерами. */
function walls(track) {
  const group = new THREE.Group();
  const stacks = [];
  const parts = [];
  for (const e of track.bounds.edges) {
    // Всё стоит снаружи линии bounds: карт касается именно её
    const at = (d, out) => [e.ax + e.tx * d - e.nx * out, e.az + e.tz * d - e.nz * out];
    if (e.wall === 'tyres') {
      const count = Math.max(1, Math.round(e.length / 0.64));
      for (let i = 0; i < count; i++) {
        const [x, z] = at(((i + 0.5) * e.length) / count, 0.34);
        stacks.push({ x, y: GROUND_Y, z, color: Math.floor(stacks.length / 4) % 2 ? '#efece4' : '#cf3a28' });
      }
      continue;
    }
    const turn = -Math.atan2(e.tz, e.tx);
    const [mx, mz] = at(e.length / 2, 0.06);
    parts.push(part(box(e.length + 0.1, 2, 0.08), '#c9cdd0', { at: [mx, 1 + GROUND_Y, mz], rot: [0, turn, 0] }));
    parts.push(part(box(e.length + 0.1, 0.07, 0.14), '#a4aaaf', { at: [mx, 2.02, mz], rot: [0, turn, 0] }));
    // Баннеры без надписей и столбы
    const bays = Math.max(1, Math.round(e.length / 6.5));
    for (let i = 0; i < bays; i++) {
      const [px, pz] = at((i * e.length) / bays, 0.02);
      parts.push(part(box(0.1, 2.05, 0.1), '#a4aaaf', { at: [px, 1, pz], rot: [0, turn, 0] }));
      if (i % 3 === 2) continue;
      const [bx, bz] = at(((i + 0.5) * e.length) / bays, 0.0);
      parts.push(part(box((e.length / bays) * 0.8, 1.05, 0.05), i % 3 ? '#f4f5f3' : '#2a3036', { at: [bx, 1.1, bz], rot: [0, turn, 0] }));
    }
  }
  if (parts.length) group.add(new THREE.Mesh(merge(parts), new THREE.MeshLambertMaterial({ vertexColors: true })));
  if (stacks.length) group.add(tyreStacks(stacks));
  return group;
}

/** Покрышки вдоль коридора — для трасс без bounds. */
function corridorTyres(track) {
  const spots = [];
  const grid = new Map();
  const key = (x, z) => `${Math.round(x / 0.6)},${Math.round(z / 0.6)}`;
  const taken = (x, z) => {
    for (let a = -1; a <= 1; a++) {
      for (let b = -1; b <= 1; b++) {
        for (const p of grid.get(key(x + a * 0.6, z + b * 0.6)) ?? []) {
          if (Math.hypot(p.x - x, p.z - z) < 0.6) return true;
        }
      }
    }
    return false;
  };
  const n = track.samples.length;
  for (const side of [0, 1]) {
    const sign = side ? 1 : -1;
    for (let i = 0; i < n; i++) {
      const point = (k) => {
        const c = track.samples[k % n];
        const d = (track.barriers[side][k % n] + 0.35) * sign;
        return { x: c.x + c.nx * d, y: c.y, z: c.z + c.nz * d };
      };
      const a = point(i);
      const b = point(i + 1);
      const len = Math.hypot(b.x - a.x, b.z - a.z);
      const pieces = Math.max(1, Math.ceil(len / 0.2));
      for (let q = 0; q < pieces; q++) {
        const k = q / pieces;
        const p = { x: a.x + (b.x - a.x) * k, y: a.y, z: a.z + (b.z - a.z) * k, i, side };
        if (taken(p.x, p.z)) continue;
        const id = key(p.x, p.z);
        if (!grid.has(id)) grid.set(id, []);
        grid.get(id).push(p);
        spots.push(p);
      }
    }
  }
  // Внешняя сторона поворотов окрашена, остальное — чёрная резина
  const paint = (p, k) => {
    const curve = track.samples[p.i].curvature;
    const outer = Math.abs(curve) > 1 / 45 && (curve > 0 ? p.side === 0 : p.side === 1);
    if (outer) return Math.floor(k / 4) % 2 ? '#e8e6df' : '#cf3a28';
    return Math.floor(k / 14) % 6 === 0 ? '#e9c52b' : '#43474c';
  };
  return tyreStacks(spots.map((p, k) => ({ ...p, color: paint(p, k) })));
}

function startLine(track) {
  const p = track.at(track.startS);
  const group = new THREE.Group();
  group.position.set(p.x, p.y, p.z);
  group.rotation.y = -p.heading;

  const flag = canvasTexture(256, 32, (ctx) => {
    for (let x = 0; x < 16; x++) {
      for (let y = 0; y < 2; y++) {
        ctx.fillStyle = (x + y) % 2 ? '#16181b' : '#f7f7f2';
        ctx.fillRect(x * 16, y * 16, 16, 16);
      }
    }
  });
  const line = new THREE.Mesh(
    new THREE.PlaneGeometry(p.w, 1),
    new THREE.MeshLambertMaterial({ map: flag, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }),
  );
  line.rotation.set(-Math.PI / 2, 0, Math.PI / 2);
  line.position.y = 0.02;
  group.add(line);

  // На открытом участке стойки мешали бы проезду — остаётся только линия
  if (track.bounds) return group;

  // Ворота: стойки за барьерами, чтобы в них нельзя было врезаться
  const left = -(track.barriers[0][p.index] + 1.1);
  const right = track.barriers[1][p.index] + 1.1;
  const span = right - left;
  const mid = (left + right) / 2;
  const frame = [
    part(box(0.3, 5.6, 0.3), '#e9ebe8', { at: [0, 2.8, left] }),
    part(box(0.3, 5.6, 0.3), '#e9ebe8', { at: [0, 2.8, right] }),
    part(box(0.34, 1.5, span + 0.3), '#20252a', { at: [0, 5.3, mid] }),
  ];
  group.add(new THREE.Mesh(merge(frame), new THREE.MeshLambertMaterial({ vertexColors: true })));
  const banner = canvasTexture(1024, 96, (ctx, w, h) => {
    ctx.fillStyle = '#ffd21f';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#16181b';
    for (const x0 of [0, w - 128]) {
      for (let x = 0; x < 4; x++) for (let y = 0; y < 3; y++) if ((x + y) % 2) ctx.fillRect(x0 + x * 32, y * 32, 32, 32);
    }
    ctx.font = `800 70px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(track.name ?? '', w / 2, h / 2 + 5);
  });
  for (const dir of [-1, 1]) {
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(span * 0.88, 1.2), new THREE.MeshLambertMaterial({ map: banner, emissive: '#ffffff', emissiveMap: banner, emissiveIntensity: 0.25 }));
    sign.position.set(dir * 0.19, 5.3, mid);
    sign.rotation.y = (dir * Math.PI) / 2;
    group.add(sign);
  }
  return group;
}

function building(p) {
  const group = new THREE.Group();
  const { w = 10, d = 6, h = 3.5 } = p;
  const parts = [
    part(box(w, h, d), '#6d747a', { at: [0, h / 2, 0] }),
    part(box(w + 0.5, 0.22, d + 0.5), '#c3c8cb', { at: [0, h + 0.11, 0] }),
  ];
  const doors = Math.max(1, Math.floor(w / 4.2));
  for (let i = 0; i < doors; i++) {
    const x = ((i + 0.5) / doors - 0.5) * (w - 0.6);
    for (const z of [-1, 1]) {
      parts.push(part(box((w / doors) * 0.68, h * 0.56, 0.12), i % 2 ? '#949ca2' : '#a0a7ac', { at: [x, h * 0.28, (z * d) / 2] }));
    }
  }
  group.add(new THREE.Mesh(merge(parts), new THREE.MeshLambertMaterial({ vertexColors: true })));
  if (p.label) {
    const t = canvasTexture(512, 96, (ctx, cw, ch) => {
      ctx.fillStyle = '#20252a';
      ctx.fillRect(0, 0, cw, ch);
      ctx.fillStyle = '#ffffff';
      ctx.font = `700 68px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(p.label, cw / 2, ch / 2 + 4);
    });
    const width = Math.min(6.4, w * 0.8);
    for (const z of [-1, 1]) {
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(width, (width * 96) / 512), new THREE.MeshLambertMaterial({ map: t }));
      sign.position.set(0, h + 0.3 + (width * 48) / 512, z * (d / 2 + 0.3));
      sign.rotation.y = z > 0 ? 0 : Math.PI;
      group.add(sign);
    }
  }
  group.position.set(p.x, GROUND_Y, -p.y);
  group.rotation.y = ((p.rot ?? 0) * Math.PI) / 180;
  return group;
}

export function createTrackMesh(track) {
  const group = new THREE.Group();
  group.add(asphalt(track), borders(track), startLine(track));
  group.add(track.bounds ? walls(track) : corridorTyres(track));
  for (const p of track.props) if (p.type === 'building') group.add(building(p));
  return group;
}
