import { share, countBy, sectionOf } from './util.js';
import { dateFromUrl } from './posting.js';

const SEPARATORS = [' | ', ' — ', ' – ', ' - ', ' · ', ' :: ', ' » '];

function titleTail(title) {
  let best = null;
  for (const sep of SEPARATORS) {
    const i = title.lastIndexOf(sep);
    if (i > 0 && (!best || i > best.i)) best = { i, sep };
  }
  return best ? { sep: best.sep.trim(), tail: title.slice(best.i + best.sep.length).trim() } : null;
}

// Повторяющиеся приёмы: шаблоны заголовков, структура адресов, типовые блоки статей.
export function findPatterns(pages, urls) {
  const titled = pages.filter((p) => p.title);
  const tails = countBy(titled, (p) => {
    const t = titleTail(p.title);
    return t ? `… ${t.sep} ${t.tail}` : null;
  });
  const titleTemplates = [...tails.entries()]
    .filter(([, n]) => n >= 3 && n / titled.length >= 0.3)
    .sort((a, b) => b[1] - a[1])
    .map(([pattern, n]) => ({ pattern, share: share(n, titled.length) }));

  const paths = urls.map((u) => {
    try {
      return new URL(u).pathname;
    } catch {
      return '/';
    }
  });
  const segs = paths.map((p) => p.split('/').filter(Boolean));
  const section = sectionOf(urls);
  const sectionCounts = countBy(urls.filter((_, i) => segs[i].length), (u) => section(u));
  const sections = [...sectionCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 12)
    .map(([section, count]) => ({ section, count, share: share(count, urls.length) }));
  const depths = segs.map((s) => s.length);

  const articles = pages.filter((p) => p.type === 'article');
  const h2Counts = countBy(articles.flatMap((p) => [...new Set(p.h2)]), (h) => h);
  const recurringH2 = [...h2Counts.entries()]
    .filter(([, n]) => n >= 3 && n / articles.length >= 0.3)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 12)
    .map(([text, n]) => ({ text, share: share(n, articles.length) }));

  return {
    titleTemplates,
    titleLength: titled.length ? Math.round(titled.reduce((s, p) => s + p.title.length, 0) / titled.length) : 0,
    sections,
    depth: {
      avg: depths.length ? Math.round((depths.reduce((a, b) => a + b, 0) / depths.length) * 10) / 10 : 0,
      max: depths.length ? Math.max(...depths) : 0,
    },
    datedUrlShare: share(urls.filter((u) => dateFromUrl(u)).length, urls.length),
    trailingSlashShare: share(paths.filter((p) => p.length > 1 && p.endsWith('/')).length, paths.filter((p) => p.length > 1).length),
    recurringH2,
  };
}
