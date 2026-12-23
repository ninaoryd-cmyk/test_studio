// Чистый модуль: JSON трассы → Track. Без DOM и three.js.
//
// Координаты: в файле x — восток, y — север. В игре используется плоскость сцены
// (x, z), где z = -y. Курс h: направление вперёд = (cos h, sin h) в (x, z),
// поэтому рост h — поворот направо. Поперечное смещение lateral > 0 — справа от осевой.

const STEP = 1;            // шаг пересэмплирования, м
export const RUNOFF = 6;   // вылет от края асфальта до барьера, м
export const KERB_WIDTH = 1.2; // ширина поребрика по умолчанию, м
const CUT_MARGIN = 1.5;    // дальше края на столько — срезка
const WALL_HALF = 0.35;    // полутолщина стенки из покрышек

const mod = (a, n) => ((a % n) + n) % n;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/** Замкнутый центростремительный Catmull-Rom: значение на участке p1→p2, u ∈ [0,1]. */
function catmullRom(p0, p1, p2, p3, u) {
  const knot = (a, b) => Math.max(1e-4, Math.sqrt(Math.hypot(b.x - a.x, b.y - a.y)));
  const t0 = 0;
  const t1 = t0 + knot(p0, p1);
  const t2 = t1 + knot(p1, p2);
  const t3 = t2 + knot(p2, p3);
  const t = t1 + (t2 - t1) * u;
  const mix = (a, b, ta, tb) => {
    const k = (t - ta) / (tb - ta);
    return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k };
  };
  const a1 = mix(p0, p1, t0, t1);
  const a2 = mix(p1, p2, t1, t2);
  const a3 = mix(p2, p3, t2, t3);
  return mix(mix(a1, a2, t0, t2), mix(a2, a3, t1, t3), t1, t2);
}

function resample(json) {
  const pts = json.centerline;
  const n = pts.length;
  const dw = json.defaultWidth ?? 8;
  const fine = [];
  for (let i = 0; i < n; i++) {
    const [p0, p1, p2, p3] = [pts[mod(i - 1, n)], pts[i], pts[(i + 1) % n], pts[(i + 2) % n]];
    const sub = Math.max(8, Math.ceil(Math.hypot(p2.x - p1.x, p2.y - p1.y) * 8));
    for (let k = 0; k < sub; k++) {
      const u = k / sub;
      const e = u * u * (3 - 2 * u); // ширина и высота — плавно, без выбросов
      const p = catmullRom(p0, p1, p2, p3, u);
      fine.push({
        x: p.x,
        z: -p.y,
        y: (p1.elev ?? 0) + ((p2.elev ?? 0) - (p1.elev ?? 0)) * e,
        w: (p1.w ?? dw) + ((p2.w ?? dw) - (p1.w ?? dw)) * e,
      });
    }
  }
  const cum = [0];
  for (let i = 0; i < fine.length; i++) {
    const a = fine[i];
    const b = fine[(i + 1) % fine.length];
    cum.push(cum[i] + Math.hypot(b.x - a.x, b.z - a.z));
  }
  const length = cum[fine.length];
  const count = Math.max(8, Math.round(length / STEP));
  const step = length / count;
  const samples = [];
  let j = 0;
  for (let i = 0; i < count; i++) {
    const s = i * step;
    while (cum[j + 1] < s) j++;
    const a = fine[j];
    const b = fine[(j + 1) % fine.length];
    const k = (s - cum[j]) / Math.max(1e-9, cum[j + 1] - cum[j]);
    samples.push({
      s,
      x: a.x + (b.x - a.x) * k,
      y: a.y + (b.y - a.y) * k,
      z: a.z + (b.z - a.z) * k,
      w: a.w + (b.w - a.w) * k,
    });
  }
  for (let i = 0; i < count; i++) {
    const a = samples[mod(i - 1, count)];
    const b = samples[(i + 1) % count];
    const len = Math.hypot(b.x - a.x, b.z - a.z) || 1;
    const c = samples[i];
    c.tx = (b.x - a.x) / len;
    c.tz = (b.z - a.z) / len;
    c.nx = -c.tz; // нормаль вправо
    c.nz = c.tx;
    c.heading = Math.atan2(c.tz, c.tx);
  }
  // Кривизна со знаком (> 0 — поворот направо), по дуге ±2 м.
  for (let i = 0; i < count; i++) {
    const a = samples[mod(i - 2, count)];
    const b = samples[(i + 2) % count];
    const d = Math.atan2(a.tx * b.tz - a.tz * b.tx, a.tx * b.tx + a.tz * b.tz);
    samples[i].curvature = d / (4 * step);
  }
  return { samples, length, step };
}

