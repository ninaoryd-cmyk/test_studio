import test from 'node:test';
import assert from 'node:assert/strict';
import { buildTrack, measureTrack, validateTrack, KERB_WIDTH } from '../js/core/track.js';
import { loadTrackJson, ovalJson, realTrack } from './helpers.js';

test('временная трасса проходит валидатор и помечена как временная', () => {
  const json = loadTrackJson();
  assert.deepEqual(validateTrack(json), { ok: true, errors: [] });
  assert.equal(json.provisional, true);
});

test('временная трасса: 850 ± 10 м, радиус ≥ 5 м, асфальт ≥ 8 м от границы', () => {
  const json = loadTrackJson();
  const m = measureTrack(json);
  assert.ok(Math.abs(m.length - 850) <= 10, `длина ${m.length}`);
  assert.ok(m.minRadius >= 5, `радиус ${m.minRadius}`);
  let min = Infinity;
  for (const c of m.samples) {
    json.site.forEach((a, i) => {
      const b = json.site[(i + 1) % json.site.length];
      const ex = b.x - a.x;
      const ey = b.y - a.y;
      min = Math.min(min, Math.abs((c.x - a.x) * ey - (-c.z - a.y) * ex) / Math.hypot(ex, ey) - c.w / 2);
    });
  }
  assert.ok(min >= 8, `до границы ${min}`);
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

test('surfaceAt: асфальт, поребрик только там, где он есть, трава', () => {
  const t = realTrack();
  const half = 4;
  const kerb = t.samples.findIndex((_, i) => t.kerbs[1][i]);
  const plain = t.samples.findIndex((_, i) => !t.kerbs[1][i]);
  assert.equal(t.surfaceAt(0, kerb), 'asphalt');
  assert.equal(t.surfaceAt(half + KERB_WIDTH / 2, kerb), 'kerb');
  assert.equal(t.surfaceAt(half + KERB_WIDTH / 2, plain), 'grass');
  assert.equal(t.surfaceAt(half + KERB_WIDTH + 0.2, kerb), 'grass');
  assert.equal(t.surfaceAt(-half - 3, plain), 'grass');
});

test('барьеры: не на асфальте, внутри участка, коридоры соседей не перекрываются', () => {
  const t = realTrack();
  for (const side of [0, 1]) {
    t.samples.forEach((c, i) => {
      const d = t.barriers[side][i];
      assert.ok(d >= c.w / 2 + 1, `s=${i}: барьер ${d}`);
      assert.ok(d <= c.w / 2 + 6 + 1e-9);
      const sign = side ? 1 : -1;
      const full = t.project(c.x + c.nx * sign * d, c.z + c.nz * sign * d);
      assert.ok(Math.abs(full.lateral) > d - 0.4, `s=${i}: барьер залез в чужой коридор`);
    });
  }
});

test('здания не стоят в коридоре трассы', () => {
  const t = realTrack();
  for (const p of t.props.filter((q) => q.type === 'building')) {
    const a = ((p.rot ?? 0) * Math.PI) / 180;
    for (let u = -0.5; u <= 0.5; u += 0.1) {
      for (const v of [-0.5, 0.5]) {
        const lx = u * p.w;
        const ly = v * p.d;
        const x = p.x + lx * Math.cos(a) - ly * Math.sin(a);
        const y = p.y + lx * Math.sin(a) + ly * Math.cos(a);
        const q = t.project(x, -y);
        assert.ok(Math.abs(q.lateral) > t.barrierAt(q.lateral, q.index) + 0.7, `${p.label}: ${q.lateral}`);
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
