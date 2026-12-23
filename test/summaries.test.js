import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyzePage } from '../src/page.js';
import { summarizeContent } from '../src/content.js';
import { summarizeSchema } from '../src/schema.js';
import { summarizeFeatures } from '../src/featureSummary.js';
import { assessTrust } from '../src/trust.js';
import { findPatterns } from '../src/patterns.js';
import { dateFromUrl, postingDynamics } from '../src/posting.js';
import { diffSnapshots } from '../src/diff.js';
import { buildSite } from './fixtures/site.js';

const origin = 'https://site.test';
const site = buildSite(origin);
const pages = [...site.entries()]
  .filter(([path, res]) => res.type.startsWith('text/html') && !path.startsWith('/admin'))
  .map(([path, res]) => analyzePage(res.body, origin + path));
const urls = pages.map((p) => p.url);

test('контент: состав по типам и объём', () => {
  const c = summarizeContent(pages, { siteUrls: 500 });
  assert.equal(c.sampled, 14);
  assert.equal(c.siteUrls, 500);
  const mix = Object.fromEntries(c.typeMix.map((t) => [t.type, t.count]));
  assert.deepEqual(mix, { article: 8, home: 1, category: 1, product: 1, contact: 1, about: 1, legal: 1 });
  assert.ok(c.articleWords.median > 800 && c.articleWords.median < 900);
  assert.equal(c.withAuthorShare, 1);
  assert.equal(c.withDateShare, 1);
  assert.equal(c.altCoverage, 0.5);
  assert.equal(c.dupTitleShare, 0);
});

test('контент: оценка качества падает на тонких страницах без автора', () => {
  const good = summarizeContent(pages, {}).quality;
  const thin = pages.map((p) => (p.type === 'article' ? { ...p, words: 120, author: '', published: null, h2: [], images: 0, imagesWithAlt: 0, externalDomains: [] } : p));
  const bad = summarizeContent(thin, {}).quality;
  assert.ok(good.score >= 80, `good=${good.score}`);
  assert.ok(bad.score <= 45, `bad=${bad.score}`);
  const failed = bad.signals.filter((s) => !s.ok).map((s) => s.id);
  for (const id of ['depth', 'thin', 'authors', 'dates']) assert.ok(failed.includes(id), id);
});

test('контент: дубли заголовков считаются долей страниц', () => {
  const dup = pages.map((p, i) => (i < 4 ? { ...p, title: 'Одинаковый' } : p));
  assert.equal(summarizeContent(dup, {}).dupTitleShare, 0.29);
});

test('микроразметка: покрытие, типы и чего не хватает', () => {
  const s = summarizeSchema(pages);
  const types = Object.fromEntries(s.types.map((t) => [t.type, t.pages]));
  assert.equal(types.Article, 8);
  assert.equal(types.Product, 1);
  assert.equal(types.Organization, 1);
  assert.equal(s.formats.jsonld, 0.64);
  assert.equal(s.formats.og, 0.57);
  assert.ok(!s.missing.some((m) => m.type === 'Article'));
  const noLd = pages.map((p) => ({ ...p, schema: { jsonld: [], microdata: [], rdfa: [], og: false, twitter: false } }));
  const missing = summarizeSchema(noLd).missing.map((m) => m.type);
  for (const t of ['Article', 'Organization', 'BreadcrumbList', 'Product', 'Open Graph']) assert.ok(missing.includes(t), t);
});

test('функционал: есть и нет, с долей страниц', () => {
  const f = summarizeFeatures(pages);
  const by = Object.fromEntries(f.features.map((x) => [x.id, x]));
  assert.equal(by.search.present, true);
  assert.equal(by.search.share, 1);
  assert.equal(by.comments.pages, 8);
  assert.equal(by.chat.present, false);
  assert.ok(f.tech.some((t) => t.label === 'WordPress' && t.pages === 14));
  assert.equal(f.generator, 'WordPress 6.7');
});

test('траст: сигналы и балл', () => {
  const t = assessTrust(pages, { https: true, domainAgeYears: 7 });
  const by = Object.fromEntries(t.signals.map((s) => [s.id, s.ok]));
  for (const id of ['https', 'contact', 'about', 'legal', 'reach', 'address', 'legalId', 'orgSchema', 'social', 'authors', 'age']) {
    assert.equal(by[id], true, id);
  }
  assert.ok(t.score >= 90, `score=${t.score}`);
  assert.equal(t.signals.find((s) => s.id === 'age').detail, '7 лет');
  assert.equal(assessTrust(pages, { https: true, domainAgeYears: 17.2 }).signals.find((s) => s.id === 'age').detail, '17,2 года');
  const weak = assessTrust(pages.filter((p) => p.type === 'article').map((p) => ({ ...p, author: '', contacts: { emails: [], phones: [], address: false, legalId: false, social: [] } })), { https: false, domainAgeYears: null });
  assert.ok(weak.score <= 20, `weak=${weak.score}`);
  assert.equal(weak.signals.find((s) => s.id === 'age').detail, 'нет данных о регистрации');
});

test('паттерны: шаблон заголовка, разделы, повторяющиеся H2', () => {
  const p = findPatterns(pages, urls);
  assert.deepEqual(p.titleTemplates[0], { pattern: '… | Кофе Тест', share: 0.93 });
  assert.equal(p.sections[0].section, '/blog/');
  assert.equal(p.sections[0].count, 9);
  const h2 = p.recurringH2.map((h) => h.text);
  assert.deepEqual(h2.sort(), ['Наш опыт', 'Частые вопросы', 'Что важно знать']);
  assert.equal(p.datedUrlShare, 0.57);
  assert.equal(p.depth.max, 4);
});

