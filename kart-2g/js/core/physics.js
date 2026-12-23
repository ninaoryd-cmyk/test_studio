// Чистый модуль: модель карта. Без DOM и three.js, вход не изменяется.
//
// Плоское тело (x, z, курс) на четырёх колёсах. У каждого колеса своя нагрузка и своя
// шина; оба задних сидят на цельной оси с одной скоростью вращения. Двигатель связан
// с осью через центробежное сцепление и одну передачу. Поведение на газу, на сбросе
// и на тормозе получается из этих сил, отдельных «режимов» для него нет.
//
// Курс h: вперёд = (cos h, sin h) в плоскости (x, z), h растёт при повороте направо.
// Оси тела: u — вперёд, v — вправо, yawRate > 0 — вращение направо.

export const PHYSICS_DT = 1 / 120;
/** Версия модели: времена, показанные на разных версиях, несравнимы (см. storage.js). */
export const PHYSICS_MODEL = 2;
const SUBSTEPS = 4; // шины и ось жёсткие: внутри шага интегрируются на 480 Гц

const RPM = 60 / (2 * Math.PI);

export const KART = {
  mass: 234,          // Sodi SR4 с GX390 — 154 кг, пилот 80 кг
  inertia: 60,        // кг·м²
  frontArm: 0.6,      // от центра масс до осей, м (43 % веса спереди)
  rearArm: 0.45,
  track: 1.1,         // колея, м
  height: 0.28,       // высота центра масс, м
  rollFront: 0.48,    // какую часть поперечного переноса берёт передняя ось
  jacking: 150,       // Н/рад: поворот руля поднимает внутреннее заднее колесо (геометрия шкворня)
  transfer: 0.07,     // с, за это время рама передаёт перенос веса
  wheelRadius: 0.14,
  axleInertia: 0.3,   // задняя ось с колёсами, диском и звёздочкой, кг·м²
  rolling: 0.02,      // коэффициент качения
  drag: 0.45,         // Н/(м/с)²
  maxSteer: 0.42,     // рад
  steerLag: 0.08,     // с, рулевые тяги и руки
  caster: 0.95,       // насколько отпущенные колёса встают по направлению движения
  brakeTorque: 205,   // Н·м на задней оси
  pedalUp: 0.07,      // с, постоянные времени педалей
  pedalDown: 0.05,
  reverseTorque: 62,  // Н·м; у настоящего карта заднего хода нет, он нужен игре
  reverseSpeed: 3,    // м/с
  radius: 0.7,        // габарит для контакта с барьером, м
};

export const TYRE = {
  mu: 1.75,           // при опорной нагрузке
  rear: 1.07,         // задние шины шире
  load: 600,          // опорная нагрузка, Н
  loadLoss: 0.1,      // насколько падает сцепление при удвоении нагрузки
  slipFront: 0.13,    // боковой увод на пике, рад
  slipRear: 0.115,
  slipLong: 0.11,     // продольное проскальзывание на пике
  relaxLat: 0.42,     // длины релаксации, м
  relaxLong: 0.14,
};

/** Honda GX390: 26,5 Н·м при 2500 и 8,7 кВт при 3600 об/мин; выше — спад до ограничителя. */
export const ENGINE = {
  torque: [[0, 14], [1400, 22], [2000, 25.6], [2500, 26.5], [3000, 25.6], [3600, 23.1], [4200, 19.7], [5000, 16.4], [5800, 13.8], [6600, 11]],
  inertia: 0.028,
  idle: 1500,
  limiter: 6570,      // об/мин
  limiterBand: 90,
  friction: 2.0,      // потери на сбросе газа: Н·м + Н·м/1000 об/мин
  frictionPerK: 0.6,
  ratio: 4.25,        // двигатель : ось
  efficiency: 0.93,
  clutchIn: 1750,     // об/мин, сцепление начинает схватывать
  clutchGain: 34,     // Н·м
  clutchStiff: 5,     // Н·м/(рад/с) при сомкнутых колодках
};

export const SURFACES = {
  asphalt: { mu: 1, roll: 0, viscous: 0 },
  kerb: { mu: 0.92, roll: 25, viscous: 3 },
  grass: { mu: 0.45, roll: 230, viscous: 46 },
};

