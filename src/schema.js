import { share, countBy } from './util.js';
import { TYPE_LABELS } from './content.js';

const allTypes = (p) => [...new Set([...p.schema.jsonld, ...p.schema.microdata, ...p.schema.rdfa])];
const anyHas = (list, ...names) => list.some((p) => allTypes(p).some((t) => names.includes(t)));

// Покрытие микроразметкой: форматы, типы, чего не хватает под имеющиеся типы страниц.
export function summarizeSchema(pages) {
  const total = pages.length;
  const formatShare = (fn) => share(pages.filter(fn).length, total);
  const typeCounts = countBy(pages.flatMap((p) => allTypes(p)), (t) => t);
  const types = [...typeCounts.entries()].sort((a, b) => b[1] - a[1]).map(([type, n]) => ({ type, pages: n, share: share(n, total) }));

  const pageTypes = [...new Set(pages.map((p) => p.type))];
  const byPageType = pageTypes.map((pt) => {
    const group = pages.filter((p) => p.type === pt);
    const counts = countBy(group.flatMap((p) => allTypes(p)), (t) => t);
    return { pageType: pt, label: TYPE_LABELS[pt] || pt, pages: group.length, types: [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([type, n]) => ({ type, pages: n })) };
  }).filter((g) => g.types.length);

  const of = (type) => pages.filter((p) => p.type === type);
  const missing = [];
  if (of('article').length && !anyHas(of('article'), 'Article', 'NewsArticle', 'BlogPosting', 'TechArticle')) {
    missing.push({ type: 'Article', why: 'статьи без Article/BlogPosting — нет автора и дат в разметке' });
  }
  if (of('product').length && !anyHas(of('product'), 'Product')) {
    missing.push({ type: 'Product', why: 'товары без Product/Offer — нет цены и рейтинга в сниппете' });
  }
  if (!anyHas(pages, 'Organization', 'LocalBusiness', 'Corporation', 'OnlineStore', 'NewsMediaOrganization')) {
    missing.push({ type: 'Organization', why: 'нет сведений об организации в разметке' });
  }
  if (total > 3 && !anyHas(pages, 'BreadcrumbList')) {
    missing.push({ type: 'BreadcrumbList', why: 'нет хлебных крошек в разметке' });
  }
  if (of('faq').length && !anyHas(of('faq'), 'FAQPage')) {
    missing.push({ type: 'FAQPage', why: 'страницы вопросов без FAQPage' });
  }
  if (!pages.some((p) => p.schema.og)) {
    missing.push({ type: 'Open Graph', why: 'нет og-тегов — некрасивые превью в соцсетях и мессенджерах' });
  }

  return {
    coverage: formatShare((p) => allTypes(p).length > 0),
    formats: {
      jsonld: formatShare((p) => p.schema.jsonld.length > 0),
      microdata: formatShare((p) => p.schema.microdata.length > 0),
      rdfa: formatShare((p) => p.schema.rdfa.length > 0),
      og: formatShare((p) => p.schema.og),
      twitter: formatShare((p) => p.schema.twitter),
    },
    types,
    byPageType,
    missing,
  };
}
