// localStorage: лучший круг с призраком и настройки. Хранилища может не быть — игра работает и без него.
import { deserializeGhost, serializeGhost } from './core/ghost.js';
import { PHYSICS_MODEL } from './core/physics.js';

const PREFIX = 'kart-2g:v1:';

function read(key) {
  try {
    return JSON.parse(localStorage.getItem(PREFIX + key));
  } catch {
    return null;
  }
}

function write(key, value) {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

/** Рекорд привязан к геометрии и версии физики: после их замены старые времена не показываются. */
export function trackKey(json) {
  const text = JSON.stringify([json.centerline, json.defaultWidth, json.start, json.sectors]);
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return `best:${json.id}:m${PHYSICS_MODEL}:${(h >>> 0).toString(36)}`;
}

const times = (a) => Array.isArray(a) && a.every((v) => Number.isFinite(v));

export function loadBest(key, sectorCount) {
  const d = read(key);
  if (!d || !(d.time > 0) || !times(d.splits) || !times(d.sectors) || d.splits.length !== sectorCount) return null;
  return { best: { time: d.time, splits: d.splits, sectors: d.sectors }, ghost: deserializeGhost(d.ghost) };
}

export const saveBest = (key, best, ghost) => write(key, { ...best, ghost: serializeGhost(ghost) });
export const loadSettings = () => ({ sound: true, camera: 'chase', ...read('settings') });
export const saveSettings = (s) => write('settings', s);