const G = 9.81;
const WHEELBASE = KART.frontArm + KART.rearArm;
const WEIGHT = KART.mass * G;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/** speed — начальная скорость вперёд, м/с: ось, двигатель и шины уже крутятся вместе с картом. */
export function createKart({ x = 0, z = 0, heading = 0, speed = 0 } = {}) {
  return {
    x, z, heading,
    vx: speed * Math.cos(heading), vz: speed * Math.sin(heading), yawRate: 0,
    steerAngle: 0,
    throttle: 0, brake: 0,            // педали после запаздывания
    axle: speed / KART.wheelRadius,   // рад/с
    rpm: Math.max(ENGINE.idle, (speed / KART.wheelRadius) * ENGINE.ratio * RPM),
    clutchSlip: speed > 7 ? 0 : 1,    // 0 — сомкнуто, 1 — разомкнуто или буксует
    tyres: { yFL: 0, yFR: 0, yRL: 0, yRR: 0, xRL: 0, xRR: 0 }, // деформация шин (проскальзывание)
    ax: 0, ay: 0,                     // ускорения, которыми сейчас нагружена рама, м/с²
    slip: 0, slipFront: 0, slipRear: 0, wheelspin: 0, // доля увода от пика: общая, передней и задней оси
  };
}

export const forwardSpeed = (s) => s.vx * Math.cos(s.heading) + s.vz * Math.sin(s.heading);
export const speedOf = (s) => Math.hypot(s.vx, s.vz);

/** Предельный угол колёс: на скорости — чуть за пик сцепления передних шин. Без излома. */
export function steerLimit(speed) {
  const v2 = Math.max(speed * speed, 1);
  const grip = (WHEELBASE * 1.32 * G) / v2 + TYRE.slipFront * 1.0;
  return (grip ** -4 + KART.maxSteer ** -4) ** -0.25;
}

/** Направление, в котором движется передняя ось относительно курса, рад. */
export function frontDrift(state) {
  const cos = Math.cos(state.heading);
  const sin = Math.sin(state.heading);
  const u = state.vx * cos + state.vz * sin;
  const v = -state.vx * sin + state.vz * cos;
  if (u < 0.5) return 0;
  return Math.atan2(v + state.yawRate * KART.frontArm, u) * Math.min(1, (u - 0.5) / 2);
}

/** Угол колёс: чем слабее держат руль, тем больше колёса встают по движению сами (кастор). */
export function steerTarget(state, steer) {
  const s = clamp(steer, -1, 1);
  const free = (1 - Math.abs(s)) * KART.caster * frontDrift(state);
  return clamp(s * steerLimit(speedOf(state)) + free, -0.6, 0.6);
}

/** Обратная к steerTarget: какой руль нужен для заданного угла колёс. */
export function steerFor(state, angle) {
  const lim = steerLimit(speedOf(state));
  const free = KART.caster * frontDrift(state);
  const side = angle >= free ? 1 : -1;
  return side * clamp(((angle - free) * side) / Math.max(0.03, lim - free * side), 0, 1);
}

export function engineTorque(rpm) {
  const t = ENGINE.torque;
  for (let i = 1; i < t.length; i++) {
    if (rpm <= t[i][0]) return t[i - 1][1] + ((t[i][1] - t[i - 1][1]) * (rpm - t[i - 1][0])) / (t[i][0] - t[i - 1][0]);
  }
  return t.at(-1)[1];
}

const engineDrag = (rpm) => ENGINE.friction + (ENGINE.frictionPerK * rpm) / 1000;

/** Продольное ускорение на полном газу (или на сбросе) на прямой, м/с² — для профиля скорости. */
export function straightAccel(speed, throttle = 1) {
  const rpm = Math.max(2300, (speed / KART.wheelRadius) * ENGINE.ratio * RPM);
  const cut = clamp((ENGINE.limiter - rpm) / ENGINE.limiterBand, 0, 1);
  const torque = throttle * cut * engineTorque(rpm) - (1 - throttle * cut) * engineDrag(rpm);
  return ((torque * ENGINE.ratio * ENGINE.efficiency) / KART.wheelRadius - KART.rolling * WEIGHT - KART.drag * speed * speed) / (KART.mass + 25);
}

/** Сила шины в долях предела: подъём до 1 при q = 1, дальше плавный спад к 0,87. */
function tyreCurve(q) {
  if (q < 1) return Math.sin(1.67 * Math.atan(1.3717 * q));
  const over = (q - 1) ** 2;
  return 1 - (0.13 * over) / (over + 1.5);
}

