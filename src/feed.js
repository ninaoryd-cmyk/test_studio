import * as cheerio from 'cheerio';
import { toIso } from './util.js';

// Разбор RSS 2.0 и Atom в общий вид: заголовок ленты и записи с датами.
export function parseFeed(xml) {
  const $ = cheerio.load(String(xml || ''), { xml: true });
  const items = [];
  $('rss > channel > item, rdf\\:RDF > item').each((_, el) => {
    const n = $(el);
    const url = n.children('link').first().text().trim() || n.children('guid').first().text().trim();
    if (!url) return;
    items.push({
      url,
      title: n.children('title').first().text().trim(),
      date: toIso(n.children('pubDate').first().text() || n.children('dc\\:date').first().text()),
    });
  });
  $('feed > entry').each((_, el) => {
    const n = $(el);
    const links = n.children('link');
    const alt = links.filter((_, l) => !$(l).attr('rel') || $(l).attr('rel') === 'alternate').first();
    const url = (alt.attr('href') || links.first().attr('href') || '').trim();
    if (!url) return;
    items.push({
      url,
      title: n.children('title').first().text().trim(),
      date: toIso(n.children('published').first().text() || n.children('updated').first().text()),
    });
  });
  const title = $('rss > channel > title, feed > title').first().text().trim();
  return { title, items };
}
