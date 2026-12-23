import test from 'node:test';
import assert from 'node:assert/strict';
import { filterControls, restControls } from '../js/core/controls.js';
import { createKart, engineTorque, forwardSpeed, speedOf, step, stepOnTrack, wheelLoads, ENGINE, KART, PHYSICS_DT as DT, TYRE } from '../js/core/physics.js';
import { corridorTrack, realTrack } from './helpers.js';

const KMH = 3.6;
const G = 9.81;
const run = (s, input, surface, seconds, each) => {
  for (let i = 0; i < seconds / DT; i++) {
    s = step(s, typeof input === 'function' ? input(s) : input, surface, DT);
    each?.(s, i * DT);
  }
  return s;
};

const kart = (kmh, more = {}) => createKart({ speed: kmh / KMH, ...more });
const deg = (rad) => (rad * 180) / Math.PI;

/** Средние за последние секунды: боковое ускорение (g) при удержании скорости газом. */
function lateralG(surface, kmh, steer = 1) {
  let sum = 0;
  let n = 0;
  run(kart(kmh), (s) => ({ steer, throttle: Math.max(0, Math.min(1, 0.3 + (kmh / KMH - speedOf(s)) * 1.5)) }), surface, 6, (s, t) => {
    if (t < 3) return;
    sum += Math.abs(s.yawRate) * speedOf(s);
    n++;
  });
  return sum / n / G;
}

// --- Целевые показатели из ARCHITECTURE.md, 4.2 ---

test('цель: максимальная скорость 78–84 км/ч, упирается в ограничитель', (t) => {
  const s = run(createKart(), { throttle: 1 }, 'asphalt', 60);
  t.diagnostic(`vmax = ${(forwardSpeed(s) * KMH).toFixed(1)} км/ч при ${s.rpm.toFixed(0)} об/мин`);
  assert.ok(forwardSpeed(s) * KMH >= 78 && forwardSpeed(s) * KMH <= 84);
  assert.ok(s.rpm > ENGINE.limiter - ENGINE.limiterBand && s.rpm <= ENGINE.limiter);
});

test('цель: разгон 0–60 км/ч за 5,5–8 с', (t) => {
  let at = null;
  run(createKart(), { throttle: 1 }, 'asphalt', 12, (s, time) => { if (at === null && forwardSpeed(s) * KMH >= 60) at = time; });
  t.diagnostic(`0–60 = ${at.toFixed(2)} с`);
  assert.ok(at >= 5.5 && at <= 8);
});

test('цель: торможение 80 → 0 за 34–46 м, курс уходит меньше чем на 3°', (t) => {
  let worst = 0;
  const stop = (start) => {
    let s = start;
    while (forwardSpeed(s) > 0.05) {
      s = step(s, { brake: 1 }, 'asphalt', DT);
      worst = Math.max(worst, Math.abs(deg(s.heading)));
    }
    return Math.hypot(s.x, s.z);
  };
  const d = stop(kart(80));
  stop({ ...kart(80), yawRate: 0.05 }); // и с начальным возмущением
  t.diagnostic(`80–0 = ${d.toFixed(1)} м (${((80 / KMH) ** 2 / 2 / d / G).toFixed(2)} g), курс ${worst.toFixed(2)}°`);
  assert.ok(d >= 34 && d <= 46 && worst < 3);
});

test('цель: на сбросе газа при 60 км/ч замедление 0,10–0,20 g', (t) => {
  const s = run(kart(60), {}, 'asphalt', 0.5);
  const a = (60 / KMH - forwardSpeed(s)) / 0.5 / G;
  t.diagnostic(`${a.toFixed(3)} g`);
  assert.ok(a >= 0.1 && a <= 0.2);
});

test('цель: боковое ускорение 1,25–1,45 g на асфальте при 50 км/ч, ≤ 0,6 g на траве', (t) => {
  const a = lateralG('asphalt', 50);
  const g = Math.max(...[0.3, 0.5, 0.7, 1].map((steer) => lateralG('grass', 50, steer)));
  t.diagnostic(`асфальт ${a.toFixed(2)} g, трава до ${g.toFixed(2)} g`);
  assert.ok(a >= 1.25 && a <= 1.45, `асфальт ${a}`);
  assert.ok(g <= 0.6, `трава ${g}`);
  for (const v of [30, 40, 65]) {
    const q = lateralG('asphalt', v);
    t.diagnostic(`${v} км/ч: ${q.toFixed(2)} g`);
    assert.ok(q <= 1.45, `${v} км/ч: ${q}`);
  }
});