/** Вертикальные нагрузки [ПЛ, ПП, ЗЛ, ЗП], Н. */
export function wheelLoads(ax, ay, steerAngle) {
  const pitch = (KART.mass * ax * KART.height) / WHEELBASE;
  const front = Math.max(0, (WEIGHT * KART.rearArm) / WHEELBASE - pitch) / 2;
  const rear = Math.max(0, (WEIGHT * KART.frontArm) / WHEELBASE + pitch) / 2;
  const roll = (KART.mass * ay * KART.height) / KART.track; // вправо едем — нагружаются левые
  const rf = roll * KART.rollFront;
  const rr = roll - rf;
  const jack = KART.jacking * steerAngle;
  const n = [front + rf - jack, front - rf + jack, rear + rr + jack, rear - rr - jack];
  // Колесо оторвалось: рама жёсткая, недостающий момент берёт другая ось
  const lift = [Math.min(0, n[2]), Math.min(0, n[3])];
  const e = -lift[0] + lift[1]; // > 0 — висит левое заднее
  n[0] -= e; n[1] += e; n[2] += e; n[3] -= e;
  return n.map((v) => Math.max(0, v));
}

function substep(k, input, surf, reversing, dt) {
  const cos = Math.cos(k.heading);
  const sin = Math.sin(k.heading);
  const u = k.vx * cos + k.vz * sin;
  const v = -k.vx * sin + k.vz * cos;
  const r = k.yawRate;
  const half = KART.track / 2;
  const R = KART.wheelRadius;

  k.steerAngle += (input.angle - k.steerAngle) * (1 - Math.exp(-dt / KART.steerLag));
  const cd = Math.cos(k.steerAngle);
  const sd = Math.sin(k.steerAngle);
  const load = wheelLoads(k.ax, k.ay, k.steerAngle);

  let fx = 0;
  let fy = 0;
  let mz = 0;
  let axleForce = 0;
  const spin = k.axle * R;
  const tyre = (px, py, n, front, yKey, xKey) => {
    const wx = u - r * py;
    const wy = v + r * px;
    const lx = front ? wx * cd + wy * sd : wx;
    const ly = front ? wy * cd - wx * sd : wy;
    // Деформация догоняет проскальзывание на длине релаксации; +0,3 м/с — утечка на стоянке
    const roll = Math.max(Math.hypot(lx, ly), front ? 0 : Math.abs(spin)) + 0.3;
    const sy = (k.tyres[yKey] + (ly * dt) / TYRE.relaxLat) / (1 + (roll * dt) / TYRE.relaxLat);
    k.tyres[yKey] = sy;
    let sx = 0;
    if (xKey) {
      sx = (k.tyres[xKey] + ((spin - lx) * dt) / TYRE.relaxLong) / (1 + (roll * dt) / TYRE.relaxLong);
      k.tyres[xKey] = sx;
    }
    const qy = sy / (front ? TYRE.slipFront : TYRE.slipRear);
    const qx = sx / TYRE.slipLong;
    const q = Math.hypot(qx, qy);
    if (q < 1e-9 || n <= 0) return;
    const mu = surf.mu * TYRE.mu * (front ? 1 : TYRE.rear) * (1 - TYRE.loadLoss * (n / TYRE.load - 1));
    const f = (mu * n * tyreCurve(q)) / q;
    const Fx = f * qx;
    const Fy = -f * qy;
    const bx = front ? Fx * cd - Fy * sd : Fx;
    const by = front ? Fx * sd + Fy * cd : Fy;
    fx += bx;
    fy += by;
    mz += px * by - py * bx;
    if (!front) axleForce += Fx;
  };
  tyre(KART.frontArm, -half, load[0], true, 'yFL');
  tyre(KART.frontArm, half, load[1], true, 'yFR');
  tyre(-KART.rearArm, -half, load[2], false, 'yRL', 'xRL');
  tyre(-KART.rearArm, half, load[3], false, 'yRR', 'xRR');

  // Двигатель → сцепление → ось
  const geared = Math.max(0, k.axle) * ENGINE.ratio;
  let we = k.rpm / RPM;
  const cut = clamp((ENGINE.limiter - k.rpm) / ENGINE.limiterBand, 0, 1);
  const gas = Math.max(k.throttle, clamp((ENGINE.idle - k.rpm) / 200, 0, 0.6)) * cut;
  const burn = gas * engineTorque(k.rpm) - (1 - gas) * engineDrag(k.rpm);
  const grip = ENGINE.clutchGain * Math.max(0, (k.rpm / ENGINE.clutchIn) ** 2 - 1);
  const clutch = clamp((we - geared) * ENGINE.clutchStiff, -grip, grip);
  we = Math.max(0, we + ((burn - clutch) / ENGINE.inertia) * dt);
  k.rpm = we * RPM;
  k.clutchSlip = grip < 0.5 ? 1 : clamp((Math.abs(we - geared) * RPM - 60) / 600, 0, 1);

  let torque = clutch * ENGINE.ratio * (clutch > 0 ? ENGINE.efficiency : 1);
  if (reversing) torque -= KART.reverseTorque * k.brake * clamp((KART.reverseSpeed + u) / 0.5, 0, 1);
  let axle = k.axle + ((torque - axleForce * R) / KART.axleInertia) * dt;
  const stop = ((reversing ? 0 : k.brake * KART.brakeTorque) / KART.axleInertia) * dt;
  axle = Math.abs(axle) <= stop ? 0 : axle - Math.sign(axle) * stop;
  k.axle = axle;

  // Качение, трава и воздух только тормозят и не разворачивают движение
  const speed = Math.hypot(u, v);
  const resist = KART.rolling * WEIGHT + surf.roll + surf.viscous * speed + KART.drag * speed * speed;
  let un = u + (fx / KART.mass) * dt;
  let vn = v + (fy / KART.mass) * dt;
  const sn = Math.hypot(un, vn);
  const left = sn > 1e-9 ? Math.max(0, sn - (resist / KART.mass) * dt) / sn : 0;
  un *= left;
  vn *= left;
  k.yawRate = r + (mz / KART.inertia) * dt;

  const settle = 1 - Math.exp(-dt / KART.transfer);
  k.ax += (fx / KART.mass - k.ax) * settle;
  k.ay += (fy / KART.mass - k.ay) * settle;

  k.vx = un * cos - vn * sin;
  k.vz = un * sin + vn * cos;
  k.x += k.vx * dt;
  k.z += k.vz * dt;
  k.heading += k.yawRate * dt;
}