/** Расстояние вдоль луча (ox,oz)+(dx,dz)·t до границы многоугольника. */
function rayToPolygon(ox, oz, dx, dz, poly) {
  let best = Infinity;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    const ex = b.x - a.x;
    const ez = b.z - a.z;
    const det = dx * ez - dz * ex;
    if (Math.abs(det) < 1e-9) continue;
    const t = ((a.x - ox) * ez - (a.z - oz) * ex) / det;
    const u = ((a.x - ox) * dz - (a.z - oz) * dx) / det;
    if (t >= 0 && u >= 0 && u <= 1) best = Math.min(best, t);
  }
  return best;
}

/**
 * Положение барьера от осевой для каждой точки и стороны: край + RUNOFF, но не
 * дальше середины до соседнего участка (иначе коридоры перекрылись бы) и не
 * ближе 1 м к границе участка.
 */
function buildBarriers(samples, site) {
  const n = samples.length;
  const out = [new Float64Array(n), new Float64Array(n)]; // [слева, справа]
  for (let side = 0; side < 2; side++) {
    const sign = side ? 1 : -1;
    for (let i = 0; i < n; i++) {
      const c = samples[i];
      const max = c.w / 2 + RUNOFF;
      let medial = max + WALL_HALF;
      for (let k = 0; k < n; k++) {
        if (k === i) continue;
        // Центр окружности, касающейся осевой в i и проходящей через k:
        // ближе него точка на нормали принадлежит участку i.
        const rx = samples[k].x - c.x;
        const rz = samples[k].z - c.z;
        const along = (rx * c.nx + rz * c.nz) * sign;
        if (along <= 0.05) continue;
        const d = (rx * rx + rz * rz) / (2 * along);
        if (d < medial) medial = d;
      }
      let lim = Math.min(max, medial - WALL_HALF);
      if (site) {
        lim = Math.min(lim, rayToPolygon(c.x, c.z, c.nx * sign, c.nz * sign, site) - 1);
      }
      out[side][i] = lim;
    }
    // Плавная стенка, нигде не дальше исходного предела.
    const raw = Float64Array.from(out[side]);
    const lo = raw.map((_, i) => {
      let m = Infinity;
      for (let k = -4; k <= 4; k++) m = Math.min(m, raw[mod(i + k, n)]);
      return m;
    });
    for (let i = 0; i < n; i++) {
      let sum = 0;
      for (let k = -4; k <= 4; k++) sum += lo[mod(i + k, n)];
      out[side][i] = sum / 9;
    }
  }
  return out;
}

/**
 * Ширина поребрика в каждой точке, [слева, справа]; 0 — поребрика нет.
 * Этот вариант — для трасс без поля kerbs: внутри поворота на всей дуге, снаружи — на выходе.
 */
function autoKerbs(samples, barriers) {
  const n = samples.length;
  const out = [new Float64Array(n), new Float64Array(n)];
  for (let i = 0; i < n; i++) {
    const k = samples[i].curvature;
    if (Math.abs(k) < 1 / 42) continue;
    const inner = k > 0 ? 1 : 0;
    for (let d = -4; d <= 4; d++) out[inner][mod(i + d, n)] = KERB_WIDTH;
    for (let d = 4; d <= 14; d++) out[1 - inner][mod(i + d, n)] = KERB_WIDTH;
  }
  for (let side = 0; barriers && side < 2; side++) {
    for (let i = 0; i < n; i++) {
      if (barriers[side][i] < samples[i].w / 2 + KERB_WIDTH + 0.1) out[side][i] = 0;
    }
  }
  return out;
}