test('цель: ступенька руля при 50 км/ч — 90 % за 0,2–0,5 с, перерегулирование ≤ 15 %, без колебаний', (t) => {
  for (const steer of [0.25, 0.5, 1]) {
    const yaw = [];
    run(kart(50), (s) => ({ steer, throttle: Math.max(0, Math.min(1, 0.3 + (50 / KMH - speedOf(s)) * 1.5)) }), 'asphalt', 3, (s) => yaw.push(s.yawRate));
    const end = yaw.slice(-60).reduce((a, b) => a + b) / 60;
    const rise = yaw.findIndex((r) => r >= 0.9 * end) * DT;
    const over = Math.max(...yaw) / end - 1;
    const swings = yaw.slice(150).filter((r, i, a) => i && i < a.length - 1 && (r - a[i - 1]) * (a[i + 1] - r) < 0 && Math.abs(r / end - 1) > 0.02).length;
    t.diagnostic(`руль ${steer * 100} %: ${rise.toFixed(2)} с, перерегулирование ${(over * 100).toFixed(1)} %`);
    if (steer <= 0.5) assert.ok(rise >= 0.2 && rise <= 0.5, `${rise}`);
    assert.ok(rise <= 0.5 && over <= 0.15 && swings === 0, `${rise} ${over} ${swings}`);
  }
});

test('цель: в медленном повороте под газом радиус на ≥ 10 % больше, чем на сбросе', (t) => {
  const V = 25 / KMH;
  const radius = (steer, throttle) => {
    let s = kart(25);
    let sum = 0;
    let n = 0;
    for (let i = 0; i < 3 / DT; i++) {
      s = step(s, { steer, throttle }, 'asphalt', DT);
      const k = V / speedOf(s); // скорость закреплена: сравниваются только силы
      s = { ...s, vx: s.vx * k, vz: s.vz * k };
      if (i > 2 / DT) { sum += s.yawRate / V; n++; }
    }
    return n / sum;
  };
  for (const steer of [0.5, 0.8, 1]) {
    const [on, off] = [radius(steer, 1), radius(steer, 0)];
    t.diagnostic(`руль ${steer * 100} %: ${on.toFixed(2)} м под газом, ${off.toFixed(2)} м на сбросе, +${((on / off - 1) * 100).toFixed(0)} %`);
    assert.ok(on / off >= (steer < 0.8 ? 1.05 : 1.1), `${on / off}`);
  }
});

test('цель: тормоз в повороте разворачивает заднюю ось, отпущенный карт выравнивается', (t) => {
  let s = run(kart(60), { steer: 0.5, throttle: 0.4 }, 'asphalt', 0.8);
  let rear = 0;
  let front = 0;
  s = run(s, { steer: 0.5, brake: 1 }, 'asphalt', 0.6, (q) => {
    if (q.slipRear * TYRE.slipRear > rear) [rear, front] = [q.slipRear * TYRE.slipRear, q.slipFront * TYRE.slipFront];
  });
  const from = s.heading;
  let turned = 0;
  s = run(s, {}, 'asphalt', 3, (q) => { turned = Math.max(turned, Math.abs(deg(q.heading - from))); });
  t.diagnostic(`увод: зад ${deg(rear).toFixed(1)}°, перед ${deg(front).toFixed(1)}°; после отпускания ещё ${turned.toFixed(0)}°`);
  assert.ok(rear > front);
  assert.ok(turned < 90 && Math.abs(s.yawRate) < 0.02);
});

// --- Устройство модели ---

test('нагрузки: сумма равна весу, перенос вперёд-назад и наружу, руль разгружает внутреннее заднее', () => {
  const W = KART.mass * G;
  const [fl, fr, rl, rr] = wheelLoads(0, 0, 0);
  assert.ok(Math.abs(fl + fr + rl + rr - W) < 1e-6 && fl === fr && rl === rr && rl > fl);
  const brake = wheelLoads(-6, 0, 0);
  assert.ok(brake[0] > fl && brake[2] < rl);
  const right = wheelLoads(0, 10, 0); // поворот направо
  assert.ok(right[0] > right[1] && right[2] > right[3]);
  assert.ok(wheelLoads(0, 10, 0.3)[3] < right[3]);
  for (const n of [brake, right, wheelLoads(3, -12, -0.3)]) assert.ok(Math.abs(n.reduce((a, b) => a + b) - W) < 1e-6 && n.every((v) => v >= 0));
});

