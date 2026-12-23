import * as cheerio from 'cheerio';
import { createHash } from 'node:crypto';
import { toIso, normalizeUrl, hostOf, sameSite, words } from './util.js';
import { FEATURES, TECH, SOCIAL, detect } from './features.js';

const clean = (s) => String(s || '').replace(/\s+/g, ' ').trim();
const schemaName = (t) => String(t).replace(/^https?:\/\/schema\.org\//i, '').replace(/^schema:/i, '');

// Обход JSON-LD: собираем все @type и первые встреченные даты/автора.
function walkJsonLd(node, acc) {
  if (Array.isArray(node)) return node.forEach((n) => walkJsonLd(n, acc));
  if (!node || typeof node !== 'object') return;
  for (const t of [].concat(node['@type'] || [])) acc.types.add(schemaName(t));
  if (node.datePublished && !acc.published) acc.published = toIso(node.datePublished);
  if (node.dateModified && !acc.modified) acc.modified = toIso(node.dateModified);
  if (node.author && !acc.author) {
    const a = [].concat(node.author)[0];
    acc.author = clean(typeof a === 'string' ? a : a?.name);
  }
  for (const v of Object.values(node)) if (v && typeof v === 'object') walkJsonLd(v, acc);
}

function mainText($) {
  const doc = cheerio.load($.html() || '');
  doc('script, style, noscript, svg, template, nav, header, footer, aside, form, iframe, [role=navigation], [role=banner], [role=contentinfo]').remove();
  for (const sel of ['article', 'main', '[role=main]', '#content', '.content', 'body']) {
    const text = clean(doc(sel).first().text());
    if (text.length >= 200 || sel === 'body') return text;
  }
  return '';
}

const URL_TYPES = [
  ['contact', /\/(contact|contacts|kontakt|kontakty|контакты|svyaz)/i],
  ['about', /\/(about|about-us|o-nas|o-kompanii|company|o-proekte|о-нас|team)(\/|$|\.)/i],
  ['legal', /\/(privacy|terms|policy|politika|oferta|agreement|legal|cookie|disclaimer|soglashenie|rules|pravila)/i],
  ['faq', /\/(faq|voprosy|help)(\/|$|\.)/i],
  ['product', /\/(product|products|tovar|item|p)\/[^/]+/i],
  ['category', /\/(category|categories|catalog|katalog|tag|tags|shop|collection|collections|rubric|razdel|blog|news|articles|stati|novosti)\/?(page\/\d+\/?)?$/i],
  ['article', /\/(blog|news|article|articles|post|posts|stati|statya|novosti|journal|magazine|guides?)\/.+/i],
];

function classify({ url, types, published, wordCount, internalCount, features }) {
  const u = new URL(url);
  if (u.pathname === '/' || u.pathname === '') return 'home';
  const has = (...names) => names.some((n) => types.has(n));
  if (has('Product', 'Offer')) return 'product';
  if (has('FAQPage')) return 'faq';
  if (has('ContactPage')) return 'contact';
  if (has('AboutPage')) return 'about';
  for (const [type, pattern] of URL_TYPES.slice(0, 4)) if (pattern.test(u.pathname)) return type;
  if (has('Article', 'NewsArticle', 'BlogPosting', 'TechArticle', 'Recipe', 'Review', 'HowTo')) return 'article';
  if (has('CollectionPage', 'ItemList') && wordCount < 400) return 'category';
  for (const [type, pattern] of URL_TYPES.slice(4)) if (pattern.test(u.pathname)) return type;
  if (features.includes('calculator')) return 'tool';
  if (published && wordCount >= 250) return 'article';
  if (wordCount < 250 && internalCount >= 40) return 'category';
  if (wordCount >= 600) return 'article';
  return 'other';
}

const NO_DEPTH = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr', 'p', 'li', 'dt', 'dd', 'tr', 'td', 'th', 'option', 'thead', 'tbody', 'tfoot', 'colgroup']);
const MAX_DEPTH = 1500;

// Наибольшая вложенность тегов, за один проход по тексту. Теги, которые не обязаны
// закрываться (p, li, td, br…), не учитываются.
export function nestingDepth(html) {
  let depth = 0;
  let max = 0;
  for (const m of html.matchAll(/<(\/?)([a-zA-Z][a-zA-Z0-9-]*)[^>]*>/g)) {
    if (NO_DEPTH.has(m[2].toLowerCase()) || m[0].endsWith('/>')) continue;
    depth = m[1] ? Math.max(0, depth - 1) : depth + 1;
    if (depth > max) max = depth;
  }
  return max;
}

export function analyzePage(html, url, meta = {}) {
  html = String(html || '');
  // Парсер HTML на очень глубокой вложенности работает квадратично долго или падает,
  // поэтому такие страницы (обычно это мусор или ловушка) отклоняем до разбора.
  if (nestingDepth(html) > MAX_DEPTH) throw new Error('слишком глубокая вложенность тегов, страница пропущена');
  const $ = cheerio.load(html);
  const siteHost = hostOf(url);
  const headers = meta.headers || {};

  const ld = { types: new Set(), published: null, modified: null, author: '' };
  $('script[type="application/ld+json"]').each((_, el) => {
    try {
      walkJsonLd(JSON.parse($(el).contents().text()), ld);
    } catch {
      // Битый JSON-LD встречается часто — просто пропускаем блок.
    }
  });
  const microdata = new Set();
  $('[itemtype]').each((_, el) => {
    for (const t of String($(el).attr('itemtype')).split(/\s+/)) if (t) microdata.add(schemaName(t));
  });
  const rdfa = new Set();
  $('[typeof]').each((_, el) => {
    for (const t of String($(el).attr('typeof')).split(/\s+/)) if (t) rdfa.add(schemaName(t));
  });
  const allTypes = new Set([...ld.types, ...microdata, ...rdfa]);

  const metaContent = (...sels) => {
    for (const s of sels) {
      const v = clean($(s).first().attr('content'));
      if (v) return v;
    }
    return '';
  };

  const published = ld.published
    || toIso(metaContent('meta[property="article:published_time"]', 'meta[name="date"]', 'meta[itemprop="datePublished"]', 'meta[name="pubdate"]'))
    || toIso($('[itemprop="datePublished"]').first().attr('datetime'))
    || toIso($('article time[datetime], main time[datetime], time[datetime]').first().attr('datetime'));
  const modified = ld.modified
    || toIso(metaContent('meta[property="article:modified_time"]', 'meta[itemprop="dateModified"]', 'meta[name="last-modified"]'));
  const author = ld.author
    || metaContent('meta[name="author"]', 'meta[property="article:author"]')
    || clean($('[rel=author], [itemprop="author"] [itemprop="name"], .author-name').first().text());

  const internal = new Set();
  const externalDomains = new Set();
  const social = new Set();
  $('a[href]').each((_, el) => {
    const href = normalizeUrl($(el).attr('href'), url);
    if (!href) return;
    if (sameSite(href, siteHost)) {
      internal.add(href);
    } else {
      const h = hostOf(href);
      externalDomains.add(h);
      for (const [name, pattern] of SOCIAL) if (pattern.test(h)) social.add(name);
    }
  });

  const text = mainText($);
  const wordCount = words(text).length;
  const bodyText = clean($('body').text());
  const ctx = { $, html, url, headers };
  const features = detect(FEATURES, ctx);
  const images = $('img');

  const emails = [...new Set((bodyText.match(/[\w.+-]+@[\w-]+\.[\w.-]*[a-z]{2,}/gi) || []).map((e) => e.toLowerCase()))].slice(0, 5);
  $('a[href^="mailto:"]').each((_, el) => {
    const e = String($(el).attr('href')).slice(7).split('?')[0].toLowerCase();
    if (e && !emails.includes(e) && emails.length < 5) emails.push(e);
  });
  const phones = [...new Set(bodyText.match(/(?:\+\d[\d\s()-]{9,16}\d|\b8[\s(-]*\d{3}[\s)-]*\d{3}[\s-]*\d{2}[\s-]*\d{2}\b)/g) || [])].slice(0, 5);

  return {
    url,
    status: meta.status ?? 200,
    title: clean($('title').first().text()),
    description: metaContent('meta[name="description"]', 'meta[property="og:description"]'),
    canonical: normalizeUrl($('link[rel=canonical]').attr('href') || '', url),
    lang: clean($('html').attr('lang')).toLowerCase(),
    noindex: /noindex/i.test($('meta[name=robots]').attr('content') || ''),
    h1: $('h1').map((_, el) => clean($(el).text())).get().filter(Boolean),
    h2: $('h2').map((_, el) => clean($(el).text())).get().filter(Boolean).slice(0, 40),
    h3count: $('h3').length,
    words: wordCount,
    textHash: createHash('sha1').update(text).digest('hex').slice(0, 16),
    textSample: text.slice(0, 1800),
    images: images.length,
    imagesWithAlt: images.filter((_, el) => clean($(el).attr('alt'))).length,
    videos: $('video, iframe[src*="youtube"], iframe[src*="vimeo"], iframe[src*="rutube"]').length,
    tables: $('table').length,
    lists: $('article ul, article ol, main ul, main ol').length || $('ul, ol').length,
    internalLinks: [...internal],
    externalDomains: [...externalDomains],
    published,
    modified,
    author,
    schema: {
      jsonld: [...ld.types],
      microdata: [...microdata],
      rdfa: [...rdfa],
      og: $('meta[property^="og:"]').length > 0,
      twitter: $('meta[name^="twitter:"]').length > 0,
    },
    type: classify({ url, types: allTypes, published, wordCount, internalCount: internal.size, features }),
    features,
    tech: detect(TECH, ctx),
    generator: metaContent('meta[name="generator"]'),
    contacts: {
      emails,
      phones,
      address: $('address, [itemprop="address"], [itemtype*="PostalAddress"]').length > 0 || /"@type"\s*:\s*"PostalAddress"/.test(html),
      legalId: /(?<!\p{L})(ИНН|ОГРН|ОГРНИП|УНП|ЕДРПОУ|БИН)(?!\p{L})[\s:№]*\d{8,15}|(?<!\p{L})(VAT|EIN|Company (No|Number)|Reg(istration)?\.? ?(No|Number))(?!\p{L})[\s.:#]*[A-Z]{0,2}\d{6,12}/iu.test(bodyText),
      social: [...social],
    },
    hreflang: $('link[rel=alternate][hreflang]').map((_, el) => $(el).attr('hreflang')).get(),
    feeds: $('link[rel=alternate][type*="rss"], link[rel=alternate][type*="atom"]').map((_, el) => normalizeUrl($(el).attr('href'), url)).get().filter(Boolean),
  };
}
