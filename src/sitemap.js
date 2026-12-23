import * as cheerio from 'cheerio';
import { toIso } from './util.js';

// Разбор одной XML-карты: либо индекс (ссылки на другие карты), либо список адресов.
export function parseSitemap(xml) {
  const $ = cheerio.load(String(xml || ''), { xml: true });
  if ($('sitemapindex').length) {
    const sitemaps = $('sitemapindex > sitemap > loc').map((_, el) => $(el).text().trim()).get().filter(Boolean);
    return { kind: 'index', sitemaps, urls: [] };
  }
  if ($('urlset').length) {
    const urls = $('urlset > url').map((_, el) => {
      const node = $(el);
      const loc = node.children('loc').first().text().trim();
      if (!loc) return null;
      return {
        loc,
        lastmod: toIso(node.children('lastmod').first().text()),
        published: toIso(node.find('news\\:publication_date').first().text()),
      };
    }).get().filter(Boolean);
    return { kind: 'urlset', sitemaps: [], urls };
  }
  return { kind: 'unknown', sitemaps: [], urls: [] };
}
