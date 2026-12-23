import { readFileSync } from 'node:fs';
import { buildTrack, reverseTrack } from '../js/core/track.js';

export const loadTrackJson = () => JSON.parse(readFileSync(new URL('../data/track-2g.json', import.meta.url), 'utf8'));

/** Овал: две прямые по 100 м и полуокружности радиуса r. */
export function ovalJson(r = 20, overrides = {}) {
  const pts = [];
  for (let x = -40; x <= 40; x += 10) pts.push({ x, y: r });
  for (let a = 90; a >= -90; a -= 15) pts.push({ x: 50 + r * Math.cos((a * Math.PI) / 180), y: r * Math.sin((a * Math.PI) / 180) });
  for (let x = 40; x >= -40; x -= 10) pts.push({ x, y: -r });
  for (let a = 270; a >= 90; a -= 15) pts.push({ x: -50 + r * Math.cos((a * Math.PI) / 180), y: r * Math.sin((a * Math.PI) / 180) });
  return { id: 'oval', name: 'Овал', direction: 'cw', defaultWidth: 8, centerline: pts, start: { s: 0 }, sectors: [0.33, 0.66], ...overrides };
}

export const realTrack = () => buildTrack(loadTrackJson());
export const reversedTrack = () => buildTrack(reverseTrack(loadTrackJson()));

/** Та же осевая без ограждения и поребриков — прежний режим с коридором барьеров. */
export function corridorTrack() {
  const { bounds, kerbs, extras, ...json } = loadTrackJson();
  return buildTrack(json);
}
