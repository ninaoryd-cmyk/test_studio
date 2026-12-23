// HUD: времена, скорость, сообщения, мини-карта. Только читает состояние игры.

export function formatTime(t) {
  if (t === null || t === undefined) return '–:––.––';
  const cs = Math.floor(t * 100 + 1e-6);
  const p = (v) => String(v).padStart(2, '0');
  return `${Math.floor(cs / 6000)}:${p(Math.floor(cs / 100) % 60)}.${p(cs % 100)}`;
}

export const formatDelta = (d) => `${d < 0 ? '−' : '+'}${Math.abs(d).toFixed(2)}`;

/** Рисует ленту трассы в canvas; возвращает функцию перевода координат сцены в пиксели. */
export function drawTrack(canvas, track, { road, edge, line, arrow, side, pad = 8 }) {
  const ratio = Math.min(globalThis.devicePixelRatio || 1, 2);
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  canvas.width = Math.round(w * ratio);
  canvas.height = Math.round(h * ratio);
  const xs = track.samples.map((c) => c.x);
  const zs = track.samples.map((c) => c.z);
  const [x0, x1, z0, z1] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
  const k = Math.min((w - 2 * pad) / (x1 - x0), (h - 2 * pad) / (z1 - z0));
  const map = (x, z) => [w / 2 + (x - (x0 + x1) / 2) * k, h / 2 + (z - (z0 + z1) / 2) * k];
  const ctx = canvas.getContext('2d');
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  ctx.clearRect(0, 0, w, h);
  ctx.lineJoin = 'round';
  if (side) {
    ctx.strokeStyle = side;
    for (const e of track.extras.filter((q) => q.drivable)) {
      ctx.beginPath();
      e.samples.forEach((c, i) => ctx[i ? 'lineTo' : 'moveTo'](...map(c.x, c.z)));
      ctx.lineWidth = Math.max(2, e.width * k * 0.6);
      ctx.stroke();
    }
  }
  ctx.beginPath();
  track.samples.forEach((c, i) => ctx[i ? 'lineTo' : 'moveTo'](...map(c.x, c.z)));
  ctx.closePath();
  const width = Math.max(4, 8 * k);
  if (edge) {
    ctx.strokeStyle = edge;
    ctx.lineWidth = width + 3;
    ctx.stroke();
  }
  ctx.strokeStyle = road;
  ctx.lineWidth = width;
  ctx.stroke();
  // Линия старта
  const p = track.at(track.startS);
  const [sx, sy] = map(p.x, p.z);
  const nx = -Math.sin(p.heading);
  const nz = Math.cos(p.heading);
  const half = width / 2 + 3;
  ctx.strokeStyle = line;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(sx - nx * half, sy - nz * half);
  ctx.lineTo(sx + nx * half, sy + nz * half);
  ctx.stroke();
  if (arrow) drawArrow(ctx, sx, sy, p.heading, half, (sx - w / 2) * nx + (sy - h / 2) * nz > 0 ? 1 : -1, arrow);
  return map;
}

/** Стрелка направления движения рядом с линией старта, с внешней стороны трассы. */
function drawArrow(ctx, x, y, heading, offset, side, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(heading);
  ctx.translate(0, side * (offset + 4));
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(-9, 0);
  ctx.lineTo(4, 0);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(11, 0);
  ctx.lineTo(2, -5);
  ctx.lineTo(2, 5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function createHud() {
  const $ = (id) => document.getElementById(id);
  const el = {
    time: $('lap-time'), state: $('lap-state'), plate: $('timing'), last: $('last-time'), best: $('best-time'),
    speed: $('speed-value'), toast: $('toast'), count: $('countdown'), base: $('minimap'), dots: $('minimap-dots'),
  };
  const cache = new Map();
  const text = (node, value) => {
    if (cache.get(node) === value) return;
    cache.set(node, value);
    node.textContent = value;
  };
  let track = null;
  let map = null;
  let mapSize = '';
  let toastLeft = 0;

  function minimap(kart, ghost) {
    const size = `${el.base.clientWidth}x${el.base.clientHeight}`;
    if (!el.base.clientWidth) return;
    if (size !== mapSize) {
      mapSize = size;
      map = drawTrack(el.base, track, { road: '#ffffff', edge: 'rgba(20,24,28,.75)', line: '#e23a26', side: 'rgba(255,255,255,.45)', pad: 9 });
      el.dots.width = el.base.width;
      el.dots.height = el.base.height;
    }
    const ctx = el.dots.getContext('2d');
    const ratio = el.dots.width / el.base.clientWidth;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, el.dots.width, el.dots.height);
    const dot = (p, r, fill) => {
      const [x, y] = map(p.x, p.z);
      const keep = (v, size) => Math.max(r + 1, Math.min(size - r - 1, v)); // карт у забора не уходит за край карты
      ctx.beginPath();
      ctx.arc(keep(x, el.base.clientWidth), keep(y, el.base.clientHeight), r, 0, Math.PI * 2);
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#14181c';
      ctx.stroke();
    };
    if (ghost) dot(ghost, 4, '#7cc8f2');
    dot(kart, 5.5, '#ffd21f');
  }

  return {
    /** Мини-карта перерисуется при следующем update. */
    setTrack(next) { track = next; mapSize = ''; },
    update({ lap, speed, kart, ghost, wrongWay }, dt) {
      text(el.time, formatTime(lap.running ? lap.time : 0));
      const status = !lap.running ? 'Отсчёт начнётся на линии старта'
        : wrongWay ? 'Разворачивайтесь, трасса в другую сторону'
          : lap.valid ? `Круг ${lap.laps + 1}`
            : lap.reason === 'reset' ? 'Круг не в зачёт: был сброс' : 'Круг не в зачёт: срезка';
      text(el.state, status);
      el.plate.classList.toggle('invalid', lap.running && !lap.valid);
      text(el.last, formatTime(lap.last?.time ?? null));
      el.last.classList.toggle('struck', !!lap.last && !lap.last.valid);
      text(el.best, formatTime(lap.best?.time ?? null));
      text(el.speed, String(Math.round(Math.abs(speed) * 3.6)));
      minimap(kart, ghost);
      if (toastLeft > 0 && (toastLeft -= dt) <= 0) el.toast.classList.remove('on');
    },
    toast(message, delta = null, seconds = 2.6) {
      el.toast.textContent = message;
      if (delta !== null) {
        const b = document.createElement('b');
        b.textContent = formatDelta(delta);
        b.className = delta < 0 ? 'faster' : 'slower';
        el.toast.append(' ', b);
      }
      el.toast.classList.add('on');
      toastLeft = seconds;
    },
    clearToast() { toastLeft = 0; el.toast.classList.remove('on'); },
    countdown(label) {
      text(el.count, label ?? '');
      el.count.hidden = !label;
      el.count.classList.toggle('go', (label ?? '').length > 1); // «Поехали!» не закрывает дорогу
    },
  };
}
