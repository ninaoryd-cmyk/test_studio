// Водитель «с клавиатуры». Без зависимостей от Node: smoke.mjs запускает его прямо в странице.
import { guide, planLap } from '../js/core/autopilot.js';
import { filterControls, restControls } from '../js/core/controls.js';
import { PHYSICS_DT, speedOf } from '../js/core/physics.js';

/**
 * Какие клавиши нажал бы игрок: руль только −1/0/+1, педали 0/1. steer — где руль сейчас.
 * Клавишу держит, пока руль не дойдёт до нужного положения, и отпускает — «подстукивает».
 */
export function chooseKeys(plan, kart, proj, steer, pace = 0.97) {
  const g = guide(plan, kart, proj);
  const want = (1.05 * g.curvature) / Math.max(0.02, 12.3 / Math.max(9, g.v * g.v));
  const miss = want - steer;
  const hold = Math.abs(want) >= 0.12 && Math.abs(steer) < Math.abs(want);
  const over = g.v - g.target * pace;
  return {
    steer: Math.abs(miss) > 0.12 ? Math.sign(miss) : hold ? Math.sign(want) : 0,
    throttle: over < 0.3 ? 1 : 0,
    brake: over > 1.2 ? 1 : 0,
  };
}

/** «Клавишный» водитель: те же клавиши через тот же фильтр, что в игре. */
export function keyboardDriver(track) {
  const plan = planLap(track);
  let state = restControls();
  const drive = (kart, proj) => {
    drive.keys = chooseKeys(plan, kart, proj, state.steer);
    state = filterControls(state, drive.keys, speedOf(kart), PHYSICS_DT);
    return state;
  };
  return drive;
}
