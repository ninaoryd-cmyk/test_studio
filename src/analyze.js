import { getDomain } from 'tldts';
import { crawlSite } from './crawl.js';
import { summarizeContent } from './content.js';
import { summarizeSchema } from './schema.js';
import { summarizeFeatures } from './featureSummary.js';
import { assessTrust } from './trust.js';
import { findPatterns } from './patterns.js';
import { dateFromUrl, postingDynamics } from './posting.js';
import { summarizeCaptures, pickSampleTimestamps, classifyHistory } from './domain.js';
import { fetchCaptures, fetchSamples } from './wayback.js';
import { lookupWhois } from './whois.js';
import { createGemini, extractJson } from './gemini.js';
import { insightsPrompt, topicsPrompt, googleSaysPrompt, competitorsPrompt, serpPrompt, improvementsPrompt, digestOf } from './ai.js';
import { serperSearch } from './serp.js';
import { listOpportunities, compareSites } from './opportunities.js';
import { diffSnapshots } from './diff.js';
import { hostOf } from './util.js';

export const STEPS = [
  { id: 'crawl', label: 'Обход сайта' },
  { id: 'history', label: 'Возраст и история домена' },
  { id: 'ours', label: 'Наш сайт' },
  { id: 'ai', label: 'Анализ Gemini' },
  { id: 'serp', label: 'Выдача' },
];

// Имя сайта для списков и файлов: хост без www (с портом, если он нестандартный).
export const siteKey = (url) => new URL(url).host.replace(/^www\./, '').toLowerCase();

function postingFor(crawl, now) {
  const dates = new Map();
  const put = (url, date) => {
    if (date && !dates.has(url)) dates.set(url, date);
  };
  for (const p of crawl.pages) if (p.type === 'article') put(p.url, p.published);
  for (const f of crawl.feeds) for (const item of f.items) put(item.url, item.date);
  for (const u of crawl.sitemap.urls) put(u.loc, u.published);
  for (const url of crawl.urls) put(url, dateFromUrl(url));
  return postingDynamics({
    published: [...dates].map(([url, date]) => ({ url, date })),
    modified: crawl.sitemap.urls.filter((u) => u.lastmod).map((u) => ({ url: u.loc, date: u.lastmod })),
  }, now);
}

// Все эвристические разделы по результатам обхода одного сайта.
function siteReport(crawl, whois, now) {
  const ageYears = whois?.created ? Math.round(((new Date(now) - new Date(whois.created)) / 31557600000) * 10) / 10 : null;
  return {
    domain: siteKey(crawl.origin),
    site: {
      finalUrl: crawl.finalUrl,
      https: crawl.https,
      robots: crawl.robots,
      sitemap: { found: crawl.sitemap.found, files: crawl.sitemap.files, urlCount: crawl.sitemap.urls.length, truncated: crawl.sitemap.truncated },
      feeds: crawl.feeds.map((f) => ({ url: f.url, title: f.title, count: f.items.length })),
      errors: crawl.errors.slice(0, 50),
    },
    content: summarizeContent(crawl.pages, { siteUrls: crawl.urls.length }),
    schema: summarizeSchema(crawl.pages),
    features: summarizeFeatures(crawl.pages),
    trust: assessTrust(crawl.pages, { https: crawl.https, hsts: crawl.hsts, domainAgeYears: ageYears }),
    patterns: findPatterns(crawl.pages, crawl.urls),
    posting: postingFor(crawl, now),
  };
}

async function domainHistory(origin, config, now) {
  const host = hostOf(origin);
  const notes = [];
  const [whois, rows] = await Promise.all([lookupWhois(getDomain(host) || host, config), fetchCaptures(host, config)]);
  if (!whois) notes.push('Дата регистрации не получена: реестр зоны не отдал данные по RDAP/WHOIS.');
  if (!rows) notes.push('Веб-архив не ответил — история копий недоступна.');
  const captures = rows ? summarizeCaptures(rows) : null;
  const samples = captures?.timestamps.length ? await fetchSamples(host, pickSampleTimestamps(captures.timestamps, 6), config) : [];
  const verdict = classifyHistory({ whois, captures, samples, now });
  if (captures) delete captures.timestamps;
  return { whois, captures, samples, notes, ...verdict, ai: null };
}

