import test from 'node:test';
import assert from 'node:assert/strict';
import { buildTrack, measureTrack, validateTrack, KERB_WIDTH } from '../js/core/track.js';
import { loadTrackJson, ovalJson, corridorTrack, realTrack } from './helpers.js';

test('файл реальной трассы проходит валидатор', () => {
  const json = loadTrackJson();
  assert.deepEqual(validateTrack(json), { ok: true, errors: [] });
  assert.equal(json.provisional, false);
  assert.equal(json.direction, 'ccw');
});

test('реальная трасса: около 819 м, радиус ≥ 5 м, против часовой', () => {
  const m = measureTrack(loadTrackJson());
  assert.ok(Math.abs(m.length - 819) < 2, `длина ${m.length}`);
  assert.ok(m.minRadius >= 5, `радиус ${m.minRadius}`);
  assert.ok(Math.abs(m.turn + 2 * Math.PI) < 1e-6);
});

test('овал: длина, кривизна и направление', () => {
  const m = measureTrack(ovalJson(20));
  assert.ok(Math.abs(m.length - (200 + 2 * Math.PI * 20)) < 2, `${m.length}`);
  assert.ok(Math.abs(m.minRadius - 20) < 2, `${m.minRadius}`);
  assert.ok(Math.abs(m.turn - 2 * Math.PI) < 1e-6);
});

test('валидатор ловит ошибки геометрии', () => {
  const errs = (j) => validateTrack(j).errors.join('; ');
  assert.equal(validateTrack(ovalJson()).ok, true);
  assert.match(errs({ ...ovalJson(), direction: 'ccw' }), /direction/);
  assert.match(errs(ovalJson(4.2)), /радиус/);
  assert.match(errs({ ...ovalJson(), provisional: true }), /длина временной/);
  assert.match(errs({ ...ovalJson(), site: [{ x: -60, y: 60 }, { x: -60, y: -60 }, { x: 60, y: -60 }, { x: 60, y: 60 }] }), /границу участка/);
  assert.match(errs({ ...ovalJson(), sectors: [0.7, 0.3] }), /sectors/);
  const open = ovalJson();
  open.centerline = open.centerline.slice(0, 22);
  assert.match(errs(open), /не замкнута/);
  // Восьмёрка
  const eight = [];
  for (let a = 0; a < 360; a += 10) {
    const t = (a * Math.PI) / 180;
    eight.push({ x: 60 * Math.sin(t), y: 40 * Math.sin(2 * t) });
  }
  assert.match(errs({ centerline: eight }), /пересекает/);
  // Гантель с узкой перемычкой
  const narrow = ovalJson(20).centerline.map((p) => ({ x: p.x, y: Math.abs(p.x) < 25 ? Math.sign(p.y) * 4.5 : p.y }));
  assert.match(errs({ ...ovalJson(), centerline: narrow }), /зазор/);
  assert.equal(validateTrack({}).ok, false);
  assert.equal(validateTrack({ centerline: [{ x: 0, y: 0 }, { x: 'a', y: 0 }, { x: 1, y: 1 }, { x: 0, y: 1 }] }).ok, false);
});

test('project: s, знак lateral, локальный поиск совпадает с полным', () => {
  const t = realTrack();
  for (let i = 0; i < t.samples.length; i += 7) {
    const c = t.samples[i];
    for (const lat of [-3, 0, 3]) {
      const x = c.x + c.nx * lat;
      const z = c.z + c.nz * lat;
      const p = t.project(x, z, i + 4);
      assert.ok(Math.abs(p.lateral - lat) < 0.1, `i=${i} lat=${lat} → ${p.lateral}`);
      const ds = Math.abs(p.s - c.s);
      assert.ok(Math.min(ds, t.length - ds) < 0.6, `i=${i} s=${c.s} → ${p.s}`);
      const full = t.project(x, z);
      assert.ok(Math.abs(full.s - p.s) < 1e-6);
    }
  }
});

/** Поверхность в точке (x — восток, y — север). */
const surface = (t, x, y) => {
  const p = t.project(x, -y);
  return t.surfaceAt(p.lateral, p.index, x, -y);
};

test('поребрики без поля kerbs ставятся сами, с полем — только из данных', () => {
  const t = corridorTrack();
  const kerb = t.samples.findIndex((_, i) => t.kerbs[1][i]);
  const half = t.samples[kerb].w / 2;
  assert.equal(t.surfaceAt(0, kerb), 'asphalt');
  assert.equal(t.surfaceAt(half + KERB_WIDTH / 2, kerb), 'kerb');
  assert.equal(t.surfaceAt(half + KERB_WIDTH + 0.2, kerb), 'grass');
  const none = buildTrack({ ...loadTrackJson(), kerbs: [] });
  assert.ok(none.kerbs.every((side) => side.every((w) => w === 0)));
});

test('каждый поребрик из данных лежит на своей стороне между from и to', () => {
  const json = loadTrackJson();
  const t = realTrack();
  json.kerbs.forEach((k, i) => {
    const a = t.project(k.from.x, -k.from.y);
    const b = t.project(k.to.x, -k.to.y);
    const sign = k.side === 'right' ? 1 : -1;
    assert.ok(a.lateral * sign > 0 && b.lateral * sign > 0, `kerbs[${i}]: точки с другой стороны ленты`);
    const len = (b.s - a.s + t.length) % t.length;
    assert.ok(len > 3 && len < 160, `kerbs[${i}]: длина ${len}`);
    const width = k.width ?? 1.2;
    for (let d = 1; d < len - 1; d += 2) {
      const c = t.at(a.s + d);
      const s = t.samples[c.index];
      assert.equal(t.surfaceAt(sign * (s.w / 2 + width - 0.1), c.index), 'kerb', `kerbs[${i}] +${d} м`);
      assert.equal(t.surfaceAt(sign * (s.w / 2 + width + 0.1), c.index), 'grass', `kerbs[${i}] +${d} м`);
    }
  });
});

