// Камеры: «за картом», «из шлема» и облёт для меню.
import * as THREE from 'three';

export const CAMERA_MODES = ['chase', 'helmet'];

export function createCameraRig(camera) {
  let mode = 'chase';
  let heading = null; // куда смотрит камера «за картом»
  let turning = 0;    // и как быстро поворачивается, рад/с
  let glance = 0;     // взгляд из шлема в поворот
  let orbit = 0.9;
  let shake = 0;
  let clock = 0;
  const target = new THREE.Vector3();
  const calm = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 0 : 1;
  const angle = (a) => Math.atan2(Math.sin(a), Math.cos(a));

  /** Горизонтальный обзор не уже minH — иначе в портрете не видно поворот. */
  const setFov = (v, minH) => {
    const need = (2 * Math.atan(Math.tan((minH * Math.PI) / 360) / camera.aspect) * 180) / Math.PI;
    const fov = Math.min(88, Math.max(v, need));
    if (Math.abs(fov - camera.fov) > 0.01) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
  };
  const clearOffset = () => { if (camera.view?.enabled) camera.clearViewOffset(); };

  return {
    get mode() { return mode; },
    set mode(m) { mode = m; heading = null; },
    get turning() { return turning; },
    snap() { heading = null; },
    bump(force) { shake = Math.min(1, shake + force); },

    drive(pose, dt) {
      clearOffset();
      clock += dt;
      shake *= Math.exp(-7 * dt);
      const rumble = (pose.rumble ?? 0) * (Math.sin(clock * 83) + 0.6 * Math.sin(clock * 131)) * 0.012;
      const jitter = (Math.sin(clock * 71) * shake * 0.06 + rumble) * calm;
      if (heading === null) {
        heading = pose.heading;
        turning = 0;
        glance = 0;
      }
      // На ходу камера держит направление движения, и занос виден; на малой скорости — курс.
      // Пружина с критическим затуханием: ни рывков, ни раскачки.
      const pace = Math.hypot(pose.vx ?? 0, pose.vz ?? 0);
      const w = Math.max(0, Math.min(1, (pace - 3.5) / 4));
      const slide = w ? angle(Math.atan2(pose.vz, pose.vx) - pose.heading) : 0;
      const want = pose.heading + slide * w * 0.85;
      const parts = Math.max(1, Math.ceil(dt * 100)); // при редких кадрах пружина остаётся устойчивой
      for (let i = 0; i < parts; i++) {
        turning += ((angle(want - heading) * 64 - turning * 16) * dt) / parts;
        heading += (turning * dt) / parts;
      }
      glance += (pose.steer * 0.35 - glance) * (1 - Math.exp(-7 * dt));
      const fast = Math.min(1, Math.abs(pose.speed) / 23);

      if (mode === 'helmet') {
        const c = Math.cos(pose.heading);
        const s = Math.sin(pose.heading);
        camera.position.set(pose.x - c * 0.2, pose.y + 0.98 + (pose.bump ?? 0) + jitter * 0.5, pose.z - s * 0.2);
        const look = pose.heading + glance;
        target.set(pose.x + Math.cos(look) * 10, pose.y - 0.9, pose.z + Math.sin(look) * 10);
        setFov(66 + fast * 6, 50);
      } else {
        const back = 3.7 + fast * 0.7;
        const c = Math.cos(heading);
        const s = Math.sin(heading);
        camera.position.set(pose.x - c * back, pose.y + 1.85 + jitter, pose.z - s * back);
        target.set(pose.x + c * 5, pose.y + 0.55 + jitter, pose.z + s * 5);
        setFov(56 + fast * 10, 46);
      }
      camera.lookAt(target);
    },

    /** Облёт показательного круга. shift — сдвиг кадра вправо (доля ширины), чтобы панель не закрывала карт. */
    showcase(pose, dt, shift, size) {
      orbit += dt * 0.07;
      const a = pose.heading + Math.PI + Math.sin(orbit) * 1.1;
      camera.position.set(pose.x + Math.cos(a) * 6.6, pose.y + 2.5, pose.z + Math.sin(a) * 6.6);
      target.set(pose.x, pose.y + 0.75, pose.z);
      setFov(50, 40);
      camera.lookAt(target);
      const { width: w, height: h } = size;
      if (shift) camera.setViewOffset(w, h, -shift * w, 0, w, h);
      else clearOffset();
    },
  };
}
