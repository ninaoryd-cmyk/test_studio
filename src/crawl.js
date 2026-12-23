import { fetchText, pool } from './http.js';
import { parseRobots, isAllowed } from './robots.js';
import { parseSitemap } from './sitemap.js';
import { parseFeed } from './feed.js';
import { analyzePage } from './page.js';
import { hostOf, sameSite, normalizeUrl, sectionOf } from './util.js';

const FILE_EXT = /\.(jpe?g|png|gif|webp|svg|ico|pdf|zip|rar|7z|gz|docx?|xlsx?|pptx?|mp[34]|avi|mov|css|js|json|xml|txt|woff2?|ttf)$/i;
const KEY_PAGES = [/\/(contact|contacts|kontakt|kontakty)/i, /\/(about|about-us|o-nas|o-kompanii|company)(\/|$)/i, /\/(privacy|terms|policy|politika|oferta)/i];
const MAX_SITEMAP_FILES = 30;
const MAX_URLS = 20000;

const pathOf = (url) => {
  const u = new URL(url);
  return u.pathname + u.search;
};

// Какие страницы скачать: служебные, страницы прошлого запуска (для сравнения) и
// по очереди из каждого раздела, начиная со свежих.
export function selectSample({ home, candidates, robots, budget, priority = [] }) {
  const seen = new Set([home]);
  const usable = [];
  for (const c of candidates) {
    let ok = false;
    try {
      const u = new URL(c.loc);
      ok = !seen.has(c.loc) && !FILE_EXT.test(u.pathname) && isAllowed(robots, u.pathname + u.search);
    } catch {
      ok = false;
    }
    if (!ok) continue;
    seen.add(c.loc);
    usable.push(c);
  }
  const picked = [];
  const take = (url) => {
    if (picked.length < budget && !picked.includes(url)) picked.push(url);
  };

  for (const pattern of KEY_PAGES) {
    const hit = usable.find((c) => pattern.test(new URL(c.loc).pathname));
    if (hit) take(hit.loc);
  }
  const usableSet = new Set(usable.map((c) => c.loc));
  let fromPriority = 0;
  for (const url of priority) {
    if (fromPriority >= Math.floor(budget / 2)) break;
    if (!usableSet.has(url) || picked.includes(url)) continue;
    take(url);
    fromPriority++;
  }

  const groups = new Map();
  const sectionKey = sectionOf(usable.map((c) => c.loc));
  for (const c of usable) {
    const section = sectionKey(c.loc);
    if (!groups.has(section)) groups.set(section, []);
    groups.get(section).push(c);
  }
  const queues = [...groups.values()]
    .sort((a, b) => b.length - a.length)
    .map((g) => g.sort((a, b) => (b.lastmod || '').localeCompare(a.lastmod || '')).map((c) => c.loc));
  while (picked.length < budget && queues.some((q) => q.length)) {
    for (const q of queues) {
      while (q.length && picked.includes(q[0])) q.shift();
      if (q.length) take(q.shift());
    }
  }
  return picked;
}

async function collectSitemaps(origin, robots, siteHost, opts) {
  const queue = robots.sitemaps.length ? [...robots.sitemaps] : [`${origin}/sitemap.xml`, `${origin}/sitemap_index.xml`];
  const seen = new Set();
  const urls = new Map();
  let files = 0;
  let truncated = false;
  while (queue.length) {
    const url = queue.shift();
    if (seen.has(url)) continue;
    seen.add(url);
    if (files >= MAX_SITEMAP_FILES) {
      truncated = true;
      break;
    }
    const res = await fetchText(url, { ...opts, maxBytes: 60_000_000 });
    if (!res.ok) continue;
    const parsed = parseSitemap(res.text);
    if (parsed.kind === 'unknown') continue;
    files++;
    queue.push(...parsed.sitemaps);
    for (const u of parsed.urls) {
      if (urls.size >= MAX_URLS) {
        truncated = true;
        break;
      }
      const loc = normalizeUrl(u.loc);
      if (loc && sameSite(loc, siteHost) && !urls.has(loc)) urls.set(loc, { ...u, loc });
    }
  }
  return { found: files > 0, files, urls: [...urls.values()], truncated };
}

