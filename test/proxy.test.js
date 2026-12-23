import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { parseProxyList, configureProxies, fetchText } from '../src/http.js';
import { loadConfig } from '../src/config.js';

after(() => configureProxies([]));

test('прокси: принимаются привычные форматы записи', () => {
  assert.deepEqual(parseProxyList('http://u:p@1.2.3.4:8080'), ['http://u:p@1.2.3.4:8080']);
  assert.deepEqual(parseProxyList('1.2.3.4:8080'), ['http://1.2.3.4:8080']);
  assert.deepEqual(parseProxyList('u:p@proxy.test:3128'), ['http://u:p@proxy.test:3128']);
  assert.deepEqual(parseProxyList('1.2.3.4:8080:user:pa%ss'), ['http://user:pa%25ss@1.2.3.4:8080']);
  assert.deepEqual(parseProxyList('socks5://u:p@1.2.3.4:1080'), ['socks5://u:p@1.2.3.4:1080']);
  assert.deepEqual(parseProxyList(' a.test:1 ,\n b.test:2 ; c.test:3 '), ['http://a.test:1', 'http://b.test:2', 'http://c.test:3']);
  assert.deepEqual(parseProxyList(''), []);
  assert.deepEqual(parseProxyList(undefined), []);
});

test('прокси: нераспознанная запись — понятная ошибка без пароля в тексте', () => {
  assert.throws(() => parseProxyList('ftp://u:secret@x.test:21'), (e) => /PROXY_URL/.test(e.message) && !e.message.includes('secret'));
  assert.throws(() => parseProxyList('просто-слово'), /PROXY_URL/);
});

test('настройки: PROXY_URL превращается в список', () => {
  assert.deepEqual(loadConfig({ PROXY_URL: '1.1.1.1:80, 2.2.2.2:80' }).proxies, ['http://1.1.1.1:80', 'http://2.2.2.2:80']);
  assert.deepEqual(loadConfig({}).proxies, []);
});

test('запросы идут через прокси по очереди и с авторизацией', async () => {
  const target = http.createServer((req, res) => res.writeHead(200, { 'content-type': 'text/plain' }).end('страница'));
  await new Promise((r) => target.listen(0, '127.0.0.1', r));
  const seen = [];
  // Простейший пересылающий прокси: запрос приходит с полным адресом в строке запроса.
  const makeProxy = async (name) => {
    const proxy = http.createServer((req, res) => {
      seen.push({ name, url: req.url, auth: req.headers['proxy-authorization'] || '' });
      http.get(req.url, (up) => {
        res.writeHead(up.statusCode, up.headers);
        up.pipe(res);
      });
    });
    await new Promise((r) => proxy.listen(0, '127.0.0.1', r));
    return proxy;
  };
  const [a, b] = [await makeProxy('a'), await makeProxy('b')];
  const url = `http://127.0.0.1:${target.address().port}/page`;

  configureProxies(parseProxyList(`user:pass@127.0.0.1:${a.address().port}, 127.0.0.1:${b.address().port}`));
  const first = await fetchText(url);
  const second = await fetchText(url);
  assert.equal(first.text, 'страница');
  assert.equal(second.ok, true);
  assert.deepEqual(seen.map((s) => s.name), ['a', 'b'], 'прокси чередуются');
  assert.equal(seen[0].url, url);
  assert.equal(seen[0].auth, 'Basic ' + Buffer.from('user:pass').toString('base64'));

  configureProxies([]);
  await fetchText(url);
  assert.equal(seen.length, 2, 'без прокси запрос идёт напрямую');

  // Недоступный прокси — ошибка в результате, а не исключение.
  configureProxies(['http://127.0.0.1:1']);
  const dead = await fetchText(url, { timeoutMs: 3000 });
  assert.equal(dead.ok, false);
  assert.ok(dead.error);
  configureProxies([]);
  for (const s of [target, a, b]) await new Promise((r) => s.close(r));
});