/** Поребрики из данных: между проекциями from и to по ходу движения, с указанной стороны. */
function dataKerbs(list, samples, projectS, step) {
  const n = samples.length;
  const out = [new Float64Array(n), new Float64Array(n)];
  for (const k of list) {
    const from = Math.round(projectS(k.from) / step);
    const to = Math.round(projectS(k.to) / step);
    const side = out[k.side === 'right' ? 1 : 0];
    for (let d = 0; d <= mod(to - from, n); d++) side[mod(from + d, n)] = k.width ?? KERB_WIDTH;
  }
  return out;
}

/** Перемычка: незамкнутый Catmull-Rom через точки, шаг около 1 м, с нормалями. */
function buildExtra(e) {
  const p = e.points;
  const line = [];
  for (let i = 0; i + 1 < p.length; i++) {
    const [a, b] = [p[i], p[i + 1]];
    const before = p[i - 1] ?? { x: 2 * a.x - b.x, y: 2 * a.y - b.y };
    const after = p[i + 2] ?? { x: 2 * b.x - a.x, y: 2 * b.y - a.y };
    const parts = Math.max(1, Math.round(Math.hypot(b.x - a.x, b.y - a.y) / STEP));
    for (let k = 0; k < parts; k++) {
      const q = catmullRom(before, a, b, after, k / parts);
      line.push({ x: q.x, z: -q.y });
    }
  }
  line.push({ x: p.at(-1).x, z: -p.at(-1).y });
  line.forEach((c, i) => {
    const a = line[Math.max(0, i - 1)];
    const b = line[Math.min(line.length - 1, i + 1)];
    const len = Math.hypot(b.x - a.x, b.z - a.z) || 1;
    c.nx = -(b.z - a.z) / len;
    c.nz = (b.x - a.x) / len;
  });
  return { id: e.id, width: e.width ?? 6, drivable: e.drivable !== false, samples: line };
}

/** Лежит ли точка на полотне перемычки. */
export function onExtra(extra, x, z, margin = 0) {
  const r2 = (extra.width / 2 + margin) ** 2;
  const s = extra.samples;
  for (let i = 0; i + 1 < s.length; i++) {
    const ex = s[i + 1].x - s[i].x;
    const ez = s[i + 1].z - s[i].z;
    const k = clamp(((x - s[i].x) * ex + (z - s[i].z) * ez) / (ex * ex + ez * ez || 1e-9), 0, 1);
    if ((x - s[i].x - ex * k) ** 2 + (z - s[i].z - ez * k) ** 2 <= r2) return true;
  }
  return false;
}

/** Отрезки ограждения с нормалью внутрь участка. */
function buildBounds(points) {
  const pts = points.map((p) => ({ x: p.x, z: -p.y }));
  const area = pts.reduce((sum, a, i) => {
    const b = pts[(i + 1) % pts.length];
    return sum + a.x * b.z - b.x * a.z;
  }, 0);
  const sign = area > 0 ? 1 : -1;
  const edges = pts.map((a, i) => {
    const b = pts[(i + 1) % pts.length];
    const len = Math.hypot(b.x - a.x, b.z - a.z);
    const tx = (b.x - a.x) / len;
    const tz = (b.z - a.z) / len;
    return { ax: a.x, az: a.z, bx: b.x, bz: b.z, tx, tz, nx: -tz * sign, nz: tx * sign, length: len, wall: points[i].wall ?? 'fence' };
  });
  return { points: pts, edges };
}