export async function analyze(input, { config, onProgress = () => {}, previous = null, now = new Date().toISOString() }) {
  const step = (id, state, note = '') => onProgress({ id, state, note });
  const cfg = { ...config, maxPages: Math.min(Math.max(Number(input.maxPages) || config.maxPages, 5), 200) };
  const queries = (input.queries || []).map((q) => String(q).trim()).filter(Boolean).slice(0, 5);

  // 1. Обход конкурента. Страницы прошлого запуска берём повторно, чтобы было с чем сравнить.
  step('crawl', 'run');
  const crawl = await crawlSite(input.url, { config: cfg, priority: (previous?.pages || []).map((p) => p.url), onProgress: (note) => step('crawl', 'run', note) });
  step('crawl', 'done', `${crawl.pages.length} страниц, в карте сайта ${crawl.sitemap.urls.length}`);

  // 2. История домена.
  step('history', 'run');
  const history = await domainHistory(crawl.origin, cfg, now);
  step('history', 'done', history.label);

  const base = siteReport(crawl, history.whois, now);
  const report = {
    id: `${base.domain.replace(/[^a-z0-9.-]/g, '_')}-${now.replace(/\D/g, '').slice(0, 17)}`,
    createdAt: now,
    input: { url: input.url, ourUrl: input.ourUrl || '', queries, geo: input.geo || '', maxPages: cfg.maxPages },
    ...base,
    urls: crawl.urls,
    pages: crawl.pages,
    history,
    ai: { enabled: Boolean(cfg.geminiKey), model: cfg.geminiKey ? cfg.geminiModel : null, insights: null, googleSays: null, competitors: null, improvements: null, errors: {} },
    serp: { provider: null, approximate: false, queries: [], sources: [], note: '' },
    opportunities: [],
    ours: null,
    comparison: null,
    diff: null,
  };
  report.opportunities = listOpportunities(report);

  // 3. Наш сайт (если указан) — тот же обход, для сравнения.
  let ours = null;
  if (input.ourUrl) {
    step('ours', 'run');
    try {
      const ourCrawl = await crawlSite(input.ourUrl, { config: cfg, onProgress: (note) => step('ours', 'run', note) });
      const ourHost = hostOf(ourCrawl.origin);
      ours = siteReport(ourCrawl, await lookupWhois(getDomain(ourHost) || ourHost, cfg), now);
      report.ours = { domain: ours.domain, pages: ourCrawl.pages.length, content: ours.content, schema: ours.schema, features: ours.features, trust: ours.trust, posting: ours.posting };
      report.comparison = compareSites(report, ours);
      step('ours', 'done', `${ourCrawl.pages.length} страниц`);
    } catch (err) {
      report.ours = { error: err.message };
      step('ours', 'error', err.message);
    }
  } else {
    step('ours', 'skip', 'не указан');
  }

  // 4. Gemini: портрет сайта, история тематики, «что говорит Google», конкуренты, рекомендации.
  const gemini = cfg.geminiKey ? createGemini({ apiKey: cfg.geminiKey, model: cfg.geminiModel, baseUrl: cfg.geminiBase }) : null;
  const guarded = async (key, fn) => {
    try {
      return await fn();
    } catch (err) {
      report.ai.errors[key] = err.message;
      return null;
    }
  };
  if (gemini) {
    step('ai', 'run', 'Портрет сайта и поиск упоминаний');
    const [insights, topics, googleSays] = await Promise.all([
      guarded('insights', () => gemini.json(insightsPrompt(report))),
      history.samples.length >= 2 ? guarded('topics', () => gemini.json(topicsPrompt({ domain: report.domain, samples: history.samples }))) : null,
      guarded('googleSays', () => gemini.grounded(googleSaysPrompt(report))),
    ]);
    report.ai.insights = insights;
    report.history.ai = topics;
    report.ai.googleSays = googleSays;

    step('ai', 'run', 'Конкуренты и рекомендации');
    const [competitors, improvements] = await Promise.all([
      guarded('competitors', async () => {
        const r = await gemini.grounded(competitorsPrompt({ domain: report.domain, niche: insights?.niche, geo: input.geo }));
        const list = extractJson(r.text);
        return { list: Array.isArray(list) ? list : [], text: Array.isArray(list) ? '' : r.text, sources: r.sources, queries: r.queries };
      }),
      guarded('improvements', () => gemini.json(improvementsPrompt({ domain: report.domain, digest: digestOf(report), ours: ours ? { domain: ours.domain, digest: digestOf(ours) } : null }))),
    ]);
    report.ai.competitors = competitors;
    report.ai.improvements = improvements;
    const failed = Object.keys(report.ai.errors).length;
    step('ai', failed ? 'error' : 'done', failed ? `ошибок: ${failed}` : report.ai.model);
  } else {
    step('ai', 'skip', 'нет ключа GEMINI_API_KEY');
  }

  // 5. Выдача: Serper даёт реальные позиции; без него — поиск Gemini (без позиций).
  const serpQueries = queries.length ? queries : (report.ai.insights?.queries || []).slice(0, 5);
  const siteHost = hostOf(crawl.origin);
  if (!serpQueries.length) {
    report.serp.note = 'Запросы не заданы. Укажите их в форме или добавьте ключ Gemini — тогда он предложит запросы сам.';
    step('serp', 'skip', 'нет запросов');
  } else if (cfg.serperKey) {
    step('serp', 'run', 'Serper');
    try {
      report.serp.queries = [];
      for (const q of serpQueries) report.serp.queries.push(await serperSearch(q, { config: cfg, geo: input.geo, siteHost }));
      report.serp.provider = 'serper';
      step('serp', 'done', `${serpQueries.length} запросов`);
    } catch (err) {
      report.serp.note = err.message;
      step('serp', 'error', err.message);
    }
  } else if (gemini) {
    step('serp', 'run', 'поиск Gemini');
    const r = await guarded('serp', () => gemini.grounded(serpPrompt({ domain: report.domain, queries: serpQueries, geo: input.geo })));
    if (r) {
      const list = extractJson(r.text);
      report.serp = { provider: 'gemini', approximate: true, queries: Array.isArray(list) ? list : [], sources: r.sources, note: Array.isArray(list) ? '' : r.text };
      step('serp', 'done', 'без точных позиций');
    } else {
      report.serp.note = report.ai.errors.serp;
      step('serp', 'error', report.ai.errors.serp);
    }
  } else {
    report.serp.note = 'Нужен ключ SERPER_API_KEY (реальные позиции) или GEMINI_API_KEY (поиск без позиций).';
    step('serp', 'skip', 'нет ключей');
  }

  // 6. Что изменилось с прошлого запуска.
  if (previous) report.diff = diffSnapshots(previous, report);
  return report;
}
