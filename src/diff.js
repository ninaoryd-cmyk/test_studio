import { daysBetween } from './util.js';

const CAP = 50;
const presentFeatures = (r) => (r.features?.features || []).filter((f) => f.present).map((f) => f.label);
const schemaTypes = (r) => (r.schema?.types || []).map((t) => t.type);
const minus = (a, b) => a.filter((x) => !b.includes(x));

// Что изменилось на сайте между двумя запусками анализа.
export function diffSnapshots(prev, cur) {
  const prevUrls = new Set(prev.urls || []);
  const curUrls = new Set(cur.urls || []);
  const added = [...curUrls].filter((u) => !prevUrls.has(u));
  const removed = [...prevUrls].filter((u) => !curUrls.has(u));

  const prevPages = new Map((prev.pages || []).map((p) => [p.url, p]));
  const changed = [];
  let compared = 0;
  for (const page of cur.pages || []) {
    const old = prevPages.get(page.url);
    if (!old) continue;
    compared++;
    const changes = [];
    if (old.title !== page.title) changes.push('заголовок');
    if ((old.h1 || []).join('|') !== (page.h1 || []).join('|')) changes.push('H1');
    if (old.textHash !== page.textHash) changes.push('текст');
    if (old.words > 0) {
      const delta = Math.round(((page.words - old.words) / old.words) * 100);
      if (Math.abs(delta) >= 10) changes.push(`объём ${delta > 0 ? '+' : ''}${delta}%`);
    }
    if (changes.length) changed.push({ url: page.url, changes });
  }

  return {
    prevDate: prev.createdAt,
    days: daysBetween(prev.createdAt, cur.createdAt),
    urls: {
      before: prevUrls.size,
      after: curUrls.size,
      addedCount: added.length,
      removedCount: removed.length,
      added: added.slice(0, CAP),
      removed: removed.slice(0, CAP),
    },
    pages: { compared, changed },
    features: { added: minus(presentFeatures(cur), presentFeatures(prev)), removed: minus(presentFeatures(prev), presentFeatures(cur)) },
    schemaTypes: { added: minus(schemaTypes(cur), schemaTypes(prev)), removed: minus(schemaTypes(prev), schemaTypes(cur)) },
    scores: {
      trust: { before: prev.trust?.score ?? null, after: cur.trust?.score ?? null },
      quality: { before: prev.content?.quality?.score ?? null, after: cur.content?.quality?.score ?? null },
    },
  };
}