test('двигатель: данные GX390 — 26,5 Н·м при 2500 и 8,7 кВт при 3600, выше мощность не растёт', () => {
  const kw = (rpm) => (engineTorque(rpm) * rpm * Math.PI) / 30000;
  assert.equal(engineTorque(2500), 26.5);
  assert.ok(Math.abs(kw(3600) - 8.7) < 0.05);
  for (let r = 1000; r <= ENGINE.limiter; r += 100) assert.ok(kw(r) <= 8.75, `${r}: ${kw(r)}`);
});

test('старт: сцепление буксует, карт трогается сразу, к 30 км/ч сомкнуто', () => {
  const half = run(createKart(), { throttle: 1 }, 'asphalt', 0.5);
  assert.ok(half.x > 0.05 && half.clutchSlip > 0.9 && half.rpm > 1900);
  const s = run(half, { throttle: 1 }, 'asphalt', 3.5);
  assert.ok(forwardSpeed(s) * KMH > 30 && s.clutchSlip < 0.05);
});

test('блокировка задней оси лишает её боковой силы', () => {
  const s = run({ ...kart(50), brake: 1 }, { steer: 0.6, brake: 1 }, 'grass', 0.7);
  assert.ok(s.axle * KART.wheelRadius < speedOf(s) * 0.3, 'на траве ось заблокирована');
});

test('на месте карт не дрожит: после остановки скорость и вращение ровно ноль', () => {
  const s = run(run(kart(30), { brake: 0.6, steer: 0.5 }, 'asphalt', 1), {}, 'asphalt', 25);
  assert.equal(speedOf(s), 0);
  assert.equal(s.yawRate, 0);
  const both = run(createKart(), { throttle: 1, brake: 1, steer: 1 }, 'asphalt', 4);
  assert.ok(speedOf(both) < 0.02 && Math.hypot(both.x, both.z) < 0.05);
});

test('с клавиатуры: руль и тормоз вместе не ставят карт поперёк', (t) => {
  for (const v of [35, 50, 65, 80]) {
    let s = kart(v);
    let keys = restControls();
    let slide = 0;
    for (let i = 0; i < 4 / DT && speedOf(s) > 1; i++) {
      const braking = i * DT > 0.4;
      keys = filterControls(keys, { steer: 1, throttle: braking ? 0 : 1, brake: braking ? 1 : 0 }, speedOf(s), DT);
      s = step(s, keys, 'asphalt', DT);
      const side = -s.vx * Math.sin(s.heading) + s.vz * Math.cos(s.heading);
      slide = Math.max(slide, Math.abs(deg(Math.atan2(side, forwardSpeed(s)))));
    }
    t.diagnostic(`${v} км/ч: занос до ${slide.toFixed(0)}°`);
    assert.ok(slide < 35, `${v}: ${slide}`);
  }
});

test('руль вправо поворачивает направо, влево — симметрично', () => {
  const go = (steer) => run(createKart({ speed: 10 }), { steer, throttle: 0.5 }, 'asphalt', 1);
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
  let s = run(createKart({ speed: 5 }), { brake: 1 }, 'asphalt', 5);
  assert.ok(forwardSpeed(s) < -1 && forwardSpeed(s) > -3.5);
  s = run(s, { throttle: 1 }, 'asphalt', 3);
  assert.ok(forwardSpeed(s) > 2);
});

test('занос гаснет: боковое скольжение и вращение сходят на нет', () => {
  const s = run({ ...createKart({ speed: 14 }), vz: 6, yawRate: 2 }, { steer: 0 }, 'asphalt', 4);
  assert.ok(Math.abs(s.yawRate) < 0.01);
  assert.ok(Math.abs(-s.vx * Math.sin(s.heading) + s.vz * Math.cos(s.heading)) < 0.05);
});

test('step чистый и детерминированный', () => {
  const s = Object.freeze({ ...createKart({ speed: 9 }), vz: 1 });
  const input = Object.freeze({ throttle: 0.7, brake: 0, steer: 0.3 });
  assert.deepEqual(step(s, input, 'asphalt', DT), step(s, input, 'asphalt', DT));
});

