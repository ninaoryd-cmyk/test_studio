import { test } from 'node:test';
import assert from 'node:assert/strict';
import { selectSample } from '../src/crawl.js';
import { parseRobots } from '../src/robots.js';
import { listOpportunities, compareSites } from '../src/opportunities.js';

const o = 'https://site.test';
const sitemapUrls = [
  ...Array.from({ length: 30 }, (_, i) => ({ loc: `${o}/blog/post-${i}/`, lastmod: `2026-01-${String(i + 1).padStart(2, '0')}T00:00:00.000Z` })),
  ...Array.from({ length: 5 }, (_, i) => ({ loc: `${o}/catalog/item-${i}/`, lastmod: null })),
  { loc: `${o}/contact/`, lastmod: null },
  { loc: `${o}/about/`, lastmod: null },
  { loc: `${o}/privacy/`, lastmod: null },
  { loc: `${o}/admin/panel/`, lastmod: null },
  { loc: `${o}/files/price.pdf`, lastmod: null },
  { loc: `${o}/`, lastmod: null },
];
const robots = parseRobots('User-agent: *\nDisallow: /admin/');

test('выборка: служебные страницы, свежие записи и все разделы', () => {
  const s = selectSample({ home: o + '/', candidates: sitemapUrls, robots, budget: 12 });
  assert.equal(s.length, 12);
  for (const key of ['/contact/', '/about/', '/privacy/']) assert.ok(s.includes(o + key), key);
  assert.ok(s.includes(`${o}/blog/post-29/`), 'самая свежая запись блога');
  assert.ok(s.some((u) => u.includes('/catalog/')), 'малый раздел тоже представлен');
  assert.ok(!s.includes(o + '/'), 'главная уже скачана');
  assert.ok(!s.some((u) => u.includes('/admin/')), 'запрещённое в robots не берём');
  assert.ok(!s.some((u) => u.endsWith('.pdf')), 'файлы не берём');
  assert.equal(new Set(s).size, s.length);
});

test('выборка: страницы прошлого запуска идут первыми, но не больше половины', () => {
  const priority = Array.from({ length: 10 }, (_, i) => `${o}/blog/post-${i}/`);
  const s = selectSample({ home: o + '/', candidates: sitemapUrls, robots, budget: 12, priority });
  assert.equal(s.filter((u) => priority.includes(u)).length >= 6, true);
  assert.equal(s.length, 12);
});

test('выборка: кандидатов меньше бюджета — берём всех подходящих', () => {
  const s = selectSample({ home: o + '/', candidates: sitemapUrls.slice(30, 35), robots, budget: 20 });
  assert.equal(s.length, 5);
});

const reportStub = (over = {}) => ({
  content: { quality: { score: 40, signals: [{ id: 'authors', label: 'Указан автор', ok: false, detail: '0% материалов' }, { id: 'h1', label: 'Есть H1', ok: true, detail: '' }] }, articleWords: { median: 450 }, siteUrls: 120 },
  trust: { score: 30, signals: [{ id: 'legalId', label: 'Реквизиты юрлица', ok: false, detail: '' }] },
  schema: { coverage: 0.1, missing: [{ type: 'Article', why: 'статьи без Article' }] },
  features: { features: [{ id: 'toc', label: 'Оглавление в статьях', present: false }, { id: 'search', label: 'Поиск по сайту', present: true }, { id: 'amp', label: 'AMP-версии', present: false }] },
  posting: { trend: 'stopped', daysSinceLast: 200, perMonth3: 0, perMonth12: 0.5, datedCount: 12 },
  ...over,
});

test('возможности: слабые места конкурента превращаются в список действий', () => {
  const list = listOpportunities(reportStub());
  const areas = list.map((x) => x.area);
  for (const a of ['Контент', 'Траст', 'Микроразметка', 'Функционал', 'Постинг']) assert.ok(areas.includes(a), a);
  assert.ok(list.some((x) => /автор/i.test(x.title)));
  assert.ok(list.some((x) => /200 дн/.test(x.why)));
  assert.ok(!list.some((x) => /AMP/.test(x.title)), 'устаревшее не советуем');
  assert.ok(!list.some((x) => /H1/.test(x.title)), 'то, что у конкурента в порядке, не попадает в список');
});

test('сравнение с нашим сайтом: кто сильнее по каждой метрике', () => {
  const ours = reportStub({ content: { quality: { score: 70, signals: [] }, articleWords: { median: 300 }, siteUrls: 80 }, trust: { score: 30, signals: [] }, posting: { perMonth12: 2 } });
  const rows = compareSites(reportStub(), ours);
  const by = Object.fromEntries(rows.map((r) => [r.id, r]));
  assert.deepEqual([by.quality.theirs, by.quality.ours, by.quality.better], [40, 70, 'ours']);
  assert.equal(by.words.better, 'theirs');
  assert.equal(by.trust.better, null);
  assert.equal(by.posting.better, 'ours');
});

test('выборка и разделы: языковой префикс не считается разделом', async () => {
  const { sectionOf } = await import('../src/util.js');
  const { findPatterns } = await import('../src/patterns.js');
  const urls = [
    ...Array.from({ length: 12 }, (_, i) => `${o}/en/blog/post-${i}`),
    ...Array.from({ length: 6 }, (_, i) => `${o}/en/docs/page-${i}`),
    `${o}/en/about`,
    `${o}/learn/intro`,
  ];
  const key = sectionOf(urls);
  assert.equal(key(`${o}/en/blog/post-1`), '/en/blog/');
  assert.equal(key(`${o}/learn/intro`), '/learn/');
  assert.equal(key(`${o}/en`), '/en/');
  assert.deepEqual(findPatterns([], urls).sections.slice(0, 2).map((s) => [s.section, s.count]), [['/en/blog/', 12], ['/en/docs/', 6]]);
  const s = selectSample({ home: o + '/en', candidates: urls.map((loc) => ({ loc, lastmod: null })), robots: parseRobots(''), budget: 4 });
  assert.ok(s.some((u) => u.includes('/en/docs/')), 'раздел docs попал в выборку');
  // Обычный сайт без префикса группируется по первому сегменту, как раньше.
  assert.equal(sectionOf([`${o}/blog/a`, `${o}/shop/b`, `${o}/blog/c`])(`${o}/blog/a`), '/blog/');
});
