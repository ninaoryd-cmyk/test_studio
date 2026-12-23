// Проверка в headless Chromium: node tests/smoke.mjs [папка для скриншотов]
// Playwright берётся из глобальной установки, в зависимости проекта он не входит.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createReadStream, existsSync, mkdirSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const shots = path.resolve(process.argv[2] ?? process.env.SHOTS ?? path.join(tmpdir(), 'kart-2g-shots'));
mkdirSync(shots, { recursive: true });

function loadPlaywright() {
  const local = createRequire(import.meta.url);
  try { return local('playwright'); } catch { /* пробуем глобальную */ }
  const globalRoot = execFileSync('npm', ['root', '-g'], { encoding: 'utf8' }).trim();
  return createRequire(path.join(globalRoot, 'x.js'))('playwright');
}

// Политика, близкая к sandbox-фрейму артефакта: только свои файлы.
const CSP = "default-src 'none'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self'; font-src data:; media-src data: blob:";
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };
const server = createServer((req, res) => {
  const file = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!file.startsWith(root + path.sep) || !existsSync(file) || !statSync(file).isFile()) {
    res.writeHead(404).end();
    return;
  }
  res.writeHead(200, { 'content-type': `${TYPES[path.extname(file)] ?? 'text/plain'}; charset=utf-8`, 'content-security-policy': CSP });
  createReadStream(file).pipe(res);
});
await new Promise((ok) => { server.listen(0, '127.0.0.1', ok); });
const url = `http://127.0.0.1:${server.address().port}/`;

const browser = await loadPlaywright().chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const problems = [];
let checks = 0;
const check = (cond, message) => { assert.ok(cond, message); checks++; console.log(`  ok  ${message}`); };

async function open(name, options, init) {
  console.log(`\n${name}`);
  const context = await browser.newContext(options);
  const page = await context.newPage();
  // Предупреждения GPU о чтении буфера вызваны самим скриншотом в программном рендере
  page.on('console', (m) => {
    if (['error', 'warning'].includes(m.type()) && !/GPU stall due to ReadPixels|software WebGL/i.test(m.text())) problems.push(`${name}: ${m.type()}: ${m.text()}`);
  });
  page.on('pageerror', (e) => problems.push(`${name}: ${e.message}`));
  page.on('requestfailed', (r) => problems.push(`${name}: запрос ${r.url()}`));
  page.on('request', (r) => { if (!r.url().startsWith(url) && !/^(data|blob):/.test(r.url())) problems.push(`${name}: чужой запрос ${r.url()}`); });
  if (init) await page.addInitScript(init);
  await page.goto(url);
  await page.waitForFunction(() => document.body.dataset.mode === 'menu', null, { timeout: 30000 });
  return page;
}
const snap = (page) => page.evaluate(() => globalThis.kart2g.snapshot());
const mode = (page, m) => page.waitForFunction((want) => document.body.dataset.mode === want, m, { timeout: 30000 });
const speedometer = (page) => page.locator('#speed-value').innerText().then(Number);
const shot = (page, name) => page.screenshot({ path: path.join(shots, `${name}.png`) });

/** Видимые элементы не выходят за экран и не накладываются друг на друга. */
async function layout(page, name, selectors) {
  const issues = await page.evaluate((list) => {
    const rects = list.map((s) => [s, document.querySelector(s)?.getBoundingClientRect()]).filter(([, r]) => r?.width);
    const out = [];
    for (const [s, r] of rects) {
      if (r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1) out.push(`${s} за экраном`);
    }
    rects.forEach(([s, a], i) => rects.slice(i + 1).forEach(([t, b]) => {
      if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1) out.push(`${s} × ${t}`);
    }));
    return out;
  }, selectors);
  check(issues.length === 0, `${name}: элементы не перекрываются и на экране ${issues.join(', ')}`);
}
const HUD = ['#timing', '#map-box', '#speed', '#actions', '#toast', '#steer-pad', '#pedals'];