export function buildTrack(json) {
  const { samples, length, step } = resample(json);
  const n = samples.length;
  const site = json.site?.length >= 3 ? json.site.map((p) => ({ x: p.x, z: -p.y })) : null;
  // bounds заменяет коридоры: внутри ограждения карт ездит свободно
  const bounds = json.bounds?.length >= 3 ? buildBounds(json.bounds) : null;
  const barriers = bounds ? null : buildBarriers(samples, site);
  const extras = (json.extras ?? []).map(buildExtra);
  const startS = mod(json.start?.s ?? 0, length);

  /** Проекция на отрезок i→i+1. */
  function onSegment(x, z, i) {
    const a = samples[i];
    const b = samples[(i + 1) % n];
    const ex = b.x - a.x;
    const ez = b.z - a.z;
    const len2 = ex * ex + ez * ez || 1e-9;
    const k = clamp(((x - a.x) * ex + (z - a.z) * ez) / len2, 0, 1);
    const dx = x - (a.x + ex * k);
    const dz = z - (a.z + ez * k);
    const cross = ex * dz - ez * dx;
    return { k, d2: dx * dx + dz * dz, sign: cross >= 0 ? 1 : -1 };
  }

  const dist2 = (x, z, i) => (x - samples[i].x) ** 2 + (z - samples[i].z) ** 2;

  function nearest(x, z) {
    let best = 0;
    let bd = Infinity;
    for (let i = 0; i < n; i++) {
      const d = dist2(x, z, i);
      if (d < bd) { bd = d; best = i; }
    }
    return best;
  }

  function project(x, z, hintIndex) {
    let best = 0;
    if (hintIndex === undefined || hintIndex === null || hintIndex < 0) {
      best = nearest(x, z);
    } else {
      // Окно вокруг подсказки, сдвигается, пока минимум на его краю.
      best = hintIndex % n;
      for (let guard = 0; guard < 8; guard++) {
        const from = best;
        let bd = dist2(x, z, best);
        for (let k = -6; k <= 6; k++) {
          const i = mod(from + k, n);
          const d = dist2(x, z, i);
          if (d < bd) { bd = d; best = i; }
        }
        if (best === from) break;
      }
      // Свободная езда: далеко от ленты ближайшим может стать другой участок
      if (bounds && dist2(x, z, best) > (samples[best].w / 2 + 2) ** 2) {
        const other = nearest(x, z);
        // Небольшой запас, чтобы на середине газона проекция не прыгала туда-сюда
        if (Math.sqrt(dist2(x, z, other)) < Math.sqrt(dist2(x, z, best)) - 0.3) best = other;
      }
    }
    const prev = mod(best - 1, n);
    const a = onSegment(x, z, prev);
    const b = onSegment(x, z, best);
    const [seg, base] = a.d2 < b.d2 ? [a, prev] : [b, best];
    return {
      s: mod((base + seg.k) * step, length),
      lateral: seg.sign * Math.sqrt(seg.d2),
      index: best,
    };
  }

  const kerbs = json.kerbs
    ? dataKerbs(json.kerbs, samples, (p) => project(p.x, -p.y).s, step)
    : autoKerbs(samples, barriers);
  const drivable = extras.filter((e) => e.drivable);

  /** Покрытие под точкой; x, z нужны, чтобы учесть перемычки. */
  function surfaceAt(lateral, index, x, z) {
    const over = Math.abs(lateral) - samples[index].w / 2;
    if (over <= 0) return 'asphalt';
    if (over <= kerbs[lateral > 0 ? 1 : 0][index]) return 'kerb';
    return x !== undefined && drivable.some((e) => onExtra(e, x, z)) ? 'asphalt' : 'grass';
  }

  /** Расстояние до ограждения или барьера; отрицательное — снаружи. */
  function clearance(x, z, proj = project(x, z)) {
    if (!bounds) return barriers[proj.lateral > 0 ? 1 : 0][proj.index] - Math.abs(proj.lateral);
    let d2 = Infinity;
    for (const e of bounds.edges) {
      const k = clamp((x - e.ax) * e.tx + (z - e.az) * e.tz, 0, e.length);
      d2 = Math.min(d2, (x - e.ax - e.tx * k) ** 2 + (z - e.az - e.tz * k) ** 2);
    }
    return inside({ x, z }, bounds.points) ? Math.sqrt(d2) : -Math.sqrt(d2);
  }

  /** Точка осевой на расстоянии s (с интерполяцией). */
  function at(s) {
    const f = mod(s, length) / step;
    const i = Math.floor(f) % n;
    const k = f - Math.floor(f);
    const a = samples[i];
    const b = samples[(i + 1) % n];
    const tx = a.tx + (b.tx - a.tx) * k;
    const tz = a.tz + (b.tz - a.tz) * k;
    return {
      index: i,
      x: a.x + (b.x - a.x) * k,
      y: a.y + (b.y - a.y) * k,
      z: a.z + (b.z - a.z) * k,
      w: a.w + (b.w - a.w) * k,
      heading: Math.atan2(tz, tx),
      curvature: a.curvature + (b.curvature - a.curvature) * k,
    };
  }

  return {
    id: json.id,
    name: json.name,
    provisional: !!json.provisional,
    length,
    step,
    samples,
    site,
    props: json.props ?? [],
    startS,
    sectors: json.sectors ?? [1 / 3, 2 / 3],
    bounds,    // { points, edges } или null
    barriers,  // коридор вдоль ленты; null, если задан bounds
    extras,
    kerbs,
    cutMargin: CUT_MARGIN,
    project,
    surfaceAt,
    clearance,
    at,
    /** Предел смещения центра карта в коридоре (только без bounds). */
    barrierAt: (lateral, index) => barriers[lateral > 0 ? 1 : 0][index],
    /** Карт стоит чуть позади линии: отсчёт начинается с её пересечения. */
    startPose() {
      const p = at(startS - 14);
      return { x: p.x, y: p.y, z: p.z, heading: p.heading, index: p.index };
    },
  };
}

