// Чистый модуль: модель карта. Без DOM и three.js, вход не изменяется.
//
// Плоская «велосипедная» модель с двумя осями. Продольная и боковая скорости —
// отдельные степени свободы; каждая ось ограничена кругом сцепления.
// Курс h: вперёд = (cos h, sin h) в плоскости (x, z), h растёт при повороте направо.

export const PHYSICS_DT = 1 / 120;

export const KART = {
  mass: 250,          // карт с пилотом, кг
  inertia: 95,        // кг·м²
  frontArm: 0.61,     // от центра масс до осей, м
  rearArm: 0.44,
  power: 7500,        // на колёсах, Вт
  maxDrive: 1000,     // потолок тяги на малой скорости, Н
  reverseDrive: 420,
  reverseSpeed: 3,    // м/с
  brakeG: 1.0,        // замедление при полном тормозе, g
  brakeRear: 0.6,     // доля тормозной силы на задней оси
  rolling: 62,        // Н
  drag: 0.5,          // Н/(м/с)²
  slipFront: 0.13,    // угол увода на пике сцепления, рад
  slipRear: 0.1,
  frontGrip: 1.1,
  rearGrip: 1.28,     // запас задней оси: предел наступает со сноса передка, а не с вращения
  driveShare: 0.65,   // какая часть тяги «съедает» боковое сцепление
  yawDamping: 110,    // Н·м/(рад/с)
  maxSteer: 0.5,      // рад
  radius: 0.7,        // габарит для контакта с барьером, м
};

export const SURFACES = {
  asphalt: { mu: 1.29, roll: 0, viscous: 0 },
  kerb: { mu: 1.16, roll: 40, viscous: 4 },
  grass: { mu: 1.29 * 0.45, roll: 230, viscous: 46 },
};

const G = 9.81;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export function createKart({ x = 0, z = 0, heading = 0 } = {}) {
  return { x, z, heading, vx: 0, vz: 0, yawRate: 0, steerAngle: 0, slip: 0 };
}

export const forwardSpeed = (s) => s.vx * Math.cos(s.heading) + s.vz * Math.sin(s.heading);
export const speedOf = (s) => Math.hypot(s.vx, s.vz);

/** Предельный угол колёс: на скорости руль «ограничен» пиком сцепления передней оси. */
export function steerLimit(speed) {
  const wheelbase = KART.frontArm + KART.rearArm;
  const v2 = Math.max(speed * speed, 1);
  return Math.min(KART.maxSteer, (wheelbase * SURFACES.asphalt.mu * G) / v2 + KART.slipFront * 1.02);
}

/** Доля предельной боковой силы от нормированного увода: рост до 1, затем лёгкий спад. */
function gripCurve(q) {
  const a = Math.abs(q);
  const f = a < 1 ? 1.5 * a - 0.5 * a * a * a : 1 - 0.1 * Math.min(1, (a - 1) / 3);
  return Math.sign(q) * f;
}

