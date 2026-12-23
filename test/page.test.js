import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyzePage } from '../src/page.js';
import { buildSite, ARTICLES, articleUrl } from './fixtures/site.js';

const origin = 'https://site.test';
const site = buildSite(origin);
const page = (path, meta) => analyzePage(site.get(path).body, origin + path, meta);
const article = page(articleUrl(ARTICLES[0]));
const home = page('/');

test('страница: заголовок, описание, H1, язык, canonical', () => {
  assert.equal(article.title, 'Как выбрать кофемолку | Кофе Тест');
  assert.equal(article.description, 'Как выбрать кофемолку: личный опыт и замеры.');
  assert.deepEqual(article.h1, ['Как выбрать кофемолку']);
  assert.deepEqual(article.h2, ['Что важно знать', 'Наш опыт', 'Частые вопросы']);
  assert.equal(article.lang, 'ru');
  assert.equal(article.canonical, origin + articleUrl(ARTICLES[0]));
});

test('страница: объём считается по основному тексту, без шапки и подвала', () => {
  assert.ok(article.words > 800 && article.words < 900, `words=${article.words}`);
  assert.ok(!article.textSample.includes('ИНН'), 'подвал не попадает в основной текст');
  assert.match(article.textHash, /^[0-9a-f]{16}$/);
});

test('страница: даты и автор из JSON-LD', () => {
  assert.equal(article.published, '2026-03-12T08:00:00.000Z');
  assert.equal(article.modified, '2026-03-12T12:00:00.000Z');
  assert.equal(article.author, 'Анна Бариста');
});

test('страница: микроразметка по форматам', () => {
  assert.deepEqual(article.schema.jsonld.sort(), ['Article', 'BreadcrumbList', 'Person']);
  assert.equal(article.schema.og, true);
  assert.equal(article.schema.twitter, true);
  const product = page('/product/kofemolka-x1/');
  assert.deepEqual(product.schema.microdata.sort(), ['AggregateRating', 'Offer', 'Product']);
  assert.equal(product.schema.og, false);
});

test('страница: тип определяется по разметке и адресу', () => {
  assert.equal(home.type, 'home');
  assert.equal(article.type, 'article');
  assert.equal(page('/product/kofemolka-x1/').type, 'product');
  assert.equal(page('/contact/').type, 'contact');
  assert.equal(page('/about/').type, 'about');
  assert.equal(page('/privacy/').type, 'legal');
  assert.equal(page('/blog/').type, 'category');
});

test('страница: медиа и ссылки', () => {
  assert.equal(article.images, 2);
  assert.equal(article.imagesWithAlt, 1);
  assert.equal(article.lists, 1);
  assert.ok(article.internalLinks.includes(origin + '/blog/'));
  assert.ok(article.externalDomains.includes('sca.coffee'));
  assert.ok(!article.internalLinks.some((u) => u.includes('#')));
});

test('страница: функционал', () => {
  for (const f of ['search', 'comments']) assert.ok(article.features.includes(f), f);
  for (const f of ['search', 'newsletter', 'pwa']) assert.ok(home.features.includes(f), f);
  const product = page('/product/kofemolka-x1/');
  for (const f of ['cart', 'reviews']) assert.ok(product.features.includes(f), f);
  assert.ok(page('/contact/').features.includes('forms'));
  assert.ok(page('/blog/').features.includes('pagination'));
  assert.ok(!home.features.includes('cart'));
});

test('страница: технологии и аналитика', () => {
  for (const t of ['WordPress', 'Google Analytics / GTM', 'Яндекс.Метрика']) assert.ok(home.tech.includes(t), t);
  const viaHeaders = analyzePage('<html><body><p>x</p></body></html>', origin + '/x', { headers: { 'cf-ray': 'abc', 'x-powered-by': 'PHP/8.2' } });
  assert.ok(viaHeaders.tech.includes('Cloudflare'));
  assert.ok(viaHeaders.tech.includes('PHP'));
});

test('страница: контакты и соцсети для траста', () => {
  assert.deepEqual(home.contacts.emails, ['hello@site.test']);
  assert.equal(home.contacts.phones.length, 1);
  assert.equal(home.contacts.legalId, true);
  assert.deepEqual(home.contacts.social.sort(), ['Telegram', 'VK', 'YouTube']);
  assert.equal(page('/contact/').contacts.address, true);
  assert.ok(home.feeds.includes(origin + '/feed/'));
});

test('страница: пустой и битый HTML не роняет разбор', () => {
  const p = analyzePage('', origin + '/empty');
  assert.equal(p.words, 0);
  assert.equal(p.type, 'other');
  const broken = analyzePage('<script type="application/ld+json">{not json</script><h1>Ок', origin + '/b');
  assert.deepEqual(broken.h1, ['Ок']);
});

test('страница: глубина вложенности считается без учёта незакрываемых тегов', async () => {
  const { nestingDepth } = await import('../src/page.js');
  assert.equal(nestingDepth('<html><body><div><p>a<p>b<br><img src=x><ul><li>1<li>2</ul></div></body></html>'), 4);
  assert.equal(nestingDepth('<div>'.repeat(3000) + '</div>'.repeat(3000)), 3000);
  assert.equal(nestingDepth('<li>пункт'.repeat(5000)), 0, 'длинный список без закрывающих тегов — не вложенность');
});

test('страница: чрезмерная вложенность отклоняется сразу, а не вешает разбор', () => {
  const html = '<html><body>' + '<div>'.repeat(200000) + 'x' + '</div>'.repeat(200000) + '</body></html>';
  const started = Date.now();
  assert.throws(() => analyzePage(html, origin + '/deep'), /вложенность/);
  assert.ok(Date.now() - started < 2000);
});