test('поребрик у (−64.5, −40) справа есть, напротив слева на старте прямой — нет', () => {
  const t = realTrack();
  const p = t.project(-64.5, 40); // сама точка — на кромке асфальта
  const edge = t.samples[p.index].w / 2;
  assert.ok(Math.abs(p.lateral - edge) < 0.5);
  assert.equal(t.surfaceAt(edge + 0.6, p.index), 'kerb');
  const q = t.project(-66, 20); // s ≈ 26: слева поребрик начинается только с s ≈ 41
  const c = t.samples[q.index + 3];
  assert.equal(t.surfaceAt(c.w / 2 + 0.5, q.index + 3), 'kerb');
  assert.equal(t.surfaceAt(-c.w / 2 - 0.5, q.index + 3), 'grass');
  // Восточная прямая и вся верхняя: снаружи (справа) сплошной поребрик
  for (const [x, y] of [[71, 30], [30, 71]]) {
    const { index } = t.project(x, -y);
    assert.equal(t.surfaceAt(t.samples[index].w / 2 + 0.6, index), 'kerb', `${x},${y}`);
    assert.equal(t.surfaceAt(-t.samples[index].w / 2 - 0.6, index), 'grass', `${x},${y}`);
  }
});

test('перемычки дают асфальт, пит-лейн и газон — нет', () => {
  const t = realTrack();
  for (const [x, y] of [[-20, -15], [-37.5, -30], [58, 22.5], [40, -27], [-8, -55], [-40, -50]]) {
    assert.equal(surface(t, x, y), 'asphalt', `${x},${y}`);
  }
  for (const [x, y] of [[-20, -30], [35, 10], [60, -80], [-79, 10], [-71.5, 68]]) {
    assert.equal(surface(t, x, y), 'grass', `${x},${y}`);
  }
  assert.equal(t.extras.find((e) => e.id === 'pit-lane').drivable, false);
});

test('project находит новый участок, когда карт уехал через газон', () => {
  const t = realTrack();
  let index = t.project(-64, 20).index;
  for (let x = -64; x <= 20; x += 0.2) {
    const p = t.project(x, 10, index);
    const full = t.project(x, 10);
    assert.ok(Math.abs(Math.abs(p.lateral) - Math.abs(full.lateral)) < 0.5, `x=${x}: ${p.lateral} против ${full.lateral}`);
    index = p.index;
  }
  assert.ok(Math.abs(t.samples[index].x - 28) < 3);
});

test('валидатор проверяет bounds, kerbs и extras', () => {
  const json = loadTrackJson();
  const errs = (patch) => validateTrack({ ...json, ...patch }).errors.join('; ');
  assert.match(errs({ bounds: json.bounds.map((p) => ({ ...p, x: p.x * 0.9 })) }), /bounds/);
  assert.match(errs({ bounds: [{ x: 0, y: 0 }] }), /bounds/);
  assert.match(errs({ kerbs: [{ side: 'top', from: { x: 0, y: 0 }, to: { x: 1, y: 1 } }] }), /kerbs\[0\]/);
  assert.match(errs({ extras: [{ points: [{ x: 0, y: 0 }] }] }), /extras\[0\]/);
});

test('без bounds: барьеры не на асфальте, коридоры соседей не перекрываются', () => {
  const t = corridorTrack();
  for (const side of [0, 1]) {
    t.samples.forEach((c, i) => {
      const d = t.barriers[side][i];
      assert.ok(d >= c.w / 2 + 0.8, `s=${i}: барьер ${d}`);
      assert.ok(d <= c.w / 2 + 6 + 1e-9);
      const sign = side ? 1 : -1;
      const full = t.project(c.x + c.nx * sign * d, c.z + c.nz * sign * d);
      assert.ok(Math.abs(full.lateral) > d - 0.4, `s=${i}: барьер залез в чужой коридор`);
    });
  }
});

test('здания стоят за ограждением', () => {
  const t = realTrack();
  for (const p of t.props) {
    const a = ((p.rot ?? 0) * Math.PI) / 180;
    for (let u = -0.5; u <= 0.5; u += 0.1) {
      for (const v of [-0.5, 0.5]) {
        const x = p.x + u * p.w * Math.cos(a) - v * p.d * Math.sin(a);
        const y = p.y + u * p.w * Math.sin(a) + v * p.d * Math.cos(a);
        assert.ok(t.clearance(x, -y) < -1, `${p.label}: ${t.clearance(x, -y)}`);
      }
    }
  }
});

test('ширина и высота точек интерполируются, стартовая поза позади линии', () => {
  const json = ovalJson();
  json.centerline[4] = { ...json.centerline[4], w: 11, elev: 1.5 };
  json.start = { s: 30 };
  const t = buildTrack(json);
  assert.ok(Math.max(...t.samples.map((c) => c.w)) > 10.8);
  assert.ok(Math.max(...t.samples.map((c) => c.y)) > 1.4);
  const p = t.startPose();
  assert.ok(Math.abs(t.project(p.x, p.z).s - 16) < 0.5);
  assert.ok(Math.abs(p.heading) < 0.05);
});
