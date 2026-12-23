import { share, countBy } from './util.js';
import { FEATURES } from './features.js';

// Функционал по всей выборке: что есть (и на какой доле страниц) и чего нет.
export function summarizeFeatures(pages) {
  const total = pages.length;
  const features = FEATURES.map((f) => {
    const n = pages.filter((p) => p.features.includes(f.id)).length;
    return { id: f.id, label: f.label, pages: n, share: share(n, total), present: n > 0 };
  }).sort((a, b) => b.pages - a.pages);
  const techCounts = countBy(pages.flatMap((p) => p.tech), (t) => t);
  const tech = [...techCounts.entries()].sort((a, b) => b[1] - a[1]).map(([label, n]) => ({ label, pages: n }));
  const generator = pages.map((p) => p.generator).find(Boolean) || '';
  return { features, tech, generator };
}
