// Загрузка, игровой цикл и конечный автомат: menu → countdown → racing ⇄ paused.
import { buildTrack, reverseTrack, validateTrack } from './core/track.js';
import { createKart, forwardSpeed, speedOf, stepOnTrack, KART, PHYSICS_DT } from './core/physics.js';
import { createLap, resetLapPosition, updateLap } from './core/lap.js';
import { createRecorder, lerpAngle, sampleGhost } from './core/ghost.js';
import { createAutopilot } from './core/autopilot.js';
import { createScene } from './render/scene.js';
import { createTrackMesh, EXTRA_Y, GROUND_Y } from './render/trackMesh.js';
import { createKartMesh } from './render/kartMesh.js';
import { CAMERA_MODES, createCameraRig } from './render/camera.js';
import { createInput } from './input.js';
import { createHud, drawTrack, formatTime } from './hud.js';
import { createAudio } from './audio.js';
import { loadBest, loadSettings, saveBest, saveSettings, trackKey } from './storage.js';

const $ = (id) => document.getElementById(id);
const COUNTDOWN = 3;
const DIRECTION_NOTE = {
  ccw: 'Едем против часовой стрелки, как в заездах 2024 года.',
  cw: 'Едем по часовой стрелке, как в заездах 2020 и 2023 годов.',
};

function fail(message) {
  $('loading').hidden = true;
  $('error').hidden = false;
  $('error-text').textContent = message;
}

async function loadTrack() {
  const res = await fetch('./data/track-2g.json');
  if (!res.ok) throw new Error(`track-2g.json: ${res.status}`);
  const json = await res.json();
  const check = validateTrack(json);
  if (!check.ok) throw new Error(check.errors.join('; '));
  return json;
}

