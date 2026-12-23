// Синтез звука на WebAudio: одноцилиндровый мотор, визг шин, удар. Запуск только из обработчика клика.

export function createAudio() {
  let ctx = null;
  let nodes = null;
  let enabled = true;

  function build() {
    const master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);

    // Мотор: пила + меандр на октаву ниже, фильтр открывается с газом
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.value = 1.2;
    const engine = ctx.createGain();
    engine.gain.value = 0.2;
    filter.connect(engine).connect(master);
    const oscillators = [['sawtooth', 1, 0.55], ['square', 0.5, 0.4], ['triangle', 2.01, 0.25]].map(([type, ratio, level]) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = type;
      g.gain.value = level;
      o.connect(g).connect(filter);
      o.start();
      return { o, ratio };
    });

    const buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;
    noise.start();
    const band = ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.frequency.value = 1150;
    band.Q.value = 3.5;
    const tyres = ctx.createGain();
    tyres.gain.value = 0;
    noise.connect(band).connect(tyres).connect(master);
    const low = ctx.createBiquadFilter();
    low.type = 'lowpass';
    low.frequency.value = 240;
    const thud = ctx.createGain();
    thud.gain.value = 0;
    noise.connect(low).connect(thud).connect(master);
    // Рёбра поребрика: низкий гул, частота — сколько рёбер в секунду
    const ribs = ctx.createOscillator();
    ribs.type = 'square';
    const ribsLow = ctx.createBiquadFilter();
    ribsLow.type = 'lowpass';
    ribsLow.frequency.value = 180;
    const rumble = ctx.createGain();
    rumble.gain.value = 0;
    ribs.connect(ribsLow).connect(rumble).connect(master);
    ribs.start();
    return { master, filter, engine, oscillators, tyres, band, thud, ribs, rumble };
  }

  const guard = (fn) => { try { return fn(); } catch { return undefined; } };
  const to = (param, value, t = 0.05) => param.setTargetAtTime(value, ctx.currentTime, t);

  return {
    get enabled() { return enabled; },
    unlock() {
      guard(() => {
        if (!ctx) {
          const Ctor = globalThis.AudioContext ?? globalThis.webkitAudioContext;
          if (!Ctor) return;
          ctx = new Ctor();
          nodes = build();
        }
        ctx.resume()?.catch?.(() => {});
      });
    },
    setEnabled(v) { enabled = v; },
    /** active — карт на трассе; speed м/с, throttle 0–1, rpm — обороты двигателя, slip — доля предельного увода. */
    update({ active, speed = 0, throttle = 0, rpm = 1500, slip = 0, surface = 'asphalt' }) {
      if (!nodes) return;
      guard(() => {
        to(nodes.master.gain, active && enabled ? 0.5 : 0);
        for (const { o, ratio } of nodes.oscillators) to(o.frequency, (rpm / 55) * ratio, 0.03);
        to(nodes.filter.frequency, 260 + rpm * 0.11 + throttle * 700);
        to(nodes.engine.gain, 0.16 + throttle * 0.14);
        const squeal = surface === 'grass' ? 0 : Math.max(0, Math.min(1, (slip - 0.9) / 1.1)) * Math.min(1, Math.abs(speed) / 9);
        to(nodes.tyres.gain, squeal * 0.22);
        to(nodes.rumble.gain, surface === 'kerb' ? 0.3 * Math.min(1, Math.abs(speed) / 6) : 0, 0.02);
        to(nodes.ribs.frequency, 18 + Math.abs(speed) * 2.6);
        to(nodes.band.frequency, 950 + Math.abs(speed) * 22);
      });
    },
    hit(force) {
      if (!nodes) return;
      guard(() => {
        const g = nodes.thud.gain;
        g.cancelScheduledValues(ctx.currentTime);
        g.setValueAtTime(Math.min(1.4, force / 6), ctx.currentTime);
        g.setTargetAtTime(0, ctx.currentTime, 0.07);
      });
    },
    beep(high) {
      if (!nodes || !enabled) return;
      guard(() => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        const t = ctx.currentTime;
        o.frequency.value = high ? 880 : 440;
        g.gain.setValueAtTime(0.14, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + (high ? 0.5 : 0.18));
        o.connect(g).connect(ctx.destination);
        o.start(t);
        o.stop(t + 0.55);
      });
    },
  };
}
