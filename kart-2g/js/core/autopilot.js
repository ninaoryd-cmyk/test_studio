// Чистый модуль: простой контроллер «держись осевой».
// Используется в тестах (автопроезд) и в фоне меню (показательный круг).
import { KART, SURFACES, forwardSpeed, steerLimit } from './physics.js';

/** Профиль скорости по кривизне: предел в повороте + торможение заранее. */
export function speedProfile(track, { grip = 0.9, decel = 7 } = {}) {
  const n = track.samples.length;
  const v = track.samples.map((c) => Math.min(30,
    Math.sqrt((grip * SURFACES.asphalt.mu * 9.81) / Math.max(Math.abs(c.curvature), 1e-4))));
  for (let pass = 0; pass < 2; pass++) {
    for (let i = n - 1; i >= 0; i--) {
      v[i] = Math.min(v[i], Math.sqrt(v[(i + 1) % n] ** 2 + 2 * decel * track.step));
    }
  }
  return v;
}

export function createAutopilot(track, options) {
  const profile = speedProfile(track, options);
  const n = profile.length;
  return function drive(state, proj) {
    const speed = forwardSpeed(state);
    const look = 2.5 + 0.28 * Math.max(0, speed);
    const p = track.at(proj.s + look);
    const dx = p.x - state.x;
    const dz = p.z - state.z;
    const cos = Math.cos(state.heading);
    const sin = Math.sin(state.heading);
    const ahead = dx * cos + dz * sin;
    const right = -dx * sin + dz * cos;
    const k = (2 * right) / Math.max(1, dx * dx + dz * dz);
    const g = (k * speed * speed) / (SURFACES.asphalt.mu * 9.81); // доля предела
    const delta = Math.atan(k * (KART.frontArm + KART.rearArm)) + g * 0.03;
    const steer = ahead > 0 ? delta / steerLimit(speed) : Math.sign(right || 1);
    const target = profile[(proj.index + Math.round(speed * 0.08)) % n];
    const err = target - speed;
    return {
      steer: Math.max(-1, Math.min(1, steer)),
      throttle: err > 0 ? Math.min(1, err * 0.8) : 0,
      brake: err < -0.4 ? Math.min(1, -err * 0.35) : 0,
    };
  };
}