test('постинг: дата из адреса', () => {
  assert.equal(dateFromUrl('https://x.test/blog/2026/03/slug/'), '2026-03-01T00:00:00.000Z');
  assert.equal(dateFromUrl('https://x.test/2025/11/08/slug'), '2025-11-08T00:00:00.000Z');
  assert.equal(dateFromUrl('https://x.test/product/1999/'), null);
  assert.equal(dateFromUrl('https://x.test/blog/2026/13/slug/'), null);
});

const now = '2026-03-20T00:00:00.000Z';
const dated = (list) => list.map((d, i) => ({ url: `https://x.test/p${i}`, date: d + 'T00:00:00.000Z' }));

test('постинг: помесячная гистограмма и частота', () => {
  const d = postingDynamics({ published: dated(['2026-03-12', '2026-03-02', '2026-02-20', '2026-02-05', '2026-01-15', '2025-12-10', '2025-11-08', '2025-09-01']), modified: [] }, now);
  assert.equal(d.months.length, 24);
  assert.deepEqual(d.months.at(-1), { month: '2026-03', published: 2, modified: 0 });
  assert.equal(d.months.at(-7).published, 1);
  assert.equal(d.lastPublished, '2026-03-12T00:00:00.000Z');
  assert.equal(d.daysSinceLast, 8);
  assert.equal(d.perMonth3, 1.7);
  assert.equal(d.datedCount, 8);
  assert.equal(d.trend, 'growing');
});

test('постинг: остановка, спад и нехватка данных', () => {
  assert.equal(postingDynamics({ published: dated(['2025-06-01', '2025-05-01', '2025-04-01', '2025-03-01']), modified: [] }, now).trend, 'stopped');
  const declining = ['2025-04-01', '2025-05-01', '2025-05-02', '2025-06-01', '2025-07-01', '2025-08-01', '2025-09-01', '2026-02-01'];
  assert.equal(postingDynamics({ published: dated(declining), modified: [] }, now).trend, 'declining');
  assert.equal(postingDynamics({ published: dated(['2026-03-01']), modified: [] }, now).trend, 'unknown');
});

test('постинг: один URL учитывается один раз', () => {
  const twice = [{ url: 'https://x.test/a', date: '2026-03-01T00:00:00.000Z' }, { url: 'https://x.test/a', date: '2026-03-05T00:00:00.000Z' }];
  assert.equal(postingDynamics({ published: twice, modified: [] }, now).datedCount, 1);
});

test('постинг: массовый lastmod помечается ненадёжным', () => {
  const sameDay = Array.from({ length: 20 }, (_, i) => ({ url: `https://x.test/m${i}`, date: '2026-03-10T00:00:00.000Z' }));
  const d = postingDynamics({ published: [], modified: sameDay }, now);
  assert.equal(d.lastmodReliable, false);
  const spread = Array.from({ length: 20 }, (_, i) => ({ url: `https://x.test/m${i}`, date: `2025-${String((i % 12) + 1).padStart(2, '0')}-10T00:00:00.000Z` }));
  assert.equal(postingDynamics({ published: [], modified: spread }, now).lastmodReliable, true);
});

test('сравнение запусков: новые и пропавшие адреса, изменения страниц', () => {
  const snap = (over) => ({
    createdAt: '2026-03-01T00:00:00.000Z',
    urls: ['https://x.test/a', 'https://x.test/b'],
    pages: [
      { url: 'https://x.test/a', title: 'A', h1: ['A'], words: 500, textHash: 'h1' },
      { url: 'https://x.test/b', title: 'B', h1: ['B'], words: 400, textHash: 'h2' },
    ],
    features: { features: [{ id: 'search', label: 'Поиск по сайту', present: true }, { id: 'chat', label: 'Онлайн-чат', present: false }] },
    schema: { types: [{ type: 'Article' }] },
    trust: { score: 50 },
    content: { quality: { score: 60 } },
    ...over,
  });
  const d = diffSnapshots(snap({}), snap({
    createdAt: '2026-03-11T00:00:00.000Z',
    urls: ['https://x.test/a', 'https://x.test/c'],
    pages: [
      { url: 'https://x.test/a', title: 'A новый', h1: ['A'], words: 700, textHash: 'h9' },
      { url: 'https://x.test/b', title: 'B', h1: ['B'], words: 400, textHash: 'h2' },
    ],
    features: { features: [{ id: 'search', label: 'Поиск по сайту', present: true }, { id: 'chat', label: 'Онлайн-чат', present: true }] },
    schema: { types: [{ type: 'Article' }, { type: 'FAQPage' }] },
    trust: { score: 58 },
  }));
  assert.equal(d.days, 10);
  assert.deepEqual(d.urls.added, ['https://x.test/c']);
  assert.deepEqual(d.urls.removed, ['https://x.test/b']);
  assert.equal(d.pages.compared, 2);
  assert.deepEqual(d.pages.changed, [{ url: 'https://x.test/a', changes: ['заголовок', 'текст', 'объём +40%'] }]);
  assert.deepEqual(d.features.added, ['Онлайн-чат']);
  assert.deepEqual(d.schemaTypes.added, ['FAQPage']);
  assert.deepEqual(d.scores.trust, { before: 50, after: 58 });
});
