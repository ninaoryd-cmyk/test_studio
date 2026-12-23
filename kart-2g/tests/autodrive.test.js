import test from 'node:test';
import assert from 'node:assert/strict';
import { createAutopilot } from '../js/core/autopilot.js';
import { createLap, resetLapPosition, updateLap } from '../js/core/lap.js';
import { createKart, speedOf, stepOnTrack, PHYSICS_DT as DT } from '../js/core/physics.js';
import { realTrack } from './helpers.js';

function session(track) {
  const drive = createAutopilot(track);
  let kart = createKart(track.startPose());
  let proj = track.project(kart.x, kart.z);
  let lap = createLap({ length: track.length, startS: track.startS, sectors: track.sectors, cutMargin: track.cutMargin });
  const out = { laps: [], vmax: 0, maxLateral: 0, impacts: 0 };
  const run = (seconds, control = drive) => {
    for (let i = 0; i < seconds / DT; i++) {
      const r = stepOnTrack(kart, control(kart, proj), track, proj.index);
      kart = r.state;
      proj = r.proj;
      out.vmax = Math.max(out.vmax, speedOf(kart));
      out.maxLateral = Math.max(out.maxLateral, Math.abs(proj.lateral));
      if (r.impact) out.impacts++;
      const u = updateLap(lap, { s: proj.s, lateral: proj.lateral, halfWidth: track.samples[proj.index].w / 2 }, DT);
      lap = u.state;
      out.laps.push(...u.events.filter((e) => e.type === 'lap'));
    }
    return out;
  };
  return {
    run, out,
    get kart() { return kart; },
    get proj() { return proj; },
    reset() { // как в main.js: ближайшая точка осевой, нулевая скорость
      const p = track.at(proj.s);
      kart = createKart(p);
      proj = track.project(p.x, p.z, p.index);
      lap = resetLapPosition(lap, proj.s);
    },
  };
}

test('автопроезд: действительные круги за 40–65 с без касаний барьеров', (t) => {
  const { laps, vmax, maxLateral, impacts } = session(realTrack()).run(140);
  t.diagnostic(`круги: ${laps.map((l) => l.time.toFixed(2)).join(', ')} с; макс. скорость ${(vmax * 3.6).toFixed(1)} км/ч; уход от осевой ${maxLateral.toFixed(2)} м`);
  assert.ok(laps.length >= 2);
  for (const l of laps) assert.ok(l.valid && l.time >= 40 && l.time <= 65, `${l.time} ${l.valid}`);
  assert.equal(impacts, 0);
});

test('хаотичная езда не выводит за участок, после сброса автопилот завершает круг', () => {
  const track = realTrack();
  const s = session(track);
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  let input = { throttle: 1, brake: 0, steer: 0 };
  let n = 0;
  s.run(120, () => {
    if (n++ % 60 === 0) input = { throttle: rnd() < 0.85 ? 1 : 0, brake: rnd() < 0.1 ? 1 : 0, steer: rnd() * 2 - 1 };
    const lim = track.barrierAt(s.proj.lateral, s.proj.index);
    assert.ok(Math.abs(s.proj.lateral) <= lim + 0.05);
    return input;
  });
  assert.ok(s.out.impacts > 0, 'проверка должна задеть барьер');
  s.reset();
  assert.equal(speedOf(s.kart), 0);
  assert.ok(Math.abs(s.proj.lateral) < 0.05);
  s.out.laps.length = 0;
  s.run(140);
  assert.ok(s.out.laps.some((l) => l.valid && l.time < 65));
});

test('из любой точки у барьера, носом в стенку, автопилот выезжает без сброса', () => {
  const track = realTrack();
  const drive = createAutopilot(track);
  for (let i = 0; i < track.samples.length; i += 23) {
    for (const side of [-1, 1]) {
      const c = track.samples[i];
      const d = side * (track.barriers[side > 0 ? 1 : 0][i] - 0.7);
      let kart = createKart({ x: c.x + c.nx * d, z: c.z + c.nz * d, heading: c.heading + side * 1.4 });
      let proj = track.project(kart.x, kart.z, i);
      const from = proj.s;
      for (let k = 0; k < 12 / DT; k++) {
        const r = stepOnTrack(kart, drive(kart, proj), track, proj.index);
        kart = r.state;
        proj = r.proj;
      }
      const along = (proj.s - from + track.length) % track.length;
      assert.ok(along > 25 && along < track.length / 2, `s=${i} сторона ${side}: проехал ${along.toFixed(1)} м`);
    }
  }
});