function start(json) {
  const settings = loadSettings();
  if (!CAMERA_MODES.includes(settings.camera)) settings.camera = 'chase';
  if (!DIRECTION_NOTE[settings.direction]) settings.direction = json.direction;

  /** Всё, что зависит от направления, вместе с рекордом и призраком этого направления. */
  const worlds = {};
  function worldFor(direction) {
    if (worlds[direction]) return worlds[direction];
    const data = direction === json.direction ? json : reverseTrack(json);
    const track = buildTrack(data);
    const key = trackKey(data);
    const saved = loadBest(key, track.sectors.length);
    worlds[direction] = {
      track,
      key,
      mesh: createTrackMesh(track),
      autopilot: createAutopilot(track),
      lapConfig: { length: track.length, startS: track.startS, sectors: track.sectors, cutMargin: track.cutMargin },
      best: saved?.best ?? null,
      ghost: saved?.ghost ?? null,
    };
    return worlds[direction];
  }
  let world = worldFor(settings.direction);
  let { track } = world;

  const view = createScene($('view'), track);
  view.scene.add(world.mesh);
  const kartMesh = createKartMesh();
  const ghostMesh = createKartMesh({ ghost: true });
  ghostMesh.group.visible = false;
  view.scene.add(kartMesh.group, ghostMesh.group);
  const rig = createCameraRig(view.camera);
  const hud = createHud();
  hud.setTrack(track);
  const audio = createAudio();
  const recorder = createRecorder();
  audio.setEnabled(settings.sound);

  // --- Состояние игры: меняется только здесь ---
  let mode = 'menu';
  let kart;
  let prevKart;
  let proj;
  let surface = 'asphalt';
  let lap = createLap(world.lapConfig, world.best);
  let controls = { throttle: 0, brake: 0, steer: 0 };
  let count = 0;
  let goLeft = 0;
  let wrongFor = 0;
  let auto = false; // ведёт автопилот: меню и автоматическая проверка

  function place(pose) {
    kart = createKart(pose);
    prevKart = kart;
    proj = track.project(kart.x, kart.z, pose.index);
    surface = 'asphalt';
    rig.snap();
  }

  const directionInputs = document.querySelectorAll('input[name="direction"]');
  const input = createInput({
    pad: $('steer-pad'), knob: $('steer-knob'), gas: $('pedal-gas'), brake: $('pedal-brake'),
    isDriving: () => mode === 'racing' || mode === 'countdown',
    onAction: (a) => actions[a]?.(),
    onTouch: () => document.body.classList.add('touch'),
  });

  function setMode(next) {
    mode = next;
    document.body.dataset.mode = next;
    $('menu').hidden = next !== 'menu';
    $('pause').hidden = next !== 'paused';
    const driving = next === 'racing' || next === 'countdown';
    $('hud').hidden = next === 'menu';
    $('touch').hidden = !driving;
    if (!driving) input.release();
    kartMesh.setPilotVisible(next === 'menu' || rig.mode !== 'helmet');
    $('view').style.height = '';
    if (next === 'menu') {
      refreshMenu();
      $('start').focus({ preventScroll: true });
    } else if (next === 'paused') {
      $('resume').focus({ preventScroll: true });
    } else {
      document.activeElement?.blur?.();
    }
  }

  function refreshMenu() {
    $('menu-best').textContent = world.best ? formatTime(world.best.time) : 'пока нет';
    $('direction-note').textContent = DIRECTION_NOTE[settings.direction];
    for (const r of directionInputs) r.checked = r.value === settings.direction;
    drawTrack($('menu-map'), track, { road: '#2b3138', line: '#d5301f', arrow: '#d5301f', side: '#b4bbc0', pad: 15 });
    // В портрете панель снизу: canvas занимает только видимую часть над ней
    const portrait = innerHeight > innerWidth;
    $('view').style.height = portrait ? `${Math.ceil($('menu').firstElementChild.getBoundingClientRect().top) + 2}px` : '';
  }

  /** Переключение в меню: меняется мир под ногами, страница не перезагружается. */
  function setDirection(direction) {
    if (mode !== 'menu' || direction === settings.direction || !DIRECTION_NOTE[direction]) return;
    settings.direction = direction;
    saveSettings(settings);
    view.scene.remove(world.mesh);
    world = worldFor(direction);
    ({ track } = world);
    view.scene.add(world.mesh);
    hud.setTrack(track);
    recorder.reset();
    place(track.startPose());
    lap = createLap(world.lapConfig, world.best);
    refreshMenu();
  }

  function toMenu() {
    place(track.startPose());
    lap = createLap(world.lapConfig, world.best);
    hud.clearToast();
    hud.countdown(null);
    rig.mode = 'chase';
    auto = true;
    setMode('menu');
  }

  function toCountdown() {
    auto = false;
    place(track.startPose());
    lap = createLap(world.lapConfig, world.best);
    recorder.reset();
    input.release();
    input.center();
    hud.clearToast();
    rig.mode = settings.camera;
    count = COUNTDOWN;
    goLeft = 0;
    hud.countdown(String(COUNTDOWN));
    audio.beep(false);
    setMode('countdown');
  }

  let pausedFrom = 'racing';
  const actions = {
    pause() {
      if (mode === 'racing' || mode === 'countdown') {
        pausedFrom = mode;
        setMode('paused');
      } else if (mode === 'paused') {
        setMode(pausedFrom);
      }
    },
    reset() {
      if (mode !== 'racing') return;
      const wasValid = lap.running && lap.valid;
      place(track.at(proj.s));
      lap = resetLapPosition(lap, proj.s);
      input.center();
      if (wasValid) hud.toast('Карт на трассе, этот круг не в зачёт');
    },
    camera() {
      if (mode !== 'racing' && mode !== 'countdown') return;
      settings.camera = CAMERA_MODES[(CAMERA_MODES.indexOf(rig.mode) + 1) % CAMERA_MODES.length];
      rig.mode = settings.camera;
      kartMesh.setPilotVisible(rig.mode !== 'helmet');
      saveSettings(settings);
    },
    sound() {
      settings.sound = !settings.sound;
      audio.setEnabled(settings.sound);
      saveSettings(settings);
      showSound();
    },
    fullscreen() {
      try {
        const p = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
        p?.catch?.(() => {});
      } catch { /* площадка запретила — играем в окне */ }
    },
  };

  function showSound() {
    const label = settings.sound ? 'Выключить звук' : 'Включить звук';
    $('btn-sound').setAttribute('aria-label', label);
    $('btn-sound').title = label;
    document.body.classList.toggle('muted', !settings.sound);
  }

  // --- Шаг симуляции ---
  function onLapEvent(e) {
    if (e.type === 'sector') {
      hud.toast(`Сектор ${e.index + 1}: ${e.sector.toFixed(2)}`, e.delta);
    } else if (e.type === 'invalid') {
      hud.toast('Срезка, этот круг не в зачёт');
    } else if (e.type === 'start' || e.type === 'lap') {
      // Поза ровно на линии — внутри шага
      const k = 1 - e.overshoot / PHYSICS_DT;
      const at = blend(prevKart, kart, k);
      if (e.type === 'lap') {
        const done = recorder.finish(e.time, at);
        if (e.isBest) {
          world.best = lap.best;
          world.ghost = done;
          saveBest(world.key, lap.best, done);
          hud.toast(`Лучший круг: ${formatTime(e.time)}`, e.delta, 4);
        } else if (e.valid) {
          hud.toast(`Круг: ${formatTime(e.time)}`, e.delta, 4);
        } else {
          hud.toast('Круг не засчитан', null, 4);
        }
      }
      recorder.reset();
      recorder.record(0, at);
    }
  }

  function tick() {
    controls = auto ? world.autopilot(kart, proj) : input.read(PHYSICS_DT, speedOf(kart));
    prevKart = kart;
    const r = stepOnTrack(kart, controls, track, proj.index);
    kart = r.state;
    proj = r.proj;
    surface = r.surface;
    if (r.impact > 1 && mode === 'racing') {
      audio.hit(r.impact);
      rig.bump(r.impact / 8);
    }
    if (mode !== 'racing') return;
    const u = updateLap(lap, { s: proj.s, lateral: proj.lateral, halfWidth: track.samples[proj.index].w / 2 }, PHYSICS_DT);
    lap = u.state;
    u.events.forEach(onLapEvent);
    if (lap.running) recorder.record(lap.time, kart);
    const along = Math.cos(kart.heading - track.samples[proj.index].heading);
    wrongFor = along < -0.4 && Math.abs(proj.lateral) < 8 && forwardSpeed(kart) > 2 ? wrongFor + PHYSICS_DT : 0;
  }

  const blend = (a, b, k) => ({ x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k, heading: lerpAngle(a.heading, b.heading, k) });
  /** Высота полотна под картом: вне ленты перемычки и земля чуть ниже. */
  function heightAt(p, index) {
    const q = track.project(p.x, p.z, index);
    const c = track.samples[q.index];
    const off = Math.abs(q.lateral) - c.w / 2 > track.kerbs[q.lateral > 0 ? 1 : 0][q.index];
    if (!track.bounds || !off) return c.y;
    return c.y + (track.surfaceAt(q.lateral, q.index, p.x, p.z) === 'asphalt' ? EXTRA_Y : GROUND_Y);
  }

  let clock = performance.now();
  let acc = 0;
  let jolt = 0;
  let frozen = false;
  let held = false; // проверка держит кадр, пока снимает экран
  function frame(now) {
    if (frozen) return;
    requestAnimationFrame(frame);
    const real = Math.max(0, (now - clock) / 1000);
    clock = now;
    const dt = held ? 0 : Math.min(real, 0.1);

    if (mode === 'countdown') {
      const before = Math.ceil(count);
      count -= dt;
      if (count <= 0) {
        hud.countdown('Поехали!');
        goLeft = 0.8;
        audio.beep(true);
        acc = 0;
        setMode('racing');
      } else if (Math.ceil(count) !== before) {
        hud.countdown(String(Math.ceil(count)));
        audio.beep(false);
      }
    }
    if (goLeft > 0 && mode === 'racing' && (goLeft -= dt) <= 0) hud.countdown(null);

    if (mode === 'racing' || mode === 'menu') {
      acc += dt;
      while (acc >= PHYSICS_DT) {
        tick();
        acc -= PHYSICS_DT;
      }
    }

    // --- Отрисовка ---
    const speed = forwardSpeed(kart);
    const moving = mode === 'racing' || mode === 'menu';
    const rough = surface === 'kerb' ? 0.02 : surface === 'grass' ? 0.03 : 0;
    jolt += dt * Math.abs(speed);
    const pose = {
      ...blend(prevKart, kart, moving ? acc / PHYSICS_DT : 1),
      y: heightAt(kart, proj.index),
      speed,
      steer: kart.steerAngle,
      wheelSpeed: kart.axle * KART.wheelRadius,
      vx: kart.vx,
      vz: kart.vz,
      ax: kart.ax,
      ay: kart.ay,
      rumble: rough ? Math.min(1, Math.abs(speed) / 9) * (surface === 'kerb' ? 1 : 0.6) : 0,
      bump: rough * Math.abs(Math.sin(jolt * 3.1)) * Math.min(1, Math.abs(speed) / 4),
    };
    kartMesh.update(pose, moving ? dt : 0);
    const showGhost = world.ghost && lap.running && mode !== 'menu';
    const ghostPose = showGhost ? sampleGhost(world.ghost, lap.time) : null;
    ghostMesh.group.visible = false;
    if (ghostPose) ghostMesh.update({ ...ghostPose, y: heightAt(ghostPose), speed }, dt);

    if (mode === 'menu') {
      rig.showcase(pose, dt, innerWidth > innerHeight ? 0.19 : 0, view.size);
    } else {
      rig.drive(pose, moving ? dt : 0);
      if (ghostPose) ghostMesh.fadeNear(view.camera);
      hud.update({ lap, speed, kart: pose, ghost: ghostPose, wrongWay: wrongFor > 0.7 }, mode === 'paused' ? 0 : dt);
    }
    audio.update({ active: mode === 'racing' || mode === 'countdown', speed, throttle: kart.throttle, rpm: kart.rpm, slip: kart.slip, surface });
    view.render(real);
  }

  // --- Кнопки ---
  const click = (id, fn) => $(id).addEventListener('click', fn);
  click('start', () => { audio.unlock(); toCountdown(); });
  click('resume', () => { audio.unlock(); actions.pause(); });
  click('restart', () => { audio.unlock(); toCountdown(); });
  click('to-menu', toMenu);
  for (const r of directionInputs) r.addEventListener('change', () => setDirection(r.value));
  click('btn-pause', actions.pause);
  click('btn-reset', actions.reset);
  click('btn-camera', actions.camera);
  click('btn-sound', () => { audio.unlock(); actions.sound(); });
  for (const b of document.querySelectorAll('.fullscreen')) {
    b.hidden = !document.fullscreenEnabled;
    b.addEventListener('click', actions.fullscreen);
  }
  // После клика мышью кнопка не должна перехватывать пробел у тормоза
  for (const b of document.querySelectorAll('#actions button')) b.addEventListener('pointerup', () => b.blur());
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && (mode === 'racing' || mode === 'countdown')) actions.pause();
  });
  addEventListener('resize', () => { if (mode === 'menu') refreshMenu(); });
  if (globalThis.matchMedia?.('(pointer: coarse)').matches) document.body.classList.add('touch');

  $('provisional').hidden = !track.provisional;
  $('track-name').textContent = track.name;
  $('traced').hidden = track.provisional;
  for (const id of ['track-length', 'traced-length']) $(id).textContent = `${Math.round(track.length)} м`;
  showSound();
  $('loading').hidden = true;
  toMenu();
  requestAnimationFrame(frame);

  // Для автоматической проверки (tests/smoke.mjs)
  globalThis.kart2g = {
    snapshot: () => ({
      mode, x: kart.x, z: kart.z, heading: kart.heading, speed: speedOf(kart), lateral: proj.lateral, s: proj.s,
      rpm: kart.rpm, slip: kart.slip, slipRear: kart.slipRear, steerAngle: kart.steerAngle, vx: kart.vx, vz: kart.vz, yawRate: kart.yawRate, ay: kart.ay, surface, cameraTurn: rig.turning, controls,
      clearance: track.clearance(kart.x, kart.z, proj), lap: { ...lap, config: undefined }, hasGhost: !!world.ghost, direction: settings.direction, render: view.info(),
    }),
    autopilot(on) { auto = on; },
    hold(on) { held = on; },
    /** Ставит карт в точку (метры, x — восток, y — север; курс в градусах от востока против часовой). */
    teleport(x, y, course = 0) { place({ x, z: -y, heading: (-course * Math.PI) / 180 }); },
    /** Останавливает игру и рисует участок сверху: север вверху, scale пикселей на метр. */
    topView(area = { x0: -110, x1: 110, y0: -108, y1: 102, scale: 6 }) {
      frozen = true;
      document.body.dataset.mode = 'top';
      for (const id of ['menu', 'pause', 'hud', 'touch']) $(id).hidden = true;
      $('view').style.cssText = `inset:0 auto auto 0;width:${(area.x1 - area.x0) * area.scale}px;height:${(area.y1 - area.y0) * area.scale}px`;
      kartMesh.group.visible = false;
      ghostMesh.group.visible = false;
      view.renderTop(area);
    },
    /** Прокручивает симуляцию без отрисовки. */
    fastForward(seconds) { for (let i = 0; i < seconds / PHYSICS_DT && mode === 'racing'; i++) tick(); },
  };
}

loadTrack().then((json) => {
  try {
    start(json);
  } catch (e) {
    console.error(e);
    fail('Не получилось запустить 3D-графику. Включите аппаратное ускорение в настройках браузера или откройте страницу в другом браузере.');
  }
}, (e) => {
  console.error(e);
  fail('Не загрузились данные трассы. Обновите страницу.');
});
