// Чистый модуль: запись и воспроизведение круга.

export const GHOST_RATE = 20; // поз в секунду
const POS = 100;              // точность 1 см
const ANG = 1000;             // точность 0.001 рад

const lerp = (a, b, k) => a + (b - a) * k;

/** Кратчайшая интерполяция курса. */
export function lerpAngle(a, b, k) {
  const d = Math.atan2(Math.sin(b - a), Math.cos(b - a));
  return a + d * k;
}

const mixPose = (a, b, k) => ({ x: lerp(a.x, b.x, k), z: lerp(a.z, b.z, k), heading: lerpAngle(a.heading, b.heading, k) });
const pick = (p) => ({ x: p.x, z: p.z, heading: p.heading });

/** Записывает позы в точные моменты k / GHOST_RATE независимо от шага вызова. */
export function createRecorder(limitSeconds = 300) {
  let frames = [];
  let last = null; // { t, pose }
  const push = (t, pose) => {
    while (frames.length / GHOST_RATE <= t + 1e-9 && frames.length < limitSeconds * GHOST_RATE) {
      const at = frames.length / GHOST_RATE;
      const k = last && t > last.t ? Math.max(0, (at - last.t) / (t - last.t)) : 1;
      frames.push(last ? mixPose(last.pose, pose, k) : pick(pose));
    }
    last = { t, pose: pick(pose) };
  };
  return {
    record: push,
    /** Завершает запись позой на финише и начинает новую. */
    finish(duration, pose) {
      if (pose) push(duration, pose);
      const ghost = { duration, frames: [...frames, last ? last.pose : pick(pose)] };
      frames = [];
      last = null;
      return ghost;
    },
    reset() {
      frames = [];
      last = null;
    },
  };
}

/** Поза призрака в момент t; за пределами круга — крайняя поза. */
export function sampleGhost(ghost, t) {
  const f = ghost.frames;
  const end = f.length - 1;
  if (t >= ghost.duration || end === 0) return pick(f[end]);
  const q = Math.max(0, t) * GHOST_RATE;
  const i = Math.min(Math.floor(q), end - 1);
  const t0 = i / GHOST_RATE;
  const t1 = i + 1 === end ? ghost.duration : (i + 1) / GHOST_RATE;
  return mixPose(f[i], f[i + 1], t1 > t0 ? Math.max(0, Math.min(1, (t - t0) / (t1 - t0))) : 1);
}

/** Строка «g1;длительность в мс;dx,dz,dh;…» — целые разности в base36. */
export function serializeGhost(ghost) {
  let prev = [0, 0, 0];
  let heading = ghost.frames[0].heading;
  const rows = ghost.frames.map((f) => {
    heading = lerpAngle(heading, f.heading, 1); // без скачка на ±π
    const cur = [Math.round(f.x * POS), Math.round(f.z * POS), Math.round(heading * ANG)];
    const row = cur.map((v, i) => (v - prev[i]).toString(36)).join(',');
    prev = cur;
    return row;
  });
  return ['g1', Math.round(ghost.duration * 1000), ...rows].join(';');
}

/** Обратное преобразование; null, если строка повреждена. */
export function deserializeGhost(text) {
  if (typeof text !== 'string') return null;
  const [tag, ms, ...rows] = text.split(';');
  if (tag !== 'g1' || !(Number(ms) > 0) || !rows.length) return null;
  const acc = [0, 0, 0];
  const frames = [];
  for (const row of rows) {
    const d = row.split(',').map((v) => parseInt(v, 36));
    if (d.length !== 3 || d.some((v) => !Number.isFinite(v))) return null;
    d.forEach((v, i) => { acc[i] += v; });
    frames.push({ x: acc[0] / POS, z: acc[1] / POS, heading: acc[2] / ANG });
  }
  return { duration: Number(ms) / 1000, frames };
}
