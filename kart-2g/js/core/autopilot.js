// Чистый модуль: гоночная траектория, профиль скорости и плавный водитель.
// Используется в тестах (автопроезд) и в фоне меню (показательный круг).
import { KART, TYRE, forwardSpeed, steerFor, steerLimit, straightAccel } from './physics.js';

const G = 9.81;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/**
 * Линия наименьшей кривизны внутри полотна: смещения вправо от осевой в каждой точке.
 * Минимизирует сумму квадратов вторых разностей, сначала на редкой сетке, потом на частой.
 */
export function racingLine(track, margin = 0.85) {
  const s = track.samples;
  const n = s.length;
  const off = new Float64Array(n);
  const room = s.map((c) => c.w / 2 - margin);
  for (const hop of [16, 8, 4, 2, 1]) {
    const count = Math.floor(n / hop);
    const idx = Array.from({ length: count }, (_, i) => Math.round((i * n) / count) % n);
    const px = idx.map((i) => s[i].x + s[i].nx * off[i]);
    const pz = idx.map((i) => s[i].z + s[i].nz * off[i]);
    const at = (i) => (i + count) % count;
    for (let pass = 0; pass < (hop > 1 ? 500 : 250); pass++) {
      for (let i = 0; i < count; i++) {
        const [a, b, d, e] = [at(i - 2), at(i - 1), at(i + 1), at(i + 2)];
        // Точка, обнуляющая градиент по i при неподвижных соседях
        const tx = (4 * (px[b] + px[d]) - px[a] - px[e]) / 6;
        const tz = (4 * (pz[b] + pz[d]) - pz[a] - pz[e]) / 6;
        const c = s[idx[i]];
        const r = room[idx[i]];
        const now = off[idx[i]];
        const want = (tx - c.x) * c.nx + (tz - c.z) * c.nz;
        const next = clamp(now + (want - now) * 1.3, -r, r);
        off[idx[i]] = next;
        px[i] = c.x + c.nx * next;
        pz[i] = c.z + c.nz * next;
      }
    }
    // Точки между узлами — линейно; следующая сетка их сгладит
    for (let i = 0; i < count; i++) {
      const from = idx[i];
      const gap = (idx[(i + 1) % count] - from + n) % n;
      const to = off[idx[(i + 1) % count]];
      for (let k = 1; k < gap; k++) off[(from + k) % n] = off[from] + ((to - off[from]) * k) / gap;
    }
  }
  return off;
}

/** Точки линии с длиной отрезков и кривизной (> 0 — направо). */
function buildLine(track) {
  const n = track.samples.length;
  const off = racingLine(track);
  const pts = track.samples.map((c, i) => ({ x: c.x + c.nx * off[i], z: c.z + c.nz * off[i] }));
  const raw = pts.map((p, i) => {
    const a = pts[(i - 2 + n) % n];
    const b = pts[(i + 2) % n];
    const h0 = Math.atan2(p.z - a.z, p.x - a.x);
    const h1 = Math.atan2(b.z - p.z, b.x - p.x);
    const len = (Math.hypot(p.x - a.x, p.z - a.z) + Math.hypot(b.x - p.x, b.z - p.z)) / 2;
    return Math.atan2(Math.sin(h1 - h0), Math.cos(h1 - h0)) / len;
  });
  pts.forEach((p, i) => {
    const q = pts[(i + 1) % n];
    p.ds = Math.hypot(q.x - p.x, q.z - p.z);
    p.heading = Math.atan2(q.z - p.z, q.x - p.x);
    let sum = 0;
    for (let k = -2; k <= 2; k++) sum += raw[(i + k + n) % n];
    p.k = sum / 5;
  });
  return pts;
}