test('без bounds карт не покидает коридор ни с одной точки, при любом угле удара', () => {
  const track = corridorTrack();
  for (let i = 0; i < track.samples.length; i += 9) {
    const c = track.samples[i];
    for (const angle of [-2.6, -1.57, -0.7, 0.7, 1.57, 2.6]) {
      const heading = c.heading + angle;
      let s = createKart({ x: c.x, z: c.z, heading, speed: 22 });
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
  const track = corridorTrack();
  const c = track.at(track.startS);
  const shoot = (angle, seconds) => {
    const heading = c.heading + angle;
    let s = createKart({ x: c.x, z: c.z, heading, speed: 15 });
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

test('bounds: карт не выходит наружу ни из одной точки и ни под каким углом', () => {
  const track = realTrack();
  for (const [x, y] of [[-60, 85], [75, 85], [90, -78], [-40, -92], [-60, -60], [-70, 0], [0, 85], [85, 0], [10, 0]]) {
    for (let a = 0; a < 360; a += 15) {
      const heading = (a * Math.PI) / 180;
      for (const speed of [23, 60]) { // 60 м/с — заведомо быстрее, чем умеет карт
        let s = createKart({ x, z: -y, heading, speed: speed });
        let { index } = track.project(s.x, s.z);
        for (let k = 0; k < 8 / DT; k++) {
          const r = stepOnTrack(s, { throttle: 1, steer: 0 }, track, index);
          s = r.state;
          index = r.proj.index;
          const c = track.clearance(s.x, s.z);
          assert.ok(c > 0.6, `(${x},${y}) ${a}°: до ограждения ${c}`);
        }
      }
    }
  }
});

test('bounds: у стенки и в углах с одним только газом карт не застревает', () => {
  const track = realTrack();
  const { edges } = track.bounds;
  for (const e of edges) {
    for (const u of [0.02, 0.25, 0.5, 0.75, 0.98]) {
      for (let a = -80; a <= 80; a += 20) {
        // Вплотную к стенке, носом в неё под углом a от нормали
        const heading = Math.atan2(-e.nz, -e.nx) + (a * Math.PI) / 180;
        const x = e.ax + e.tx * e.length * u + e.nx * 1.2;
        const z = e.az + e.tz * e.length * u + e.nz * 1.2;
        let s = createKart({ x, z, heading });
        let { index } = track.project(x, z);
        let path = 0;
        let late = 0; // лучшая скорость за последние 10 с: доехав до угла, карт сначала разворачивается
        for (let k = 0; k < 20 / DT; k++) {
          const r = stepOnTrack(s, { throttle: 1 }, track, index);
          path += Math.hypot(r.state.x - s.x, r.state.z - s.z);
          s = r.state;
          index = r.proj.index;
          if (k > 10 / DT) late = Math.max(late, speedOf(s));
        }
        assert.ok(late > 2 && path > 12, `стенка ${edges.indexOf(e)}, ${u}, угол ${a}: ${late.toFixed(2)} м/с, ${path.toFixed(1)} м`);
      }
    }
  }
});

test('bounds: лобовой удар гасит скорость, касательный почти нет', () => {
  const track = realTrack();
  const hit = (a) => {
    const heading = (a * Math.PI) / 180;
    let s = createKart({ x: 88, z: 0, heading, speed: 15 });
    let { index } = track.project(s.x, s.z);
    for (let k = 0; k < 5 / DT; k++) {
      const before = speedOf(s);
      const r = stepOnTrack(s, {}, track, index);
      s = r.state;
      index = r.proj.index;
      if (r.impact > 0.5) return speedOf(s) / before;
    }
    return assert.fail('стенка не задета');
  };
  assert.ok(hit(0) < 0.4);
  assert.ok(hit(75) > 0.7);
});

test('перемычка держит как асфальт, пит-лейн — как трава', () => {
  const track = realTrack();
  const slow = (x, y, heading) => {
    let s = createKart({ x, z: -y, heading, speed: 12 });
    const { index } = track.project(s.x, s.z);
    for (let k = 0; k < 30; k++) s = stepOnTrack(s, {}, track, index).state;
    return speedOf(s);
  };
  assert.ok(slow(-14, -14.3, Math.PI) > 11.7);
  assert.ok(slow(-14, -25, Math.PI) < 11.4);
});
