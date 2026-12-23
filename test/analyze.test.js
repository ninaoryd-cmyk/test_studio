import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { analyze } from '../src/analyze.js';
import { createStore } from '../src/store.js';
import { startSite, startExternal, testConfig } from './fixtures/servers.js';

let site, ext, report;
before(async () => {
  site = await startSite();
  ext = await startExternal();
  report = await analyze({ url: site.origin }, { config: testConfig(ext) });
});
after(async () => {
  await site.close();
  await ext.close();
});

test('отчёт: обход по карте сайта с учётом robots.txt', () => {
  assert.equal(report.site.robots.found, true);
  assert.equal(report.site.sitemap.found, true);
  assert.equal(report.site.sitemap.files, 3);
  assert.equal(report.urls.length, 15);
  assert.equal(report.pages.length, 14, 'страница из /admin/ закрыта в robots.txt');
  assert.ok(!report.pages.some((p) => p.url.includes('/admin/')));
  assert.equal(report.site.feeds[0].count, 5);
  assert.equal(report.domain, new URL(site.origin).host);
});

test('отчёт: контент, разметка, функционал, траст, паттерны', () => {
  assert.equal(report.content.typeMix.find((t) => t.type === 'article').count, 8);
  assert.equal(report.content.siteUrls, 15);
  assert.equal(report.schema.types.find((t) => t.type === 'Article').pages, 8);
  assert.ok(report.features.features.find((f) => f.id === 'comments').present);
  assert.ok(report.features.tech.some((t) => t.label === 'Nginx'), 'технология из заголовков ответа');
  assert.equal(report.trust.signals.find((s) => s.id === 'https').ok, false, 'учебный сайт работает по http');
  assert.equal(report.patterns.titleTemplates[0].pattern.startsWith('… | Кофе Тест'), true);
});

test('отчёт: динамика постинга собрана из страниц, RSS и адресов', () => {
  assert.equal(report.posting.datedCount, 8);
  assert.equal(report.posting.modifiedCount, 8);
  assert.equal(report.posting.lastPublished, '2026-03-12T08:00:00.000Z');
});

test('отчёт: история домена — дроп со сменой тематики', () => {
  const h = report.history;
  assert.equal(h.whois.registrar, 'Test Registrar');
  assert.equal(h.captures.first.slice(0, 7), '2012-01');
  assert.equal(h.captures.timestamps, undefined, 'сырые метки архива в отчёт не пишем');
  assert.equal(h.samples.length, 4);
  assert.equal(h.verdict, 'drop');
  assert.equal(h.topicShift.changed, true);
  assert.deepEqual(h.ai, ext.AI.topics);
});

test('отчёт: разделы Gemini и источники поиска', () => {
  assert.equal(report.ai.enabled, true);
  assert.equal(report.ai.insights.niche, 'Кофейное оборудование');
  assert.equal(report.ai.googleSays.text, 'О сайте пишут как о блоге про кофе.');
  assert.deepEqual(report.ai.googleSays.sources, [{ title: 'otzovik.com', url: 'https://redirect/1' }]);
  assert.equal(report.ai.competitors.list[0].domain, 'rival.test');
  assert.equal(report.ai.improvements.items[0].title, 'Снять видеообзоры');
  assert.deepEqual(report.ai.errors, {});
  assert.ok(ext.calls.gemini.every((c) => c.key === 'TEST_KEY'));
});

test('отчёт: выдача через Gemini помечена как приблизительная', () => {
  assert.equal(report.serp.provider, 'gemini');
  assert.equal(report.serp.approximate, true);
  assert.deepEqual(report.serp.queries.map((q) => q.query), ['как выбрать кофемолку']);
});

test('отчёт: список возможностей есть и без ИИ', () => {
  assert.ok(report.opportunities.length > 0);
  assert.ok(report.opportunities.some((o) => o.area === 'Функционал'));
});

test('выдача: с ключом Serper — реальные позиции по заданным запросам', async () => {
  const before = ext.calls.serper.length;
  const r = await analyze({ url: site.origin, queries: ['кофемолка купить'], geo: 'ru' }, { config: testConfig(ext, { serperKey: 'SERP_KEY' }) });
  assert.equal(r.serp.provider, 'serper');
  assert.equal(r.serp.approximate, false);
  assert.equal(r.serp.queries[0].query, 'кофемолка купить');
  assert.equal(r.serp.queries[0].position, 2, 'позиция анализируемого сайта');
  assert.equal(r.serp.queries[0].results[0].domain, 'rival.test');
  const call = ext.calls.serper[before];
  assert.deepEqual([call.q, call.gl, call.key], ['кофемолка купить', 'ru', 'SERP_KEY']);
});

test('без ключа Gemini: эвристики работают, разделы ИИ выключены', async () => {
  const callsBefore = ext.calls.gemini.length;
  const r = await analyze({ url: site.origin }, { config: testConfig(ext, { geminiKey: '' }) });
  assert.equal(r.ai.enabled, false);
  assert.equal(r.serp.provider, null);
  assert.equal(ext.calls.gemini.length, callsBefore);
  assert.equal(r.history.verdict, 'drop');
  assert.equal(r.pages.length, 14);
});