export function step(state, input, surface, dt) {
  const surf = SURFACES[surface] ?? SURFACES.asphalt;
  const throttle = clamp(input.throttle || 0, 0, 1);
  const brake = clamp(input.brake || 0, 0, 1);
  const cos = Math.cos(state.heading);
  const sin = Math.sin(state.heading);
  const u = state.vx * cos + state.vz * sin;   // вперёд
  const v = -state.vx * sin + state.vz * cos;  // вправо
  const r = state.yawRate;
  const speed = Math.hypot(u, v);

  const delta = clamp(input.steer || 0, -1, 1) * steerLimit(speed);
  const L = KART.frontArm + KART.rearArm;
  const capF = surf.mu * KART.mass * G * (KART.rearArm / L) * KART.frontGrip;
  const capR = surf.mu * KART.mass * G * (KART.frontArm / L) * KART.rearGrip;

  // Продольные силы. Тормоз после остановки включает задний ход.
  const reversing = brake > 0 && throttle === 0 && u < 0.25;
  let drive = 0;
  if (reversing) {
    drive = -KART.reverseDrive * brake * clamp((KART.reverseSpeed + u) / 0.5, 0, 1);
  } else if (throttle > 0 && brake === 0) {
    drive = throttle * Math.min(KART.maxDrive, KART.power / Math.max(Math.abs(u), 1));
  }
  drive = clamp(drive, -capR * 0.95, capR * 0.95);
  const brakeForce = reversing ? 0 : brake * KART.brakeG * KART.mass * G;
  const brakeR = Math.min(brakeForce * KART.brakeRear, capR * 0.95);
  const brakeF = Math.min(brakeForce * (1 - KART.brakeRear), capF * 0.95);

  // Боковые силы: увод считается по скорости колеса в его собственной системе.
  const vf = v + r * KART.frontArm;
  const cd = Math.cos(delta);
  const sd = Math.sin(delta);
  const latF = Math.atan2(vf * cd - u * sd, Math.max(Math.abs(u * cd + vf * sd), 2));
  const latR = Math.atan2(v - r * KART.rearArm, Math.max(Math.abs(u), 2));
  const longR = Math.abs(drive) * KART.driveShare + brakeR;
  const maxF = Math.sqrt(Math.max(0, capF * capF - brakeF * brakeF));
  const maxR = Math.sqrt(Math.max(0, capR * capR - longR * longR));
  const fyF = -gripCurve(latF / KART.slipFront) * maxF;
  const fyR = -gripCurve(latR / KART.slipRear) * maxR;

  // Силы сопротивления не могут развернуть движение — только остановить.
  const resist = brakeF + brakeR + KART.rolling + surf.roll + surf.viscous * Math.abs(u) + KART.drag * u * u;
  const push = (drive - fyF * sd) / KART.mass;
  let un = u + push * dt;
  const loss = (resist / KART.mass) * dt;
  un = Math.abs(un) <= loss ? 0 : un - Math.sign(un) * loss;
  let vn = v + ((fyF * cd + fyR) / KART.mass) * dt;
  let rn = r + ((fyF * cd * KART.frontArm - fyR * KART.rearArm - KART.yawDamping * r) / KART.inertia) * dt;
  // Скраб: на очень малой скорости остаточное скольжение и вращение гаснут.
  if (speed < 1.5) {
    const k = Math.exp(-6 * dt);
    vn *= k;
    rn *= k;
  }

  const vx = un * cos - vn * sin;
  const vz = un * sin + vn * cos;
  return {
    ...state,
    x: state.x + vx * dt,
    z: state.z + vz * dt,
    heading: state.heading + rn * dt,
    vx,
    vz,
    yawRate: rn,
    steerAngle: delta,
    slip: speed > 2 ? Math.max(Math.abs(latF) / KART.slipFront, Math.abs(latR) / KART.slipRear) : 0,
  };
}

/** Касания: { nx, nz — наружу, к стенке; over — на сколько карт заступил }. */
function contacts(state, track, proj) {
  if (!track.bounds) {
    const over = Math.abs(proj.lateral) - (track.barrierAt(proj.lateral, proj.index) - KART.radius);
    if (over <= 0) return [];
    const c = track.samples[proj.index];
    const side = Math.sign(proj.lateral);
    return [{ nx: c.nx * side, nz: c.nz * side, over }];
  }
  const out = [];
  let nearest = null;
  for (const e of track.bounds.edges) {
    const k = clamp((state.x - e.ax) * e.tx + (state.z - e.az) * e.tz, 0, e.length);
    const dx = state.x - e.ax - e.tx * k;
    const dz = state.z - e.az - e.tz * k;
    const d = Math.hypot(dx, dz);
    if (!nearest || d < nearest.d) nearest = { d, e };
    if (d >= KART.radius) continue;
    // Прямой участок — нормаль стенки, выпуклый угол — от точки касания
    const flat = d < 1e-6 || dx * e.nx + dz * e.nz <= 0 || (k > 0 && k < e.length);
    const side = dx * e.nx + dz * e.nz;
    out.push(flat
      ? { nx: -e.nx, nz: -e.nz, over: KART.radius - side }
      : { nx: -dx / d, nz: -dz / d, over: KART.radius - d });
  }
  // Подстраховка: центр оказался снаружи дальше радиуса
  if (!out.length && nearest.d < 50 && track.clearance(state.x, state.z, proj) < 0) {
    out.push({ nx: -nearest.e.nx, nz: -nearest.e.nz, over: nearest.d + KART.radius });
  }
  return out;
}

