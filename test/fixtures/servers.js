// Локальные серверы для тестов: учебный сайт и заглушка внешних сервисов
// (веб-архив, RDAP, Gemini, Serper).
import http from 'node:http';
import { buildSite } from './site.js';

const listen = (handler) => new Promise((resolve) => {
  const server = http.createServer(handler);
  server.listen(0, '127.0.0.1', () => resolve({ server, origin: `http://127.0.0.1:${server.address().port}`, close: () => new Promise((r) => server.close(r)) }));
});

export async function startSite(mutate = (site) => site) {
  let site;
  const s = await listen((req, res) => {
    const page = site.get(new URL(req.url, 'http://x').pathname);
    if (!page) return res.writeHead(404, { 'content-type': 'text/html' }).end('<html><body>Не найдено</body></html>');
    res.writeHead(200, { 'content-type': page.type, server: 'nginx' }).end(page.body);
  });
  site = mutate(buildSite(s.origin));
  s.site = site;
  return s;
}

const AI = {
  insights: { niche: 'Кофейное оборудование', audience: 'Домашние бариста', siteType: 'Блог с магазином', usp: ['Тесты на своей кухне'], uniqueExperience: { score: 8, summary: 'Есть собственные замеры', evidence: ['«Мы протестировали это на своей кухне»'] }, contentQuality: { score: 7, strengths: ['Структура'], weaknesses: ['Мало фото'] }, patterns: ['Блок «Наш опыт» в каждой статье'], queries: ['как выбрать кофемолку', 'помол для эспрессо'] },
  topics: { changed: true, timeline: [{ period: '2012', topic: 'Автозапчасти' }, { period: '2025', topic: 'Кофе' }], comment: 'Тематика сменилась после перерегистрации.' },
  improvements: { summary: 'Конкурент силён опытом, слаб в видео.', items: [{ title: 'Снять видеообзоры', why: 'У конкурента нет видео', how: 'Короткие ролики к статьям', impact: 'высокий', effort: 'средний' }] },
};

export async function startExternal({ created = '2024-06-01T00:00:00Z', fail = {} } = {}) {
  const calls = { gemini: [], serper: [], cdx: 0, rdap: 0 };
  const ext = await listen((req, res) => {
    const url = new URL(req.url, 'http://x');
    const json = (body, status = 200) => res.writeHead(status, { 'content-type': 'application/json' }).end(JSON.stringify(body));
    let raw = '';
    req.on('data', (c) => (raw += c));
    req.on('end', () => {
      if (url.pathname === '/cdx/search/cdx') {
        calls.cdx++;
        if (fail.wayback) return json({}, 503);
        return json([['timestamp', 'digest', 'statuscode'], ['20120115120000', 'A', '200'], ['20160515120000', 'B', '200'], ['20240815120000', 'C', '200'], ['20251215120000', 'D', '200']]);
      }
      if (url.pathname.startsWith('/web/')) {
        const year = url.pathname.slice(5, 9);
        const title = Number(year) < 2020 ? 'Автозапчасти оптом в Самаре' : 'Кофе Тест — блог и магазин кофемолок';
        return res.writeHead(200, { 'content-type': 'text/html' }).end(`<html lang="ru"><head><title>${title}</title></head><body><h1>${title}</h1></body></html>`);
      }
      if (url.pathname.startsWith('/domain/')) {
        calls.rdap++;
        if (fail.rdap) return json({}, 404);
        return json({ events: [{ eventAction: 'registration', eventDate: created }, { eventAction: 'expiration', eventDate: '2027-06-01T00:00:00Z' }], entities: [{ roles: ['registrar'], vcardArray: ['vcard', [['fn', {}, 'text', 'Test Registrar']]] }] });
      }
      if (url.pathname.includes(':generateContent')) {
        const body = JSON.parse(raw);
        const prompt = body.contents[0].parts[0].text;
        calls.gemini.push({ prompt, grounded: Boolean(body.tools), key: req.headers['x-goog-api-key'] });
        if (fail.gemini) return json({ error: { message: 'API key not valid' } }, 400);
        const reply = (text, grounding) => json({ candidates: [{ content: { parts: [{ text }] }, ...(grounding ? { groundingMetadata: grounding } : {}) }] });
        const grounding = { webSearchQueries: ['запрос'], groundingChunks: [{ web: { uri: 'https://redirect/1', title: 'otzovik.com' } }] };
        if (prompt.includes('[задача: что говорит Google]')) return reply('О сайте пишут как о блоге про кофе.', grounding);
        if (prompt.includes('[задача: конкуренты]')) return reply('```json\n[{"domain":"rival.test","name":"Rival","why":"Та же ниша","strengths":"Видео"}]\n```', grounding);
        if (prompt.includes('[задача: выдача]')) return reply('```json\n[{"query":"как выбрать кофемолку","results":[{"domain":"rival.test","title":"Гид"}],"targetVisible":false}]\n```', grounding);
        if (prompt.includes('[задача: портрет сайта]')) return reply(JSON.stringify(AI.insights));
        if (prompt.includes('[задача: история тематики]')) return reply(JSON.stringify(AI.topics));
        if (prompt.includes('[задача: что сделать лучше]')) return reply(JSON.stringify(AI.improvements));
        return json({ error: { message: 'неизвестная задача' } }, 400);
      }
      if (url.pathname === '/search') {
        const body = JSON.parse(raw);
        calls.serper.push({ ...body, key: req.headers['x-api-key'] });
        return json({ organic: [{ position: 1, title: 'Гид по кофемолкам', link: 'https://rival.test/guide' }, { position: 2, title: 'Как выбрать', link: `http://127.0.0.1/blog/x` }] });
      }
      return json({ error: 'not found' }, 404);
    });
  });
  ext.calls = calls;
  ext.AI = AI;
  return ext;
}

export function testConfig(ext, over = {}) {
  return {
    port: 0, host: '127.0.0.1', dataDir: 'data',
    geminiKey: 'TEST_KEY', geminiModel: 'gemini-test', geminiBase: ext.origin,
    serperKey: '', serperBase: ext.origin,
    waybackBase: ext.origin, rdapBase: ext.origin, whoisSocket: false,
    userAgent: 'test', maxPages: 40, concurrency: 4, timeoutMs: 5000,
    ...over,
  };
}