/** Доля разных цветов в кадре: пустой или чёрный canvas не пройдёт. */
async function painted(page, clip) {
  const png = (await page.screenshot({ clip })).toString('base64');
  return page.evaluate(async (data) => {
    const img = new Image();
    img.src = `data:image/png;base64,${data}`;
    await img.decode();
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const ctx = c.getContext('2d');
    ctx.drawImage(img, 0, 0, 64, 64);
    const d = ctx.getImageData(0, 0, 64, 64).data;
    const seen = new Set();
    for (let i = 0; i < d.length; i += 4) seen.add(`${d[i] >> 4},${d[i + 1] >> 4},${d[i + 2] >> 4}`);
    return seen.size;
  }, png);
}

try {
  // --- Настольный экран, клавиатура ---
  let page = await open('Настольный 1280×720', { viewport: { width: 1280, height: 720 } });
  check(!(await page.locator('#provisional').isVisible()), 'плашки о временной конфигурации нет');
  const note = await page.locator('#traced').innerText();
  check(/спутниковому снимку/.test(note) && /820\sм/.test(note) && /850\sм/.test(note) && /неофициальная/.test(note), 'в меню сказано, откуда взята трасса');
  check(/^820\sм$/.test(await page.locator('#track-length').innerText()), 'длина круга в меню — из данных');
  check(/против часовой стрелки/.test(note) && await page.locator('input[value="ccw"]').isChecked(), 'по умолчанию — против часовой');
  check(await page.evaluate(() => { const p = document.querySelector('#menu .panel'); return p.scrollHeight <= p.clientHeight; }), 'меню помещается целиком, без прокрутки');
  await page.waitForTimeout(1500);
  check(await painted(page) > 25, 'canvas не пустой');
  await shot(page, 'desktop-menu');
  await page.click('#start');
  await mode(page, 'countdown');
  await page.waitForTimeout(300);
  await shot(page, 'desktop-countdown');
  const parked = await snap(page);
  await mode(page, 'racing');
  check((await speedometer(page)) <= 2, 'до старта карт стоит');
  await page.keyboard.down('KeyW');
  await page.waitForFunction(() => Number(document.getElementById('speed-value').textContent) >= 20, null, { timeout: 30000 });
  const moved = await snap(page);
  check(Math.hypot(moved.x - parked.x, moved.z - parked.z) > 3, `после старта карт едет, на HUD ${await speedometer(page)} км/ч`);
  await page.keyboard.down('KeyD');
  await page.waitForTimeout(500);
  await page.keyboard.up('KeyD');
  check((await snap(page)).heading > moved.heading + 0.02, 'D поворачивает направо');
  await page.keyboard.up('KeyW');

  await page.keyboard.press('KeyP');
  await mode(page, 'paused');
  const p1 = await snap(page);
  await page.waitForTimeout(300);
  const p2 = await snap(page);
  check(p1.x === p2.x && p1.z === p2.z, 'на паузе карт стоит');
  await shot(page, 'desktop-pause');
  await page.keyboard.press('Escape');
  await mode(page, 'racing');

  await page.keyboard.press('KeyR');
  const r = await snap(page);
  check(r.speed < 1 && Math.abs(r.lateral) < 0.3, 'R возвращает карт на осевую с нулевой скоростью');
  check(!r.lap.running || r.lap.valid === false, 'после сброса круг не в зачёт');

  // Два круга автопилотом в самой странице: рекорд, призрак, localStorage
  await page.keyboard.press('KeyP');
  await page.click('#restart');
  await mode(page, 'racing');
  await page.evaluate(() => { globalThis.kart2g.autopilot(true); globalThis.kart2g.fastForward(72); });
  await page.waitForTimeout(900);
  const l = await snap(page);
  check(l.lap.laps >= 1 && l.lap.best && l.hasGhost, `автопилот проехал круг в браузере: ${l.lap.best?.time.toFixed(2)} с, есть призрак`);
  await layout(page, 'HUD', HUD);
  await shot(page, 'desktop-racing');
  console.log(`  кадр: ${l.render.calls} вызовов, ${l.render.triangles} треугольников`);
  await page.evaluate(() => globalThis.kart2g.fastForward(13));
  await page.waitForTimeout(500);
  await shot(page, 'desktop-racing-2');
  await page.keyboard.press('KeyC');
  await page.waitForTimeout(500);
  await shot(page, 'desktop-helmet');

  // Полный газ без руля: карт остаётся в коридоре, сброс возвращает на трассу
  await page.evaluate(() => globalThis.kart2g.autopilot(false));
  await page.keyboard.down('KeyW');
  await page.waitForTimeout(200);
  let outside = 0;
  for (let i = 0; i < 40; i++) {
    const q = await page.evaluate(() => { globalThis.kart2g.fastForward(1); return globalThis.kart2g.snapshot(); });
    if (q.clearance < 0.6) outside++;
  }
  check(outside === 0, 'на полном газу без руля карт не выходит за ограждение');
  await page.keyboard.up('KeyW');
  await page.click('#btn-reset');
  check(Math.abs((await snap(page)).lateral) < 0.3, 'кнопка сброса возвращает на осевую');

  // Характерные места: примыкания, забор, стенка пит-лейна, поребрики
  await page.keyboard.press('KeyC');
  for (const [name, x, y, course] of [['junction', 28, 2, 97], ['junction-south', 10, -69.5, 180], ['fence', 70, 78, 50], ['pit-wall', -66, 40, 268], ['infield', -10, -30, 60]]) {
    await page.evaluate((a) => globalThis.kart2g.teleport(...a), [x, y, course]);
    await page.waitForTimeout(500);
    await shot(page, `place-${name}`);
  }

  await page.reload();
  await mode(page, 'menu');
  check(/\d:\d\d\.\d\d/.test(await page.locator('#menu-best').innerText()), 'лучший круг сохранился после перезагрузки');

  // --- Направление: рекорд против часовой уже есть, переключаемся с клавиатуры ---
  const ccwBest = await page.locator('#menu-best').innerText();
  const ccwKeys = await page.evaluate(() => Object.keys(localStorage).filter((k) => k.includes('best:')));
  await page.locator('input[value="ccw"]').focus();
  await page.keyboard.press('ArrowRight');
  check(await page.locator('input[value="cw"]').isChecked() && (await snap(page)).direction === 'cw', 'стрелка на клавиатуре переключает на «По часовой»');
  check(/по часовой стрелке, как в заездах 2020 и 2023/.test(await page.locator('#traced').innerText()), 'пояснение говорит о выбранном направлении');
  check(await page.locator('#menu-best').innerText() === 'пока нет', 'рекорд другого направления не показан');
  await page.waitForTimeout(500);
  await shot(page, 'desktop-menu-cw');
  await page.reload();
  await mode(page, 'menu');
  check(await page.locator('input[value="cw"]').isChecked() && (await snap(page)).direction === 'cw', 'выбор пережил перезагрузку');
  await page.click('#start');
  await mode(page, 'countdown');
  await page.waitForTimeout(300);
  await shot(page, 'desktop-cw-countdown');
  const south = await snap(page);
  check(-south.z < 6 && Math.sin(south.heading) < -0.95, 'по часовой карт стоит южнее линии носом на север');
  await mode(page, 'racing');
  await page.keyboard.down('KeyW');
  await page.waitForFunction((z) => globalThis.kart2g.snapshot().z < z - 20, south.z, { timeout: 30000 });
  await page.keyboard.up('KeyW');
  const north = await snap(page);
  check(north.lap.running && Math.abs(north.x - south.x) < 6, `карт едет на север: y ${(-south.z).toFixed(0)} → ${(-north.z).toFixed(0)} м, отсчёт пошёл`);
  await page.keyboard.press('KeyP');
  await page.click('#restart');
  await mode(page, 'racing');
  await page.evaluate(() => { globalThis.kart2g.autopilot(true); globalThis.kart2g.fastForward(76); });
  await page.waitForTimeout(700);
  const cw = await snap(page);
  check(cw.lap.laps === 1 && cw.lap.last.valid && cw.hasGhost, `круг по часовой засчитан: ${cw.lap.best?.time.toFixed(2)} с, есть призрак`);
  await shot(page, 'desktop-cw-racing');
  const kept = await page.evaluate(() => Object.keys(localStorage).filter((k) => k.includes('best:')));
  check(kept.length === 2 && ccwKeys.length === 1 && kept.includes(ccwKeys[0]), 'рекорды направлений лежат под разными ключами');
  await page.keyboard.press('KeyP');
  await page.click('#to-menu');
  const cwBest = await page.locator('#menu-best').innerText();
  await page.locator('label:has(input[value="ccw"])').click();
  check(await page.locator('#menu-best').innerText() === ccwBest && cwBest !== ccwBest && (await snap(page)).hasGhost, `после возврата виден прежний рекорд против часовой ${ccwBest} (по часовой ${cwBest})`);
  await page.click('#start');
  await mode(page, 'countdown');
  check(Math.sin((await snap(page)).heading) > 0.95, 'после возврата старт снова на юг');
  await page.context().close();

  // --- Заезд с настоящими нажатиями клавиш: несколько поворотов, шлем, занос ---
  page = await open('Заезд с клавиатуры', { viewport: { width: 1280, height: 720 } }, () => {
    // Рекорд прежней модели физики не должен показываться
    localStorage.setItem('kart-2g:v1:best:2g-circuit:1fxu4c5', JSON.stringify({ time: 40, splits: [13, 26], sectors: [13, 13, 14], ghost: 'g1;40000;0,0,0;1,1,1' }));
  });
  check(await page.locator('#menu-best').innerText() === 'пока нет', 'времена прежней физики не показаны как рекорд');
  await page.click('#start');
  await mode(page, 'racing');
  // Водитель живёт в странице и шлёт настоящие события клавиш; для снимка он останавливает симуляцию
  await page.evaluate(async () => {
    const [{ planLap }, { chooseKeys }, { buildTrack }] = await Promise.all(['/js/core/autopilot.js', '/tests/keys.js', '/js/core/track.js'].map((f) => import(f)));
    const track = buildTrack(await (await fetch('/data/track-2g.json')).json());
    const plan = planLap(track);
    const game = globalThis.kart2g;
    const down = new Set();
    const press = (want) => {
      const send = (type, code) => dispatchEvent(new KeyboardEvent(type, { code }));
      for (const k of [...down]) if (!want.includes(k)) { down.delete(k); send('keyup', k); }
      for (const k of want) if (!down.has(k)) { down.add(k); send('keydown', k); }
    };
    const log = { stop: null, frames: 0, off: 0, wheels: 0, side: 0, rate: 0, change: 0, s: 0 };
    globalThis.driveLog = log;
    let turn = null;
    const stops = [(q) => q.s > 145 && q.s < 200 && Math.abs(q.ay) > 9, (q) => q.s > 262 && q.s < 330 && Math.abs(q.ay) > 9, (q) => q.s > 420 && q.s < 700];
    (function drive() {
      const q = game.snapshot();
      log.s = q.s;
      const c = chooseKeys(plan, q, track.project(q.x, q.z), q.controls.steer, 0.93);
      press([...(c.steer ? [c.steer > 0 ? 'KeyD' : 'KeyA'] : []), ...(c.throttle ? ['KeyW'] : []), ...(c.brake ? ['KeyS'] : [])]);
      log.frames++;
      log.off = Math.max(log.off, Math.abs(q.lateral));
      log.wheels = Math.max(log.wheels, (Math.abs(q.steerAngle) * 180) / Math.PI);
      log.side = Math.max(log.side, Math.abs(q.ay) / 9.81);
      log.rate = Math.max(log.rate, Math.abs(q.cameraTurn));
      if (turn !== null) log.change = Math.max(log.change, Math.abs(q.cameraTurn - turn));
      turn = q.cameraTurn;
      if (stops[0](q)) {
        stops.shift();
        game.hold(true);
        log.stop = stops.length;
        if (!stops.length) { press([]); return; }
        globalThis.driveOn = () => { turn = null; log.stop = null; game.hold(false); drive(); };
        return;
      }
      requestAnimationFrame(drive);
    }());
  });
  const stopAt = (n) => page.waitForFunction((k) => globalThis.driveLog.stop === k, n, { timeout: 120000 });
  await stopAt(2);
  await page.waitForTimeout(60);
  await shot(page, 'drive-corner-chase');
  await page.evaluate(() => globalThis.driveOn());
  await stopAt(1);
  await page.keyboard.press('KeyC');
  await page.waitForTimeout(150);
  await shot(page, 'drive-corner-helmet');
  await page.keyboard.press('KeyC');
  await page.waitForTimeout(100);
  await page.evaluate(() => globalThis.driveOn());
  await stopAt(0);
  const d = await page.evaluate(() => globalThis.driveLog);
  const end = await snap(page);
  check(end.lap.running && end.lap.valid, `клавишами пройдены первые повороты без срезки, до ${d.s.toFixed(0)} м за ${end.lap.time.toFixed(1)} с; уход от осевой до ${d.off.toFixed(1)} м, до ${d.side.toFixed(2)} g`);
  check(d.wheels > 9, `колёса поворачиваются до ${d.wheels.toFixed(0)}°`);
  check(d.frames > 100 && d.rate < 2.5 && d.change < 1, `камера без рывков: до ${d.rate.toFixed(2)} рад/с, между кадрами меняется не больше чем на ${d.change.toFixed(2)} рад/с (${d.frames} кадров)`);
  await page.evaluate(() => globalThis.kart2g.hold(false));

  // Занос: разгон по прямой, руль и тормоз вместе
  await page.evaluate(() => {
    const game = globalThis.kart2g;
    const key = (type, code) => dispatchEvent(new KeyboardEvent(type, { code }));
    game.teleport(-71.8, 45, 276); // правый край прямой: влево остаётся вся ширина
    key('keydown', 'KeyW');
    let course = null;
    (function wait() {
      const q = game.snapshot();
      if (course === null && q.speed > 12) {
        course = q.heading;
        key('keyup', 'KeyW');
        key('keydown', 'KeyA');
      } else if (course !== null && Math.abs(q.heading - course) > 0.2) {
        key('keydown', 'KeyS');
      }
      globalThis.slid = q.slipRear > 0.8 && q.surface !== 'grass';
      if (globalThis.slid) game.hold(true); // занос короче, чем обмен со страницей
      else requestAnimationFrame(wait);
    }());
  });
  await page.waitForFunction(() => globalThis.slid, null, { timeout: 60000 });
  const slide = await snap(page);
  await page.waitForTimeout(60);
  await shot(page, 'drive-slide');
  await page.evaluate(() => globalThis.kart2g.hold(false));
  await page.evaluate(() => ['KeyS', 'KeyA'].forEach((code) => dispatchEvent(new KeyboardEvent('keyup', { code }))));
  check(slide.slipRear > 0.8, `тормоз в повороте уводит заднюю ось: ${slide.slipRear.toFixed(1)} от пика увода`);
  await page.keyboard.down('KeyS');
  await page.waitForFunction(() => { const q = globalThis.kart2g.snapshot(); return q.vx * Math.cos(q.heading) + q.vz * Math.sin(q.heading) < -1; }, null, { timeout: 30000 });
  await page.keyboard.up('KeyS');
  check(true, 'S после остановки включает задний ход');
  await page.context().close();

  // --- Вид сверху для сверки со снимком: 6 пикселей на метр, север вверху ---
  page = await open('Вид сверху', { viewport: { width: 1320, height: 1260 }, deviceScaleFactor: 1 });
  await page.evaluate(() => globalThis.kart2g.topView());
  await page.waitForTimeout(300);
  const size = await page.evaluate(() => { const c = document.getElementById('view'); return [c.width, c.height, c.clientWidth, c.clientHeight].join(); });
  check(size === '1320,1260,1320,1260', 'top.png: 1320×1260, x −110…110, y −108…102 м');
  await shot(page, 'top');
  await page.context().close();

  // --- Телефон ---
  for (const [name, width, height] of [['portrait', 390, 844], ['landscape', 844, 390]]) {
    page = await open(`Телефон ${width}×${height}`, { viewport: { width, height }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
    await page.waitForTimeout(1200);
    const box = await page.locator('#start').boundingBox();
    check(box.y >= 0 && box.y + box.height <= height, 'кнопка «Старт» видна без прокрутки');
    check(await page.locator('#traced').isVisible(), 'пояснение о трассе видно');
    const seg = await page.locator('.direction').boundingBox();
    check(seg.y >= 0 && seg.y + seg.height <= box.y && seg.height >= 44, 'выбор направления виден над «Стартом» и удобен для пальца');
    await page.tap('label:has(input[value="cw"])');
    check((await snap(page)).direction === 'cw', 'касание переключает направление');
    await page.waitForTimeout(400);
    await shot(page, `phone-${name}-menu-cw`);
    await page.tap('label:has(input[value="ccw"])');
    await page.waitForTimeout(400);
    check(await painted(page, { x: 0, y: 0, ...(name === 'portrait' ? { width, height: 200 } : { width, height }) }) > 25, 'за меню видна трасса');
    await shot(page, `phone-${name}-menu`);
    await page.tap('#start');
    await mode(page, 'racing');
    await layout(page, 'HUD с сенсорным управлением', HUD);

    // Самое длинное сообщение тоже не должно накрывать кнопки
    await page.evaluate(() => { document.getElementById('toast').textContent = 'Карт на трассе, этот круг не в зачёт'; });
    await layout(page, 'HUD с длинным сообщением', HUD);

    // Настоящие касания двумя пальцами: газ + руль
    const cdp = await page.context().newCDPSession(page);
    const center = async (sel, dx = 0) => {
      const b = await page.locator(sel).boundingBox();
      return { x: b.x + b.width * (0.5 + dx), y: b.y + b.height / 2 };
    };
    const gas = { ...(await center('#pedal-gas')), id: 1 };
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [gas] });
    await page.waitForFunction(() => Number(document.getElementById('speed-value').textContent) >= 15, null, { timeout: 30000 });
    const a = await snap(page);
    const wheel = { ...(await center('#steer-pad', 0.3)), id: 2 };
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [gas, wheel] });
    await page.waitForTimeout(600);
    const b = await snap(page);
    check(b.heading > a.heading + 0.03, `газ и руль работают одновременно, ${(b.speed * 3.6).toFixed(0)} км/ч`);
    await shot(page, `phone-${name}-touch`);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await page.tap('#btn-pause');
    await page.tap('#restart');
    await mode(page, 'racing');
    await page.evaluate(() => { globalThis.kart2g.autopilot(true); globalThis.kart2g.fastForward(35); });
    await page.waitForTimeout(600);
    await shot(page, `phone-${name}-racing`);
    await page.tap('#btn-pause');
    await mode(page, 'paused');
    await shot(page, `phone-${name}-pause`);
    await page.context().close();
  }

  // --- Маленькие экраны: «Старт» видна без прокрутки в обоих направлениях ---
  for (const [width, height, touch] of [[360, 640, true], [320, 568, true], [640, 360, true], [667, 375, true], [1024, 600, false], [1366, 650, false]]) {
    page = await open(`Меню ${width}×${height}`, { viewport: { width, height }, hasTouch: touch, isMobile: touch });
    for (const dir of ['cw', 'ccw']) {
      await page.locator(`label:has(input[value="${dir}"])`).click();
      const b = await page.locator('#start').boundingBox();
      const d = await page.locator('.direction').boundingBox();
      check(b.y + b.height <= height && d.y >= 0 && d.y + d.height <= b.y, `${dir}: «Старт» и направление на экране`);
    }
    await shot(page, `menu-${width}x${height}`);
    await page.context().close();
  }

  // --- Урезанная площадка: нет хранилища, звука и полного экрана ---
  page = await open('Без localStorage и WebAudio', { viewport: { width: 800, height: 600 } }, () => {
    Object.defineProperty(globalThis, 'localStorage', { get() { throw new DOMException('denied', 'SecurityError'); } });
    globalThis.AudioContext = class { constructor() { throw new Error('denied'); } };
    Element.prototype.requestFullscreen = () => Promise.reject(new TypeError('denied'));
  });
  await page.locator('label:has(input[value="cw"])').click();
  check((await snap(page)).direction === 'cw', 'направление переключается и без хранилища');
  if (await page.locator('#menu .fullscreen').isVisible()) await page.click('#menu .fullscreen');
  await page.click('#start');
  await mode(page, 'racing');
  await page.keyboard.down('ArrowUp');
  await page.waitForFunction(() => Number(document.getElementById('speed-value').textContent) >= 10, null, { timeout: 30000 });
  check(true, 'игра работает без хранилища, звука и полного экрана');

  assert.deepEqual(problems, []);
  console.log(`\nsmoke: ${checks} проверок пройдено, ошибок в консоли нет. Скриншоты: ${shots}`);
} catch (e) {
  console.error(`\nsmoke: ОШИБКА\n${e.message}`);
  if (problems.length) console.error(problems.join('\n'));
  process.exitCode = 1;
} finally {
  await browser.close();
  server.close();
}
