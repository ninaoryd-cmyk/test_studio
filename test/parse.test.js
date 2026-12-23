import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseRobots, isAllowed } from '../src/robots.js';
import { parseSitemap } from '../src/sitemap.js';
import { parseFeed } from '../src/feed.js';

test('robots: собирает sitemap и правила для User-agent: *', () => {
  const r = parseRobots(`
User-agent: Googlebot
Disallow: /only-google/

User-agent: *
Disallow: /admin/
Disallow: /search
Allow: /admin/public/
Sitemap: https://site.test/sitemap.xml
Sitemap: https://site.test/news.xml
`);
  assert.deepEqual(r.sitemaps, ['https://site.test/sitemap.xml', 'https://site.test/news.xml']);
  assert.equal(isAllowed(r, '/blog/post'), true);
  assert.equal(isAllowed(r, '/admin/users'), false);
  assert.equal(isAllowed(r, '/admin/public/page'), true, 'более длинный Allow важнее Disallow');
  assert.equal(isAllowed(r, '/only-google/x'), true, 'правила чужого бота не применяются');
});

test('robots: шаблоны * и $', () => {
  const r = parseRobots('User-agent: *\nDisallow: /*?sort=\nDisallow: /*.pdf$');
  assert.equal(isAllowed(r, '/catalog?sort=price'), false);
  assert.equal(isAllowed(r, '/files/a.pdf'), false);
  assert.equal(isAllowed(r, '/files/a.pdf.html'), true);
});

test('robots: пустой файл разрешает всё', () => {
  assert.equal(isAllowed(parseRobots(''), '/anything'), true);
});

test('sitemap: индекс возвращает вложенные карты', () => {
  const s = parseSitemap(`<?xml version="1.0"?><sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <sitemap><loc>https://site.test/post-sitemap.xml</loc></sitemap>
  <sitemap><loc> https://site.test/page-sitemap.xml </loc></sitemap></sitemapindex>`);
  assert.equal(s.kind, 'index');
  assert.deepEqual(s.sitemaps, ['https://site.test/post-sitemap.xml', 'https://site.test/page-sitemap.xml']);
});

test('sitemap: urlset отдаёт адреса, lastmod и дату новости', () => {
  const s = parseSitemap(`<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">
  <url><loc>https://site.test/a</loc><lastmod>2026-03-01T10:00:00+00:00</lastmod></url>
  <url><loc>https://site.test/b</loc><news:news><news:publication_date>2026-02-10</news:publication_date></news:news></url>
  <url><loc>https://site.test/c</loc></url></urlset>`);
  assert.equal(s.kind, 'urlset');
  assert.equal(s.urls.length, 3);
  assert.deepEqual(s.urls[0], { loc: 'https://site.test/a', lastmod: '2026-03-01T10:00:00.000Z', published: null });
  assert.equal(s.urls[1].published, '2026-02-10T00:00:00.000Z');
  assert.equal(s.urls[2].lastmod, null);
});

test('sitemap: не-XML даёт kind unknown', () => {
  assert.equal(parseSitemap('<html><body>404</body></html>').kind, 'unknown');
});

test('feed: RSS', () => {
  const f = parseFeed(`<rss version="2.0"><channel><title>Блог</title>
  <item><title>Первый</title><link>https://site.test/p1</link><pubDate>Tue, 03 Mar 2026 09:00:00 GMT</pubDate></item>
  <item><title>Второй</title><link>https://site.test/p2</link><pubDate>Mon, 02 Feb 2026 09:00:00 GMT</pubDate></item>
  </channel></rss>`);
  assert.equal(f.title, 'Блог');
  assert.deepEqual(f.items[0], { url: 'https://site.test/p1', title: 'Первый', date: '2026-03-03T09:00:00.000Z' });
  assert.equal(f.items.length, 2);
});

test('feed: Atom', () => {
  const f = parseFeed(`<feed xmlns="http://www.w3.org/2005/Atom"><title>Atom blog</title>
  <entry><title>One</title><link rel="alternate" href="https://site.test/one"/><published>2026-01-05T00:00:00Z</published><updated>2026-01-09T00:00:00Z</updated></entry>
  <entry><title>Two</title><link href="https://site.test/two"/><updated>2026-01-07T00:00:00Z</updated></entry></feed>`);
  assert.equal(f.items[0].url, 'https://site.test/one');
  assert.equal(f.items[0].date, '2026-01-05T00:00:00.000Z');
  assert.equal(f.items[1].date, '2026-01-07T00:00:00.000Z', 'без published берётся updated');
});