/**
 * Та же трасса в обратную сторону. Линия старта остаётся на месте и первой точкой;
 * всё, что не зависит от направления (bounds, extras, props, site), не меняется.
 */
export function reverseTrack(json) {
  const [first, ...rest] = json.centerline;
  const out = { ...json, centerline: [first, ...rest.reverse()] };
  if (json.direction) out.direction = json.direction === 'cw' ? 'ccw' : 'cw';
  if (json.start?.s) {
    const { length } = resample(json);
    out.start = { ...json.start, s: mod(length - json.start.s, length) };
  }
  if (json.sectors) out.sectors = json.sectors.map((v) => Number((1 - v).toFixed(12))).reverse();
  if (json.kerbs) {
    out.kerbs = json.kerbs.map((k) => ({ ...k, side: k.side === 'left' ? 'right' : 'left', from: k.to, to: k.from }));
  }
  return out;
}

function segmentsCross(a, b, c, d) {
  const o = (p, q, r) => (q.x - p.x) * (r.z - p.z) - (q.z - p.z) * (r.x - p.x);
  return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0;
}

function inside(p, poly) {
  let odd = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i];
    const b = poly[j];
    if (a.z > p.z !== b.z > p.z && p.x < ((b.x - a.x) * (p.z - a.z)) / (b.z - a.z) + a.x) odd = !odd;
  }
  return odd;
}

/** Основные измерения ленты — для валидатора, отчётов и тестов. */
export function measureTrack(json) {
  const { samples, length } = resample(json);
  const n = samples.length;
  let maxK = 0;
  let turn = 0;
  for (const c of samples) maxK = Math.max(maxK, Math.abs(c.curvature));
  for (let i = 0; i < n; i++) {
    const a = samples[i];
    const b = samples[(i + 1) % n];
    turn += Math.atan2(a.tx * b.tz - a.tz * b.tx, a.tx * b.tx + a.tz * b.tz);
  }
  return { samples, length, minRadius: 1 / Math.max(maxK, 1e-9), turn };
}

const finite = (p) => Number.isFinite(p?.x) && Number.isFinite(p?.y);

