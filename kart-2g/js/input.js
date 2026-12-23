// Клавиатура + сенсор → { throttle, brake, steer }. Клавиши по e.code — раскладка не важна.
// Плавность руля и педалей — в core/controls.js.
import { filterControls, restControls } from './core/controls.js';

const KEYS = {
  KeyW: 'throttle', ArrowUp: 'throttle',
  KeyS: 'brake', ArrowDown: 'brake', Space: 'brake',
  KeyA: 'left', ArrowLeft: 'left',
  KeyD: 'right', ArrowRight: 'right',
};
const ACTIONS = { KeyR: 'reset', KeyC: 'camera', KeyP: 'pause', Escape: 'pause', KeyM: 'sound' };

export function createInput({ pad, knob, gas, brake, isDriving, onAction, onTouch }) {
  const held = new Set();
  const touch = { throttle: 0, brake: 0, steer: null };
  let state = restControls();

  addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (ACTIONS[e.code]) {
      if (!e.repeat) onAction(ACTIONS[e.code]);
      return;
    }
    if (!KEYS[e.code] || !isDriving()) return;
    held.add(e.code);
    e.preventDefault();
  });
  addEventListener('keyup', (e) => held.delete(e.code));
  addEventListener('blur', release);
  addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') onTouch(); }, true);

  // Руль: положение пальца относительно центра площадки, с мягким центром
  const steerAt = (e) => {
    const r = pad.getBoundingClientRect();
    const raw = Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width / 2)) / (r.width * 0.38)));
    touch.steer = Math.sign(raw) * Math.pow(Math.abs(raw), 1.35);
    knob.style.transform = `translateX(${raw * r.width * 0.33}px)`;
  };
  const hold = (el, down, move, up) => {
    let id = null;
    el.addEventListener('pointerdown', (e) => {
      if (id !== null) return;
      id = e.pointerId;
      try { el.setPointerCapture(id); } catch { /* указатель уже отпущен */ }
      el.classList.add('held');
      e.preventDefault();
      down(e);
    });
    el.addEventListener('pointermove', (e) => { if (e.pointerId === id) move?.(e); });
    const end = (e) => {
      if (e.pointerId !== id) return;
      id = null;
      el.classList.remove('held');
      up();
    };
    for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(t, end);
    el.addEventListener('contextmenu', (e) => e.preventDefault());
  };
  hold(pad, steerAt, steerAt, () => { touch.steer = null; knob.style.transform = ''; });
  hold(gas, () => { touch.throttle = 1; }, null, () => { touch.throttle = 0; });
  hold(brake, () => { touch.brake = 1; }, null, () => { touch.brake = 0; });

  function release() {
    held.clear();
    touch.throttle = 0;
    touch.brake = 0;
    touch.steer = null;
  }

  const on = (name) => [...held].some((code) => KEYS[code] === name);
  return {
    release,
    /** Вызывается раз в шаг физики; speed — скорость карта, м/с. */
    read(dt, speed) {
      state = filterControls(state, {
        direct: touch.steer !== null,
        steer: touch.steer ?? (on('right') ? 1 : 0) - (on('left') ? 1 : 0),
        throttle: Math.max(touch.throttle, on('throttle') ? 1 : 0),
        brake: Math.max(touch.brake, on('brake') ? 1 : 0),
      }, speed, dt);
      return state;
    },
    center() { state = restControls(); },
  };
}
