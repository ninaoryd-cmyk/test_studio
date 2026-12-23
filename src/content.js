import { median, quantile, share, countBy } from './util.js';

export const TYPE_LABELS = {
  home: 'Главная',
  article: 'Статьи / новости',
  product: 'Товары',
  category: 'Разделы / списки',
  tool: 'Инструменты',
  faq: 'FAQ',
  contact: 'Контакты',
  about: 'О компании',
  legal: 'Юридические',
  other: 'Прочее',
};

const stats = (nums) => ({
  median: median(nums),
  p25: quantile(nums, 0.25),
  p75: quantile(nums, 0.75),
  max: nums.length ? Math.max(...nums) : 0,
});

// Сводка по контенту выборки страниц + эвристическая оценка качества.
export function summarizeContent(pages, { siteUrls = null } = {}) {
  const total = pages.length;
  const typeCounts = countBy(pages, (p) => p.type);
  const typeMix = [...typeCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([type, count]) => ({ type, label: TYPE_LABELS[type] || type, count, share: share(count, total) }));

  // «Контентные» страницы: статьи, а если их нет — всё, кроме служебных.
  let content = pages.filter((p) => p.type === 'article');
  if (!content.length) content = pages.filter((p) => ['other', 'product', 'tool', 'faq'].includes(p.type));
  const n = content.length;
  const avg = (fn) => (n ? Math.round((content.reduce((s, p) => s + fn(p), 0) / n) * 10) / 10 : 0);

  const titleCounts = countBy(pages, (p) => p.title || null);
  const dupTitles = pages.filter((p) => p.title && titleCounts.get(p.title) > 1).length;
  const images = pages.reduce((s, p) => s + p.images, 0);
  const imagesWithAlt = pages.reduce((s, p) => s + p.imagesWithAlt, 0);

  const summary = {
    sampled: total,
    siteUrls,
    typeMix,
    words: stats(pages.map((p) => p.words)),
    wordsTotal: pages.reduce((s, p) => s + p.words, 0),
    contentPages: n,
    articleWords: stats(content.map((p) => p.words)),
    thinShare: share(content.filter((p) => p.words < 300).length, n),
    h2PerArticle: avg((p) => p.h2.length),
    imagesPerArticle: avg((p) => p.images),
    withAuthorShare: share(content.filter((p) => p.author).length, n),
    withDateShare: share(content.filter((p) => p.published).length, n),
    withSourcesShare: share(content.filter((p) => p.externalDomains.length > 0).length, n),
    withTablesOrListsShare: share(content.filter((p) => p.tables + p.lists > 0).length, n),
    dupTitleShare: share(dupTitles, total),
    missingDescShare: share(pages.filter((p) => !p.description).length, total),
    missingH1Share: share(pages.filter((p) => !p.h1.length).length, total),
    multiH1Share: share(pages.filter((p) => p.h1.length > 1).length, total),
    altCoverage: share(imagesWithAlt, images),
  };

  const pct = (v) => Math.round(v * 100) + '%';
  const signals = [
    { id: 'depth', weight: 15, label: 'Глубина материалов', ok: summary.articleWords.median >= 800, detail: `медиана ${summary.articleWords.median} слов (порог 800)` },
    { id: 'thin', weight: 15, label: 'Мало «тонких» страниц', ok: n > 0 && summary.thinShare <= 0.2, detail: `${pct(summary.thinShare)} страниц короче 300 слов` },
    { id: 'structure', weight: 10, label: 'Структура подзаголовками', ok: summary.h2PerArticle >= 3, detail: `в среднем ${summary.h2PerArticle} H2 на материал` },
    { id: 'media', weight: 10, label: 'Иллюстрации', ok: summary.imagesPerArticle >= 1, detail: `в среднем ${summary.imagesPerArticle} изображений на материал` },
    { id: 'alt', weight: 5, label: 'Alt у изображений', ok: images > 0 && summary.altCoverage >= 0.7, detail: images ? `заполнен у ${pct(summary.altCoverage)}` : 'изображений нет' },
    { id: 'authors', weight: 10, label: 'Указан автор', ok: summary.withAuthorShare >= 0.5, detail: `${pct(summary.withAuthorShare)} материалов` },
    { id: 'dates', weight: 10, label: 'Указана дата публикации', ok: summary.withDateShare >= 0.5, detail: `${pct(summary.withDateShare)} материалов` },
    { id: 'sources', weight: 5, label: 'Ссылки на источники', ok: summary.withSourcesShare >= 0.3, detail: `${pct(summary.withSourcesShare)} материалов ссылаются наружу` },
    { id: 'titles', weight: 10, label: 'Уникальные title', ok: summary.dupTitleShare <= 0.05, detail: `дублей ${pct(summary.dupTitleShare)}` },
    { id: 'descriptions', weight: 5, label: 'Заполнен description', ok: summary.missingDescShare <= 0.1, detail: `нет у ${pct(summary.missingDescShare)} страниц` },
    { id: 'h1', weight: 5, label: 'Есть H1', ok: summary.missingH1Share <= 0.05, detail: `нет у ${pct(summary.missingH1Share)} страниц` },
  ];
  summary.quality = { score: signals.reduce((s, x) => s + (x.ok ? x.weight : 0), 0), signals };
  return summary;
}