export function validateTrack(json) {
  const errors = [];
  const pts = json?.centerline;
  if (!Array.isArray(pts) || pts.length < 4) {
    return { ok: false, errors: ['centerline: нужно не меньше 4 точек'] };
  }
  const bad = pts.findIndex((p) => !Number.isFinite(p?.x) || !Number.isFinite(p?.y)
    || (p.w !== undefined && !(p.w > 0)) || (p.elev !== undefined && !Number.isFinite(p.elev)));
  if (bad >= 0) return { ok: false, errors: [`centerline[${bad}]: некорректная точка`] };
  if (json.defaultWidth !== undefined && !(json.defaultWidth > 0)) {
    return { ok: false, errors: ['defaultWidth должна быть положительной'] };
  }

  // Осевая замыкается сама; ошибка — если последний отрезок явно «перепрыгивает» участок.
  const gaps = pts.map((p, i) => {
    const q = pts[(i + 1) % pts.length];
    return Math.hypot(q.x - p.x, q.y - p.y);
  });
  if (gaps.some((g) => g < 0.01)) errors.push('centerline: совпадающие соседние точки (первую точку в конце повторять не нужно)');
  const closing = gaps.pop();
  if (closing > 2 * Math.max(...gaps)) errors.push(`осевая не замкнута: разрыв ${closing.toFixed(1)} м между последней и первой точкой`);

  const { samples, length, minRadius, turn } = measureTrack(json);
  const n = samples.length;
  if (minRadius < 5) errors.push(`минимальный радиус ${minRadius.toFixed(2)} м меньше 5 м`);

  let crossing = false;
  let tight = null;
  for (let i = 0; i < n; i++) {
    for (let k = i + 2; k < n; k++) {
      const a = samples[i];
      const b = samples[k];
      const arc = Math.min(k - i, n - (k - i)) * (length / n);
      const need = (a.w + b.w) / 2 + 3;
      const d = Math.hypot(a.x - b.x, a.z - b.z);
      if (arc > 2.5 * need && d < need && (!tight || d < tight.d)) tight = { d, need, i, k };
      if (!crossing && arc > 1.5 && d < 3 && segmentsCross(a, samples[i + 1], b, samples[(k + 1) % n])) crossing = true;
    }
  }
  if (crossing) errors.push('осевая пересекает сама себя');
  if (tight) {
    errors.push(`зазор между участками s=${tight.i} и s=${tight.k} — ${tight.d.toFixed(1)} м, нужно ${tight.need.toFixed(1)} м`);
  }

  if (json.site) {
    const poly = json.site.map((p) => ({ x: p.x, z: -p.y }));
    const out = samples.find((c) => [-1, 1].some((k) => !inside({
      x: c.x + (c.nx * k * c.w) / 2,
      z: c.z + (c.nz * k * c.w) / 2,
    }, poly)));
    if (out) errors.push(`лента выходит за границу участка на s=${out.s.toFixed(0)} м`);
  }
  if (json.bounds) {
    const poly = json.bounds;
    if (poly.length < 3 || poly.some((p) => !finite(p))) {
      errors.push('bounds: нужно не меньше 3 точек с координатами');
    } else {
      const wall = buildBounds(poly);
      const gap = (x, z) => Math.min(...wall.edges.map((e) => {
        const k = clamp((x - e.ax) * e.tx + (z - e.az) * e.tz, 0, e.length);
        return Math.hypot(x - e.ax - e.tx * k, z - e.az - e.tz * k);
      }));
      const bad = samples.find((c) => [-1, 1].some((k) => {
        const p = { x: c.x + (c.nx * k * c.w) / 2, z: c.z + (c.nz * k * c.w) / 2 };
        return !inside(p, wall.points) || gap(p.x, p.z) < 2;
      }));
      if (bad) errors.push(`до ограждения bounds меньше 2 м на s=${bad.s.toFixed(0)} м`);
    }
  }
  (json.kerbs ?? []).forEach((k, i) => {
    if (!['left', 'right'].includes(k.side) || !finite(k.from) || !finite(k.to) || (k.width !== undefined && !(k.width > 0))) {
      errors.push(`kerbs[${i}]: нужны side, from, to и положительная ширина`);
    }
  });
  (json.extras ?? []).forEach((e, i) => {
    if (!(e.points?.length >= 2) || !e.points.every(finite) || (e.width !== undefined && !(e.width > 0))) {
      errors.push(`extras[${i}]: нужны две точки и положительная ширина`);
    }
  });
  if (json.direction && !crossing && (turn > 0 ? 'cw' : 'ccw') !== json.direction) {
    errors.push(`direction="${json.direction}" не совпадает с порядком точек`);
  }
  const sec = json.sectors;
  if (sec && !sec.every((v, i) => v > (sec[i - 1] ?? 0) && v < 1)) errors.push('sectors: нужны возрастающие доли от 0 до 1');
  if (json.provisional && Math.abs(length - 850) > 10) {
    errors.push(`длина временной конфигурации ${length.toFixed(1)} м, нужно 850 ± 10 м`);
  }
  return { ok: errors.length === 0, errors };
}
