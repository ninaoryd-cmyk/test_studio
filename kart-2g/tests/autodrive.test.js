import test from 'node:test';
import assert from 'node:assert/strict';
import { createAutopilot, planLap, racingLine } from '../js/core/autopilot.js';
import { createLap, resetLapPosition, updateLap } from '../js/core/lap.js';
import { createKart, speedOf, stepOnTrack, PHYSICS_DT as DT } from '../js/core/physics.js';
import { realTrack, reversedTrack } from './helpers.js';
import { keyboardDriver } from './keys.js';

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
    run, out, drive,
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

const FROM = 8; // с, разгон с места в замеры плавности не входит

for (const [name, make] of [['против часовой', realTrack], ['по часовой', reversedTrack]]) {
  test(`автопроезд ${name}: круги 48–54 с, внутри полотна, плавный руль`, (t) => {
    const track = make();
    const { line } = planLap(track);
    const s = session(track);
    let before = 0;
    let max = 0;
    let sum = 0;
    let n = 0;
    let peak = 0;
    let sign = 0;
    let flipped = -Infinity;
    let quick = 0; // перекладки руля чаще раза в секунду там, где линия прямая
    let time = 0;
    const { laps, vmax, maxLateral, impacts } = s.run(170, (kart, proj) => {
      time += DT;
      const rate = (kart.steerAngle - before) / DT;
      before = kart.steerAngle;
      if (time > FROM) {
        max = Math.max(max, Math.abs(rate));
        sum += rate * rate;
        n++;
        peak = Math.max(peak, Math.abs(kart.ay) / 9.81);
        const now = Math.abs(kart.steerAngle) > 0.008 ? Math.sign(kart.steerAngle) : 0;
        if (now && now !== sign) {
          if (Math.abs(line[proj.index].k) < 1 / 100 && time - flipped < 1) quick++;
          sign = now;
          flipped = time;
        }
      }
      return s.drive(kart, proj);
    });
    t.diagnostic(`круги: ${laps.map((l) => l.time.toFixed(2)).join(', ')} с; макс. ${(vmax * 3.6).toFixed(1)} км/ч, пик ${peak.toFixed(2)} g; уход от осевой ${maxLateral.toFixed(2)} м`);
    t.diagnostic(`скорость поворота колёс: макс. ${max.toFixed(2)}, среднеквадратичная ${Math.sqrt(sum / n).toFixed(3)} рад/с; частых перекладок на прямых: ${quick}`);
    assert.ok(laps.length >= 3);
    for (const l of laps) assert.ok(l.valid && l.sectors.length === 3, `${l.time} ${l.valid}`);
    // Первый круг — с места: линию карт пересекает ещё на разгоне
    for (const l of laps.slice(1)) assert.ok(l.time >= 48 && l.time <= 54, `${l.time}`);
    assert.ok(laps[0].time <= 56);
    assert.equal(impacts, 0);
    assert.ok(max < 1.3 && quick === 0, `${max} ${quick}`);
  });

  test(`«клавишный» водитель ${name} проходит действительный круг`, (t) => {
    const track = make();
    const drive = keyboardDriver(track);
    const { laps, maxLateral, impacts } = session(track).run(170, (kart, proj) => {
      const c = drive(kart, proj);
      assert.ok([-1, 0, 1].includes(drive.keys.steer));
      return c;
    });
    t.diagnostic(`круги: ${laps.map((l) => `${l.time.toFixed(2)}${l.valid ? '' : ' (не в зачёт)'}`).join(', ')} с; уход от осевой ${maxLateral.toFixed(2)} м`);
    assert.ok(laps.length >= 2 && laps.every((l) => l.valid) && impacts === 0);
  });
}

test('траектория лежит внутри полотна с запасом', () => {
  for (const track of [realTrack(), reversedTrack()]) {
    racingLine(track).forEach((d, i) => assert.ok(Math.abs(d) <= track.samples[i].w / 2 - 0.8, `${i}: ${d}`));
  }
});