/** Скорость в каждой точке: предел в повороте, затем проходы вперёд (разгон) и назад (торможение). */
export function speedProfile(line, { grip = 1.25, brake = 5.6, scrub = 0.8 } = {}) {
  const n = line.length;
  const lat = grip * G;
  const v = line.map((p) => Math.min(24, Math.sqrt(lat / Math.max(Math.abs(p.k), 1e-4))));
  const spare = (i) => Math.sqrt(Math.max(0, 1 - ((v[i] * v[i] * Math.abs(line[i].k)) / lat) ** 2));
  for (let lap = 0; lap < 2; lap++) {
    for (let i = 0; i < n; i++) {
      const used = (v[i] * v[i] * Math.abs(line[i].k)) / lat;
      const a = straightAccel(v[i]) - scrub * used * used;
      const j = (i + 1) % n;
      v[j] = Math.min(v[j], Math.sqrt(Math.max(1, v[i] * v[i] + 2 * a * line[i].ds)));
    }
  }
  for (let lap = 0; lap < 2; lap++) {
    for (let i = n - 1; i >= 0; i--) {
      const j = (i + 1) % n;
      v[i] = Math.min(v[i], Math.sqrt(v[j] * v[j] + 2 * (0.9 + brake * spare(j)) * line[i].ds));
    }
  }
  return v;
}

const cache = new WeakMap();

/** Линия и профиль считаются один раз на трассу. */
export function planLap(track) {
  if (!cache.has(track)) {
    const line = buildLine(track);
    cache.set(track, { line, speed: speedProfile(line) });
  }
  return cache.get(track);
}

/** Ближайшая точка линии возле проекции на осевую. */
function locate(line, state, index) {
  const n = line.length;
  let best = index;
  let bd = Infinity;
  for (let k = -5; k <= 5; k++) {
    const i = (index + k + n) % n;
    const d = (line[i].x - state.x) ** 2 + (line[i].z - state.z) ** 2;
    if (d < bd) { bd = d; best = i; }
  }
  return best;
}

/** Какую кривизну нужно ехать, чтобы плавно прийти на линию, и целевая скорость. */
export function guide(plan, state, proj) {
  const { line, speed } = plan;
  const n = line.length;
  const v = Math.max(0, forwardSpeed(state));
  const here = locate(line, state, proj.index);
  let left = Math.max(4, 2.2 + 0.36 * v);
  let j = here;
  while (left > line[j].ds) { left -= line[j].ds; j = (j + 1) % n; }
  const p = line[j];
  const x = p.x + Math.cos(p.heading) * left;
  const z = p.z + Math.sin(p.heading) * left;
  const dx = x - state.x;
  const dz = z - state.z;
  // Отсчёт от направления движения, а не от носа: занос не мешает держать линию
  const course = v > 3 ? Math.atan2(state.vz, state.vx) : state.heading;
  const ahead = dx * Math.cos(course) + dz * Math.sin(course);
  const right = -dx * Math.sin(course) + dz * Math.cos(course);
  return {
    v, ahead, right,
    curvature: (2 * right) / Math.max(1, dx * dx + dz * dz),
    target: speed[(here + Math.round(v * 0.12)) % n],
  };
}

export function createAutopilot(track) {
  const plan = planLap(track);
  const L = KART.frontArm + KART.rearArm;
  let last = { throttle: 0, brake: 0, steer: 0 };
  return function drive(state, proj, dt = 1 / 120) {
    const g = guide(plan, state, proj);
    let steer;
    if (g.ahead <= 0) {
      steer = Math.sign(g.right || 1);
    } else {
      // Угол колёс: геометрия поворота + увод передних шин для нужной боковой силы
      const load = clamp((g.curvature * g.v * g.v) / (1.3 * G), -1, 1);
      const front = load * (0.45 + 0.4 * load * load) * TYRE.slipFront;
      const drift = g.v > 1 ? -Math.asin(clamp((-state.vx * Math.sin(state.heading) + state.vz * Math.cos(state.heading)) / Math.max(g.v, 1), -0.5, 0.5)) : 0;
      steer = steerFor(state, clamp(L * g.curvature + front - drift, -steerLimit(g.v), steerLimit(g.v)));
    }
    const err = g.target - g.v;
    const throttle = err > 0 ? Math.min(1, 0.25 + err * 0.9) : clamp(0.25 + err * 0.5, 0, 1);
    const brake = err < -0.35 ? Math.min(0.95, (-err - 0.35) * 0.7) : 0;
    const ease = (from, to, tau) => from + (to - from) * (1 - Math.exp(-dt / tau));
    last = {
      steer: ease(last.steer, steer, 0.07),
      throttle: brake > 0 ? 0 : ease(last.throttle, throttle, 0.08),
      brake: brake > 0 ? ease(last.brake, brake, 0.06) : 0,
    };
    return last;
  };
}
