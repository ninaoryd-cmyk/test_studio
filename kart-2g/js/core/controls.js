// Чистый модуль: фильтр ввода. Клавиши (−1/0/+1 и 0/1) и палец → плавные руль и педали.

const RATE = {
  steerSlow: 4.2,   // полных ходов руля в секунду на малой скорости
  steerFast: 2.0,   // и на максимальной
  curve: 1.5,       // короткое нажатие даёт малый угол, полное — весь
  back: 1.8,        // возврат и перекладка быстрее поворота во столько раз
  gasUp: 1 / 0.16, gasDown: 1 / 0.1,
  brakeUp: 1 / 0.18, brakeDown: 1 / 0.1,
  touch: 0.06,      // с, сглаживание пальца
  trail: 0.25,     // на сколько слабее тормоз при полностью повёрнутом руле
};
const TOP = 22;     // м/с

export const restControls = () => ({ throttle: 0, brake: 0, steer: 0, hand: 0 }); // hand — положение рук до кривой

const toward = (from, to, step) => from + Math.max(-step, Math.min(step, to - from));

/**
 * state — прошлый результат, want — { steer, throttle, brake, direct }, speed — м/с.
 * direct: руль — положение пальца, а не клавиша.
 * Кнопка тормоза бывает только «нажата» или «нет», поэтому в повороте педаль
 * нажимается слабее: иначе задняя ось блокировалась бы при каждом касании.
 */
export function filterControls(state, want, speed, dt) {
  let { steer, hand } = state;
  if (want.direct) {
    steer += (want.steer - steer) * (1 - Math.exp(-dt / RATE.touch));
    hand = Math.sign(steer) * Math.abs(steer) ** (1 / RATE.curve);
  } else {
    const k = Math.min(1, Math.abs(speed) / TOP);
    const rate = RATE.steerSlow + (RATE.steerFast - RATE.steerSlow) * k;
    const back = want.steer * hand < 0 || Math.abs(want.steer) < Math.abs(hand);
    hand = toward(hand, want.steer, rate * (back ? RATE.back : 1) * dt);
    steer = Math.sign(hand) * Math.abs(hand) ** RATE.curve;
  }
  const brake = want.brake * (1 - RATE.trail * Math.min(1, Math.abs(steer)) * Math.min(1, Math.abs(speed) / 4));
  return {
    steer,
    hand,
    throttle: toward(state.throttle, want.throttle, (want.throttle > state.throttle ? RATE.gasUp : RATE.gasDown) * dt),
    brake: toward(state.brake, brake, (brake > state.brake ? RATE.brakeUp : RATE.brakeDown) * dt),
  };
}