for (const [name, counted, driven] of [['против часовой', realTrack, reversedTrack], ['по часовой', reversedTrack, realTrack]]) {
  test(`режим «${name}»: круг во встречном направлении не засчитывается`, () => {
    const road = driven();
    const judge = counted();
    const drive = createAutopilot(road);
    let kart = createKart(road.startPose());
    let proj = road.project(kart.x, kart.z);
    let seen = judge.project(kart.x, kart.z);
    let lap = createLap({ length: judge.length, startS: judge.startS, sectors: judge.sectors, cutMargin: judge.cutMargin });
    let travelled = 0;
    const events = [];
    for (let i = 0; i < 140 / DT; i++) {
      const r = stepOnTrack(kart, drive(kart, proj), road, proj.index);
      travelled += Math.hypot(r.state.x - kart.x, r.state.z - kart.z);
      kart = r.state;
      proj = r.proj;
      seen = judge.project(kart.x, kart.z, seen.index);
      const u = updateLap(lap, { s: seen.s, lateral: seen.lateral, halfWidth: judge.samples[seen.index].w / 2 }, DT);
      lap = u.state;
      events.push(...u.events);
    }
    assert.ok(travelled > 2 * road.length, 'карт действительно проехал два круга');
    assert.equal(events.filter((e) => e.type === 'lap' || e.type === 'sector').length, 0);
    assert.equal(lap.laps, 0);
    assert.equal(lap.best, null);
  });
}

test('хаотичная езда не выводит за участок, после сброса автопилот завершает круг', () => {
  const track = realTrack();
  const s = session(track);
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  let input = { throttle: 1, brake: 0, steer: 0 };
  let n = 0;
  s.run(120, () => {
    if (n++ % 60 === 0) input = { throttle: rnd() < 0.85 ? 1 : 0, brake: rnd() < 0.1 ? 1 : 0, steer: rnd() * 2 - 1 };
    assert.ok(track.clearance(s.kart.x, s.kart.z) > 0.6);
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

test('срезка через газон не даёт действительного круга', () => {
  const track = realTrack();
  // Со стартовой прямой напрямик к разным местам трассы, дальше автопилот
  for (const [x, y] of [[28, 10], [49, 0], [30, -40], [-1, 25], [-45, 30], [70, 30], [-62, 60]]) {
    const s = session(track);
    s.run(6);
    let arrived = false;
    s.run(60, (kart, proj) => {
      if (!arrived && Math.hypot(kart.x - x, kart.z + y) < 5) arrived = true;
      if (arrived) return s.drive(kart, proj);
      const want = Math.atan2(-y - kart.z, x - kart.x);
      const d = Math.atan2(Math.sin(want - kart.heading), Math.cos(want - kart.heading));
      // На траве радиус большой: мимо цели на полном газу карт кружил бы вокруг неё
      return { throttle: Math.abs(d) > 0.4 && speedOf(kart) > 4 ? 0 : 1, brake: 0, steer: Math.max(-1, Math.min(1, d * 2)) };
    });
    assert.ok(arrived, `не доехал до ${x},${y}`);
    // Первый действительный круг возможен только полным проездом от линии до линии
    for (const l of s.out.laps) assert.ok(!l.valid || l.time > 50, `${x},${y}: ${l.time}`);
    const first = s.out.laps[0];
    assert.ok(!first || !first.valid, `${x},${y}: первый же круг засчитан`);
  }
});

test('от ограждения, носом в стенку, автопилот возвращается на трассу без сброса', () => {
  const track = realTrack();
  const drive = createAutopilot(track);
  for (const e of track.bounds.edges) {
    for (const u of [0.05, 0.5, 0.95]) {
      const x = e.ax + e.tx * e.length * u + e.nx * 1.2;
      const z = e.az + e.tz * e.length * u + e.nz * 1.2;
      let kart = createKart({ x, z, heading: Math.atan2(-e.nz, -e.nx) + 0.2 });
      let proj = track.project(x, z);
      for (let k = 0; k < 40 / DT; k++) {
        const r = stepOnTrack(kart, drive(kart, proj), track, proj.index);
        kart = r.state;
        proj = r.proj;
      }
      assert.ok(Math.abs(proj.lateral) < track.samples[proj.index].w / 2 && speedOf(kart) > 4, `стенка ${track.bounds.edges.indexOf(e)}, ${u}: ${proj.lateral.toFixed(1)} м от осевой, ${speedOf(kart).toFixed(1)} м/с`);
    }
  }
});
