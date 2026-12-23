import test from 'node:test';
import assert from 'node:assert/strict';
import { createRecorder, deserializeGhost, sampleGhost, serializeGhost } from '../js/core/ghost.js';

const pose = (t) => ({ x: 60 * Math.cos(t / 5), z: -40 * Math.sin(t / 5), heading: -t / 5 - Math.PI / 2 });
const near = (a, b, eps, msg) => assert.ok(Math.abs(a - b) <= eps, `${msg}: ${a} ≠ ${b}`);
const angle = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));

function record(duration, dt) {
  const rec = createRecorder();
  for (let t = 0; t < duration; t += dt) rec.record(t, pose(t));
  return rec.finish(duration, pose(duration));
}

test('запись → сериализация → воспроизведение', () => {
  const g = record(48.317, 1 / 120);
  const back = deserializeGhost(serializeGhost(g));
  near(back.duration, 48.317, 1e-3, 'длительность');
  assert.equal(back.frames.length, g.frames.length);
  for (let t = 0; t <= 48.3; t += 0.013) {
    const a = sampleGhost(back, t);
    const b = pose(t);
    near(a.x, b.x, 0.03, `x(${t})`);
    near(a.z, b.z, 0.03, `z(${t})`);
    assert.ok(angle(a.heading, b.heading) < 0.004, `курс(${t})`);
  }
});

test('частота записи 20 Гц не зависит от шага', () => {
  assert.equal(record(10, 1 / 120).frames.length, record(10, 1 / 37).frames.length);
});

test('за пределами круга — крайние позы', () => {
  const g = record(5, 1 / 60);
  near(sampleGhost(g, -1).x, pose(0).x, 1e-6, 'начало');
  near(sampleGhost(g, 99).x, pose(5).x, 1e-6, 'конец');
});

test('курс интерполируется через ±π по короткой дуге', () => {
  const g = { duration: 0.05, frames: [{ x: 0, z: 0, heading: 3.1 }, { x: 0, z: 0, heading: -3.1 }] };
  assert.ok(angle(sampleGhost(g, 0.025).heading, Math.PI) < 1e-6);
  assert.ok(angle(sampleGhost(deserializeGhost(serializeGhost(g)), 0.025).heading, Math.PI) < 2e-3);
});

test('минутный круг занимает меньше 20 КБ', () => {
  assert.ok(serializeGhost(record(60, 1 / 120)).length < 20_000);
});

test('повреждённые данные → null', () => {
  for (const bad of [null, '', 'g1', 'g1;0;1,1,1', 'g2;1000;1,1,1', 'g1;1000;1,1', 'g1;1000;1,!,1', 42]) {
    assert.equal(deserializeGhost(bad), null, String(bad));
  }
});