// Обход одного сайта: главная, robots.txt, карты сайта, RSS и выборка страниц.
export async function crawlSite(input, { config, priority = [], onProgress = () => {} }) {
  const opts = { timeoutMs: config.timeoutMs, userAgent: config.userAgent };
  const budget = Math.max(1, config.maxPages);
  let start = /^https?:\/\//i.test(input) ? input : `https://${input}`;
  let homeRes = await fetchText(start, opts);
  if (!homeRes.ok && homeRes.status === 0 && start.startsWith('https://') && !/^https?:\/\//i.test(input)) {
    start = `http://${input}`;
    homeRes = await fetchText(start, opts);
  }
  if (!homeRes.ok) throw new Error(`Главная страница ${start} недоступна: ${homeRes.error}`);

  const finalUrl = new URL(homeRes.url);
  const origin = finalUrl.origin;
  const siteHost = hostOf(origin);
  const home = normalizeUrl(homeRes.url);
  const homePage = analyzePage(homeRes.text, home, { status: homeRes.status, headers: homeRes.headers });
  homePage.type = 'home'; // стартовая страница остаётся главной, даже если сайт увёл на /en или /ru
  onProgress('Главная получена, читаю robots.txt и карту сайта');

  const robotsRes = await fetchText(`${origin}/robots.txt`, opts);
  const robotsOk = robotsRes.ok && !/<html/i.test(robotsRes.text.slice(0, 500));
  const robots = parseRobots(robotsOk ? robotsRes.text : '');
  const sitemap = await collectSitemaps(origin, robots, siteHost, opts);

  const feedUrls = homePage.feeds.length ? homePage.feeds.slice(0, 3) : [`${origin}/feed/`, `${origin}/rss.xml`];
  const feeds = [];
  for (const url of feedUrls) {
    const res = await fetchText(url, opts);
    if (!res.ok) continue;
    const feed = parseFeed(res.text);
    if (feed.items.length) feeds.push({ url, title: feed.title, items: feed.items.filter((i) => sameSite(i.url, siteHost)) });
  }

  const pages = [homePage];
  const errors = [];
  const fetched = new Set([home]);
  const fetchPages = async (urls) => {
    await pool(urls, config.concurrency, async (url) => {
      fetched.add(url);
      const res = await fetchText(url, opts);
      if (!res.ok) return errors.push({ url, error: res.error });
      if (!/html/i.test(res.headers['content-type'] || 'text/html')) return null;
      const finalPage = normalizeUrl(res.url) || url;
      if (!sameSite(finalPage, siteHost)) return null;
      try {
        pages.push(analyzePage(res.text, url, { status: res.status, headers: res.headers }));
      } catch (err) {
        return errors.push({ url, error: err.message });
      }
      onProgress(`Страниц разобрано: ${pages.length}`);
      return null;
    });
  };

  // С картой сайта берём выборку из неё; без карты идём по ссылкам с главной и на шаг глубже.
  let candidates = sitemap.urls.length ? sitemap.urls : homePage.internalLinks.map((loc) => ({ loc, lastmod: null }));
  await fetchPages(selectSample({ home, candidates, robots, budget: budget - 1, priority }));
  if (!sitemap.urls.length && pages.length < budget) {
    const known = new Set(candidates.map((c) => c.loc));
    candidates = pages.flatMap((p) => p.internalLinks).filter((u) => !known.has(u) && !fetched.has(u)).map((loc) => ({ loc, lastmod: null }));
    await fetchPages(selectSample({ home, candidates, robots, budget: budget - pages.length, priority: [] }));
  }

  const discovered = new Set([...sitemap.urls.map((u) => u.loc), ...pages.map((p) => p.url), ...pages.flatMap((p) => p.internalLinks)]);
  return {
    origin,
    finalUrl: home,
    https: finalUrl.protocol === 'https:',
    hsts: Boolean(homeRes.headers['strict-transport-security']),
    robots: { found: robotsOk, sitemaps: robots.sitemaps, rules: robots.rules.length },
    sitemap,
    feeds,
    pages,
    errors,
    urls: sitemap.urls.length ? sitemap.urls.map((u) => u.loc) : [...discovered].filter((u) => !FILE_EXT.test(pathOf(u))).slice(0, MAX_URLS),
  };
}
