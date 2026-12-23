// Чистый модуль: отсчёт кругов. updateLap не изменяет входное состояние.

export function createLap(config, best = null) {
  return {
    // config: { length, startS, sectors: доли круга, cutMargin }
    config,
    running: false,     // отсчёт идёт с первого пересечения линии
    prev: null,         // прошлая позиция вдоль круга от линии, м
    time: 0,
    valid: true,
    reason: null,       // 'cut' | 'reset'
    nextSector: 0,      // какую границу нужно пройти следующей
    splits: [],         // время на каждой пройденной границе
    debt: 0,            // сколько раз линию пересекли задом
    laps: 0,
    last: null,         // { time, valid, sectors, splits }
    best,               // { time, sectors, splits }
  };
}

const mod = (a, n) => ((a % n) + n) % n;

const toSectors = (splits, time) => [...splits, time].map((t, i, a) => t - (i ? a[i - 1] : 0));

export function invalidateLap(state, reason) {
  return state.running && state.valid ? { ...state, valid: false, reason } : state;
}

/** После телепорта (сброс) позиция принимается без пересечений; круг недействителен. */
export function resetLapPosition(state, s) {
  const { length, startS } = state.config;
  return { ...invalidateLap(state, 'reset'), prev: mod(s - startS, length) };
}

/**
 * sample: { s, lateral, halfWidth }. Возвращает { state, events }.
 * События: start | sector | lap | invalid. Время пересечений уточняется внутри шага;
 * overshoot — сколько секунд прошло от пересечения до конца шага.
 */
export function updateLap(state, sample, dt) {
  const { length, startS, sectors, cutMargin = 1.5 } = state.config;
  const pos = mod(sample.s - startS, length);
  const events = [];
  let st = { ...state, prev: pos };
  if (state.prev === null) return { state: st, events };

  let move = pos - state.prev;
  if (move > length / 2) move -= length;
  if (move < -length / 2) move += length;
  if (st.running) st.time += dt;

  const cut = () => {
    if (st.running && st.valid) {
      st.valid = false;
      st.reason = 'cut';
      events.push({ type: 'invalid', reason: 'cut' });
    }
  };
  if (Math.abs(sample.lateral) > sample.halfWidth + cutMargin) cut();
  if (Math.abs(move) > 15) {
    // Проекция перескочила на другой участок: карт поехал напрямик через газон.
    // Пропущенные секторы и линия при этом не считаются пройденными.
    cut();
    return { state: st, events };
  }

  if (move > 0) {
    const from = state.prev;
    const to = from + move; // может быть больше length — тогда пересечена линия
    const overshootAt = (p) => dt * (1 - (p - from) / move);

    const passSectors = () => {
      while (st.running && !st.debt && st.nextSector < sectors.length) {
        const mark = sectors[st.nextSector] * length;
        if (!(from < mark && to >= mark)) break;
        const time = st.time - overshootAt(mark);
        const index = st.nextSector;
        const bestSplit = st.best?.splits?.[index];
        st.splits = [...st.splits, time];
        st.nextSector++;
        events.push({
          type: 'sector', index, time,
          sector: time - (st.splits[index - 1] ?? 0),
          delta: bestSplit === undefined ? null : time - bestSplit,
        });
      }
    };
    passSectors();

    if (to >= length) {
      const overshoot = overshootAt(length);
      if (st.running && st.debt > 0) {
        st.debt--; // возврат после езды задом
      } else if (!st.running || !st.valid || st.nextSector === sectors.length) {
        // Недействительный круг с пропущенными секторами не засчитывается, просто начинается новый
        if (st.running && st.nextSector === sectors.length) {
          const time = st.time - overshoot;
          const lap = { time, valid: st.valid, reason: st.reason, splits: st.splits, sectors: toSectors(st.splits, time) };
          const isBest = lap.valid && (!st.best || time < st.best.time);
          const delta = st.best ? time - st.best.time : null;
          st.last = lap;
          st.laps++;
          if (isBest) st.best = { time, splits: lap.splits, sectors: lap.sectors };
          events.push({ type: 'lap', ...lap, isBest, delta, overshoot });
        } else {
          events.push({ type: 'start', overshoot });
        }
        st = { ...st, running: true, time: overshoot, valid: true, reason: null, nextSector: 0, splits: [], debt: 0 };
      }
    }
  } else if (move < 0 && state.prev + move < 0 && st.running) {
    st.debt++;
  }
  return { state: st, events };
}