function nearWalls(state, track) {
  return track.bounds.edges.filter((e) => {
    const k = clamp((state.x - e.ax) * e.tx + (state.z - e.az) * e.tz, 0, e.length);
    return Math.hypot(state.x - e.ax - e.tx * k, state.z - e.az - e.tz * k) < KART.radius + 0.5;
  }).map((e) => ({ nx: -e.nx, nz: -e.nz }));
}

/**
 * Не выпускает карт за ограждение (bounds) или, если его нет, за коридор трассы.
 * proj — проекция положения state на осевую.
 * Возвращает { state, impact }: impact — скорость удара, м/с (0 — нет касания).
 */
export function collide(state, track, proj, dt) {
  const list = contacts(state, track, proj);
  if (!list.length) return { state, impact: 0 };
  let { x, z, vx, vz, heading } = state;
  let impact = 0;
  for (const { nx, nz, over } of list) {
    const tx = -nz;
    const tz = nx;
    const vn = vx * nx + vz * nz;
    let vt = vx * tx + vz * tz;
    const hit = Math.max(0, vn);
    impact = Math.max(impact, hit);
    const drop = hit * 0.5 + 1.2 * dt; // трение о стенку
    vt = Math.abs(vt) <= drop ? 0 : vt - Math.sign(vt) * drop;
    const vnOut = vn > 0 ? -0.18 * vn : vn;
    x -= nx * over;
    z -= nz * over;
    vx = tx * vt + nx * vnOut;
    vz = tz * vt + nz * vnOut;
  }

  // Нос доворачивает вдоль стенки, а в углу — внутрь, чтобы карт не упирался.
  // Углом считаются и стенки в полуметре: иначе касания чередуются и карт мечется на месте.
  const walls = track.bounds ? nearWalls(state, track) : list;
  const corner = walls.length > 1 && walls[0].nx * walls[1].nx + walls[0].nz * walls[1].nz < 0.8;
  const cos = Math.cos(heading);
  const sin = Math.sin(heading);
  const facing = Math.max(...(corner ? walls : list).map((c) => cos * c.nx + sin * c.nz));
  if (facing > 0) {
    let ax; // куда доворачивать
    let az;
    if (corner) {
      ax = -walls.reduce((sum, c) => sum + c.nx, 0);
      az = -walls.reduce((sum, c) => sum + c.nz, 0);
    } else {
      const { nx, nz } = list[0];
      const way = cos * -nz + sin * nx < 0 ? -1 : 1;
      ax = -nz * way;
      az = nx * way;
    }
    heading += (cos * az - sin * ax >= 0 ? 1 : -1) * (0.4 + 1.6 * facing) * dt;
  }
  return { state: { ...state, x, z, vx, vz, heading, yawRate: state.yawRate * Math.exp(-6 * dt) }, impact };
}

/** Полный шаг на трассе: покрытие → динамика → барьер. index — подсказка для проекции. */
export function stepOnTrack(state, input, track, index, dt = PHYSICS_DT) {
  const before = track.project(state.x, state.z, index);
  const surface = track.surfaceAt(before.lateral, before.index, state.x, state.z);
  let next = step(state, input, surface, dt);
  let proj = track.project(next.x, next.z, before.index);
  const res = collide(next, track, proj, dt);
  if (res.state !== next) {
    next = res.state;
    proj = track.project(next.x, next.z, proj.index);
  }
  return { state: next, proj, surface: track.surfaceAt(proj.lateral, proj.index, next.x, next.z), impact: res.impact };
}