export function step(state, input, surface, dt) {
  const surf = SURFACES[surface] ?? SURFACES.asphalt;
  const gas = clamp(input.throttle || 0, 0, 1);
  const pedal = clamp(input.brake || 0, 0, 1);
  const k = { ...state, tyres: { ...state.tyres } };
  const lag = (from, to) => from + (to - from) * (1 - Math.exp(-dt / (to > from ? KART.pedalUp : KART.pedalDown)));
  k.throttle = lag(k.throttle, pedal > 0 ? 0 : gas); // тормоз важнее газа
  k.brake = lag(k.brake, pedal);

  // Тормоз после остановки включает задний ход
  const reversing = pedal > 0 && gas === 0 && forwardSpeed(k) < 0.25;
  const controls = { angle: steerTarget(k, input.steer || 0) };
  for (let i = 0; i < SUBSTEPS; i++) substep(k, controls, surf, reversing, dt / SUBSTEPS);

  const speed = speedOf(k);
  // Стоянка: без педалей карт замирает, а не ползёт на остатках деформации шин
  if (speed < 0.08 && gas === 0 && pedal === 0) {
    k.vx = 0;
    k.vz = 0;
    k.yawRate = 0;
    k.axle = 0;
    k.ax = 0;
    k.ay = 0;
    k.tyres = { yFL: 0, yFR: 0, yRL: 0, yRR: 0, xRL: 0, xRR: 0 };
  }
  const t = k.tyres;
  const some = Math.min(1, speed / 2);
  k.slipFront = (some * (Math.abs(t.yFL) + Math.abs(t.yFR))) / 2 / TYRE.slipFront;
  k.slipRear = (some * (Math.abs(t.yRL) + Math.abs(t.yRR))) / 2 / TYRE.slipRear;
  k.wheelspin = (Math.abs(t.xRL) + Math.abs(t.xRR)) / 2 / TYRE.slipLong;
  k.slip = Math.max(k.slipFront, k.slipRear, some * k.wheelspin * 0.8);
  return k;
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
  const next = { ...state, x, z, vx, vz, heading, yawRate: state.yawRate * Math.exp(-6 * dt) };
  // После удара ось вращается уже с новой скоростью карта
  if (impact > 0.5) next.axle = forwardSpeed(next) / KART.wheelRadius;
  return { state: next, impact };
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