test('сбой Gemini не роняет отчёт, ошибка попадает в раздел', async () => {
  const bad = await startExternal({ fail: { gemini: true } });
  const r = await analyze({ url: site.origin }, { config: testConfig(bad) });
  await bad.close();
  assert.match(r.ai.errors.insights, /API key not valid/);
  assert.equal(r.ai.insights, null);
  assert.equal(r.pages.length, 14);
});

test('сбой веб-архива и RDAP: вердикт «недостаточно данных», отчёт собран', async () => {
  const bad = await startExternal({ fail: { wayback: true, rdap: true } });
  const r = await analyze({ url: site.origin }, { config: testConfig(bad, { geminiKey: '' }) });
  await bad.close();
  assert.equal(r.history.verdict, 'unknown');
  assert.equal(r.history.captures, null);
  assert.ok(r.history.notes.length >= 2);
});

test('недоступный сайт даёт понятную ошибку', async () => {
  await assert.rejects(() => analyze({ url: 'http://127.0.0.1:1' }, { config: testConfig(ext, { timeoutMs: 2000 }) }), /недоступна/);
});

test('наш сайт: сравнение по метрикам', async () => {
  const ours = await startSite((s) => {
    for (const [path] of s) if (path.includes('/blog/2025/')) s.delete(path);
    return s;
  });
  const r = await analyze({ url: site.origin, ourUrl: ours.origin }, { config: testConfig(ext, { geminiKey: '' }) });
  await ours.close();
  assert.equal(r.ours.domain, new URL(ours.origin).host);
  const size = r.comparison.find((c) => c.id === 'size');
  assert.deepEqual([size.theirs, size.ours], [15, 15]);
  assert.ok(r.comparison.find((c) => c.id === 'quality'));
  assert.equal(r.ours.pages, 11, 'три удалённые статьи отдали 404');
});

test('хранилище и динамика изменений между запусками', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'lens-'));
  const store = createStore(dir);
  const config = testConfig(ext, { geminiKey: '' });
  const first = await analyze({ url: site.origin }, { config, now: '2026-03-01T00:00:00.000Z' });
  store.save(first);
  assert.equal(first.diff, null);

  // Между запусками на сайте меняется статья и появляется новая страница.
  const [path, page] = [...site.site.entries()].find(([p]) => p.includes('kak-vybrat-kofemolku'));
  site.site.set(path, { ...page, body: page.body.replace('<h1>Как выбрать кофемолку</h1>', '<h1>Как выбрать кофемолку в 2026</h1>') });
  site.site.set('/post-sitemap.xml', { ...site.site.get('/post-sitemap.xml'), body: site.site.get('/post-sitemap.xml').body.replace('</urlset>', `<url><loc>${site.origin}/blog/2026/03/novaya/</loc></url></urlset>`) });

  const second = await analyze({ url: site.origin }, { config, previous: store.latest(first.domain), now: '2026-03-08T00:00:00.000Z' });
  store.save(second);
  assert.equal(second.diff.days, 7);
  assert.deepEqual(second.diff.urls.added, [`${site.origin}/blog/2026/03/novaya/`]);
  assert.deepEqual(second.diff.pages.changed, [{ url: site.origin + path, changes: ['H1', 'текст'] }]);

  const list = store.list();
  assert.equal(list.length, 2);
  assert.equal(list[0].id, second.id, 'свежие сверху');
  assert.equal(store.get(first.id).domain, first.domain);
  assert.equal(store.get('нет-такого'), null);
  rmSync(dir, { recursive: true });
});

test('главная с редиректом на языковую версию остаётся главной', async () => {
  const http = await import('node:http');
  const srv = http.createServer((req, res) => {
    if (req.url === '/') return res.writeHead(302, { location: '/en' }).end();
    if (req.url === '/en') return res.writeHead(200, { 'content-type': 'text/html' }).end('<html><head><title>Home</title></head><body><h1>Home</h1><a href="/en/docs">Docs</a></body></html>');
    if (req.url === '/en/docs') return res.writeHead(200, { 'content-type': 'text/html' }).end('<html><head><title>Docs</title></head><body><h1>Docs</h1></body></html>');
    return res.writeHead(404).end();
  });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const r = await analyze({ url: `http://127.0.0.1:${srv.address().port}` }, { config: testConfig(ext, { geminiKey: '' }) });
  await new Promise((res) => srv.close(res));
  assert.equal(r.pages[0].url.endsWith('/en'), true);
  assert.equal(r.pages[0].type, 'home');
  assert.equal(r.pages.length, 2);
});

test('страница с чудовищной вложенностью не роняет анализ', async () => {
  const deep = await startSite((s) => {
    const depth = 200000;
    s.set('/about/', { type: 'text/html', body: `<html><body>${'<div>'.repeat(depth)}глубоко${'</div>'.repeat(depth)}</body></html>` });
    return s;
  });
  const r = await analyze({ url: deep.origin }, { config: testConfig(ext, { geminiKey: '' }) });
  await deep.close();
  assert.match(r.site.errors.find((e) => e.url.endsWith('/about/')).error, /вложенность/);
  assert.equal(r.pages.length, 13);
});
