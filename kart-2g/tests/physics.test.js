import test from 'node:test';
import assert from 'node:assert/strict';
import { createKart, forwardSpeed, speedOf, step, stepOnTrack, PHYSICS_DT as DT } from '../js/core/physics.js';
import { realTrack } from './helpers.js';

const KMH = 3.6;
const run = (s, input, surface, seconds, each) => {
  for (let i = 0; i < seconds / DT; i++) {
    s = step(s, typeof input === 'function' ? input(s) : input, surface, DT);
    each?.(s, i * DT);
  }
  return s;
};

/** Установившееся боковое ускорение на полном руле, g. */
function lateralG(surface, v0) {
  let sum = 0;
  let n = 0;
  run({ ...createKart(), vx: v0 }, (s) => ({ steer: 1, throttle: forwardSpeed(s) < v0 ? 1 : 0 }), surface, 8, (s, t) => {
    if (t < 4) return;
    sum += Math.abs(s.yawRate) * speedOf(s);
    n++;
  });
  return sum / n / 9.81;
}

test('максимальная скорость 78–86 км/ч', (t) => {
  const v = forwardSpeed(run(createKart(), { throttle: 1 }, 'asphalt', 90)) * KMH;
  t.diagnostic(`vmax = ${v.toFixed(1)} км/ч`);
  assert.ok(v >= 78 && v <= 86);
});

test('разгон 0–60 км/ч за 5–8 с', (t) => {
  let at = null;
  run(createKart(), { throttle: 1 }, 'asphalt', 12, (s, time) => { if (at === null && forwardSpeed(s) * KMH >= 60) at = time; });
  t.diagnostic(`0–60 = ${at.toFixed(2)} с`);
  assert.ok(at >= 5 && at <= 8);
});

test('торможение 80 → 0 не длиннее 30 м', (t) => {
  let s = { ...createKart(), vx: 80 / KMH };
  while (s.vx > 0) s = step(s, { brake: 1 }, 'asphalt', DT);
  t.diagnostic(`80–0 = ${s.x.toFixed(1)} м`);
  assert.ok(s.x > 10 && s.x <= 30);
});

test('боковое ускорение на асфальте 1.1–1.4 g, на траве ≤ 0.6 g', (t) => {
  for (const v0 of [10, 14, 18]) {
    const a = lateralG('asphalt', v0);
    const g = lateralG('grass', v0);
    t.diagnostic(`${(v0 * KMH).toFixed(0)} км/ч: асфальт ${a.toFixed(2)} g, трава ${g.toFixed(2)} g`);
    assert.ok(a >= 1.1 && a <= 1.4, `асфальт ${a}`);
    assert.ok(g <= 0.6 && g < a * 0.6, `трава ${g}`);
  }
});

test('руль вправо поворачивает направо, влево — симметрично', () => {
  const go = (steer) => run({ ...createKart(), vx: 10 }, { steer, throttle: 0.5 }, 'asphalt', 1);
  const right = go(0.6);
  const left = go(-0.6);
  assert.ok(right.heading > 0.2 && right.z > 0.5);
  assert.ok(Math.abs(right.heading + left.heading) < 1e-9);
});

test('стоящий карт не едет и не вращается от одного руля', () => {
  const s = run(createKart(), { steer: 1 }, 'asphalt', 3);
  assert.ok(Math.hypot(s.x, s.z) < 0.01 && Math.abs(s.heading) < 0.01);
});

test('тормоз останавливает, затем включает медленный задний ход', () => {
  let s = run({ ...createKart(), vx: 5 }, { brake: 1 }, 'asphalt', 5);
  assert.ok(forwardSpeed(s) < -1 && forwardSpeed(s) > -3.5);
  s = run(s, { throttle: 1 }, 'asphalt', 3);
  assert.ok(forwardSpeed(s) > 2);
});

test('занос гаснет: боковое скольжение и вращение сходят на нет', () => {
  const s = run({ ...createKart(), vx: 14, vz: 6, yawRate: 2 }, { steer: 0 }, 'asphalt', 4);
  assert.ok(Math.abs(s.yawRate) < 0.01);
  assert.ok(Math.abs(-s.vx * Math.sin(s.heading) + s.vz * Math.cos(s.heading)) < 0.05);
});

test('step чистый и детерминированный', () => {
  const s = Object.freeze({ ...createKart(), vx: 9, vz: 1 });
  const input = Object.freeze({ throttle: 0.7, brake: 0, steer: 0.3 });
  assert.deepEqual(step(s, input, 'asphalt', DT), step(s, input, 'asphalt', DT));
});

test('карт не покидает коридор ни с одной точки, при любом угле удара', () => {
  const track = realTrack();
  for (let i = 0; i < track.samples.length; i += 9) {
    const c = track.samples[i];
    for (const angle of [-2.6, -1.57, -0.7, 0.7, 1.57, 2.6]) {
      const heading = c.heading + angle;
      let s = { ...createKart({ x: c.x, z: c.z, heading }), vx: 22 * Math.cos(heading), vz: 22 * Math.sin(heading) };
      let index = i;
      for (let k = 0; k < 240; k++) {
        const r = stepOnTrack(s, { throttle: 1, steer: 0 }, track, index);
        s = r.state;
        index = r.proj.index;
        const lim = track.barrierAt(r.proj.lateral, index);
        assert.ok(Math.abs(r.proj.lateral) <= lim + 0.05, `s=${i} угол ${angle}: ${r.proj.lateral} > ${lim}`);
        assert.ok(Number.isFinite(s.x + s.z + s.heading));
      }
      // Глобальная проекция подтверждает: в соседний коридор не проскочил.
      const jump = Math.abs(track.project(s.x, s.z).s - r0(track, s, index));
      assert.ok(Math.min(jump, track.length - jump) < 25, `перескок на ${jump} м`);
    }
  }
});
const r0 = (track, s, index) => track.project(s.x, s.z, index).s;

test('удар о барьер гасит скорость, а под углом карт уезжает вдоль стенки', () => {
  const track = realTrack();
  const c = track.at(track.startS);
  const shoot = (angle, seconds) => {
    const heading = c.heading + angle;
    let s = { ...createKart({ x: c.x, z: c.z, heading }), vx: 15 * Math.cos(heading), vz: 15 * Math.sin(heading) };
    let index = c.index;
    let impact = 0;
    let after = 0;
    for (let k = 0; k < seconds / DT; k++) {
      const r = stepOnTrack(s, { throttle: 1 }, track, index);
      s = r.state;
      index = r.proj.index;
      if (r.impact > 1 && !impact) { impact = r.impact; after = speedOf(s); }
    }
    const p = track.project(s.x, s.z, index);
    return { impact, after, s, along: p.s - track.startS };
  };
  const head = shoot(Math.PI / 2, 5);
  assert.ok(head.impact > 5 && head.after < head.impact * 0.4, `удар ${head.impact} → ${head.after}`);
  assert.ok(speedOf(head.s) > 1.5, `застрял: ${speedOf(head.s)}`);
  const glance = shoot(0.35, 3);
  assert.ok(glance.along > 12, `вдоль стенки ${glance.along} м`);
});
