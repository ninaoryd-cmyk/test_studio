import test from 'node:test';
import assert from 'node:assert/strict';
import { createLap, resetLapPosition, updateLap } from '../js/core/lap.js';

const L = 900;
const config = { length: L, startS: 100, sectors: [1 / 3, 2 / 3], cutMargin: 1.5 };
const DT = 0.01;

/** Ведёт точку вдоль s со скоростью v до координаты to (накопленной), собирая события. */
function driver(best) {
  let state = createLap(config, best);
  let s = 90;
  const events = [];
  const feed = (dt, lateral = 0) => {
    const r = updateLap(state, { s: ((s % L) + L) % L, lateral, halfWidth: 4 }, dt);
    state = r.state;
    events.push(...r.events);
  };
  feed(0);
  const api = {
    events,
    get state() { return state; },
    set state(v) { state = v; },
    get s() { return s; },
    go(to, v = 20, lateral = 0) {
      const dir = Math.sign(to - s);
      while ((to - s) * dir > 1e-9) {
        const d = Math.min(Math.abs(to - s), v * DT);
        s += dir * d;
        feed(d / v, lateral);
      }
      return api;
    },
    types: () => events.map((e) => e.type).join(' '),
    laps: () => events.filter((e) => e.type === 'lap'),
  };
  return api;
}

test('первое пересечение запускает отсчёт, полный круг засчитан с точным временем', () => {
  const d = driver().go(100 + L + 5);
  assert.equal(d.types(), 'start sector sector lap');
  const lap = d.laps()[0];
  assert.ok(Math.abs(lap.time - L / 20) < 1e-6, `${lap.time}`);
  assert.equal(lap.valid, true);
  assert.equal(lap.isBest, true);
  assert.ok(lap.sectors.every((t) => Math.abs(t - 15) < 1e-6));
  assert.ok(Math.abs(d.state.time - 5 / 20) < 1e-6);
});

test('дельты к лучшему и обновление рекорда', () => {
  const d = driver().go(100 + L + 1).go(100 + 2 * L + 1, 25);
  const [, second] = d.laps();
  assert.equal(second.isBest, true);
  assert.ok(second.delta < -8.9);
  const sector = d.events.filter((e) => e.type === 'sector')[2];
  assert.ok(sector.delta < -2.9);
  d.go(100 + 3 * L + 1, 15);
  assert.equal(d.laps()[2].isBest, false);
  assert.ok(d.laps()[2].delta > 0);
  assert.ok(Math.abs(d.state.best.time - second.time) < 1e-9);
  assert.ok(Math.abs(d.state.last.time - d.laps()[2].time) < 1e-9);
});

test('срезка: круг недействителен и не становится лучшим; граница — полуширина + 1.5 м', () => {
  const ok = driver().go(300).go(320, 20, 5.45).go(100 + L + 1);
  assert.equal(ok.laps()[0].valid, true);
  const d = driver().go(300).go(320, 20, -5.55).go(100 + L + 1);
  assert.equal(d.events.filter((e) => e.type === 'invalid').length, 1);
  assert.equal(d.laps()[0].valid, false);
  assert.equal(d.laps()[0].reason, 'cut');
  assert.equal(d.state.best, null);
  d.go(100 + 2 * L + 1);
  assert.equal(d.laps()[1].valid, true);
  assert.ok(d.state.best);
});

test('скачок проекции вдоль трассы — срезка', () => {
  const d = driver().go(300);
  const r = updateLap(d.state, { s: 360, lateral: 0, halfWidth: 4 }, DT);
  assert.equal(r.state.valid, false);
});

test('прыжок через газон не проходит секторы и линию, круг не засчитан', () => {
  // Старт, затем сразу 90 % круга: линия пересечена, но круга нет
  const d = driver().go(150);
  const jump = (to) => {
    const r = updateLap(d.state, { s: to % L, lateral: 0, halfWidth: 4 }, DT);
    d.state = r.state;
    return r.events;
  };
  assert.deepEqual(jump(100 + 0.45 * L).map((e) => e.type), ['invalid']);
  assert.equal(d.state.nextSector, 0);
  assert.deepEqual(jump(100 + 0.9 * L), []);
  let events = [];
  for (let s = 100 + 0.9 * L; s < 100 + L + 2; s += 0.5) events = events.concat(jump(s));
  assert.deepEqual(events.map((e) => e.type), ['start'], 'на линии начинается новый круг, старый не засчитан');
  assert.equal(d.state.laps, 0);
  assert.equal(d.state.valid, true);
  assert.equal(d.state.best, null);
});

test('езда задом через линию не засчитывает круг и не ломает счёт', () => {
  const d = driver().go(105).go(80).go(110);
  assert.equal(d.laps().length, 0);
  assert.equal(d.types(), 'start');
  d.go(100 + L + 1);
  assert.equal(d.laps().length, 1);
  assert.ok(d.laps()[0].time > L / 20, 'время, потраченное задом, входит в круг');
  // Туда-сюда сразу после финиша лишних кругов не даёт
  d.go(100 + L - 10).go(100 + L + 10).go(100 + L - 10).go(100 + L + 10);
  assert.equal(d.laps().length, 1);
  assert.equal(d.state.debt, 0);
});

test('полный круг задом не засчитывается, даже если потом пересечь линию вперёд', () => {
  const d = driver().go(105).go(105 - L - 20).go(105 - L + 10);
  assert.equal(d.laps().length, 0);
});

test('без всех секторов по порядку круг не засчитывается', () => {
  const d = driver().go(110);
  d.state = { ...d.state, nextSector: 1, prev: L - 1 }; // второй сектор не пройден
  const r = updateLap(d.state, { s: 101, lateral: 0, halfWidth: 4 }, DT);
  assert.equal(r.events.filter((e) => e.type === 'lap').length, 0);
});

test('сброс делает круг недействительным, следующий — снова действителен', () => {
  const d = driver().go(500);
  d.state = resetLapPosition(d.state, 500);
  assert.equal(d.state.valid, false);
  assert.equal(d.state.reason, 'reset');
  d.go(100 + L + 1);
  assert.equal(d.laps()[0].valid, false);
  d.go(100 + 2 * L + 1);
  assert.equal(d.laps()[1].valid, true);
  // Сброс до старта ничего не портит
  const e = driver();
  e.state = resetLapPosition(e.state, 90);
  e.go(100 + L + 1);
  assert.equal(e.laps()[0].valid, true);
});

test('updateLap не изменяет входное состояние', () => {
  const st = Object.freeze({ ...createLap(config), prev: 890, running: true, nextSector: 2, splits: Object.freeze([1, 2]) });
  const r = updateLap(st, { s: 105, lateral: 0, halfWidth: 4 }, DT);
  assert.equal(r.events.at(-1).type, 'lap');
  assert.equal(st.laps, 0);
});
