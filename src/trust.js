import { share, yearsText } from './util.js';

const ORG_TYPES = ['Organization', 'LocalBusiness', 'Corporation', 'OnlineStore', 'NewsMediaOrganization', 'Store'];

// Сигналы доверия, которые видны снаружи. Балл — сумма весов найденных сигналов.
export function assessTrust(pages, { https = false, hsts = false, domainAgeYears = null } = {}) {
  const hasType = (t) => pages.some((p) => p.type === t);
  const any = (fn) => pages.some(fn);
  const articles = pages.filter((p) => p.type === 'article');
  const authorShare = share(articles.filter((p) => p.author).length, articles.length);
  const dateShare = share(articles.filter((p) => p.published).length, articles.length);
  const social = [...new Set(pages.flatMap((p) => p.contacts.social))];
  const emails = [...new Set(pages.flatMap((p) => p.contacts.emails))];
  const phones = [...new Set(pages.flatMap((p) => p.contacts.phones))];
  const schemaTypes = new Set(pages.flatMap((p) => [...p.schema.jsonld, ...p.schema.microdata, ...p.schema.rdfa]));
  const pct = (v) => Math.round(v * 100) + '%';
  const refs = articles.filter((p) => p.externalDomains.some((d) => !/t\.me|vk\.com|youtube|instagram|facebook|twitter|x\.com/.test(d))).length;

  const signals = [
    { id: 'https', weight: 10, label: 'HTTPS', ok: https, detail: https ? (hsts ? 'есть, с HSTS' : 'есть') : 'сайт открывается по HTTP' },
    { id: 'contact', weight: 10, label: 'Страница контактов', ok: hasType('contact'), detail: '' },
    { id: 'about', weight: 8, label: 'Страница «О компании»', ok: hasType('about'), detail: '' },
    { id: 'legal', weight: 8, label: 'Политика / условия', ok: hasType('legal'), detail: '' },
    { id: 'reach', weight: 8, label: 'Почта или телефон', ok: emails.length + phones.length > 0, detail: [...emails, ...phones].slice(0, 3).join(', ') },
    { id: 'address', weight: 6, label: 'Физический адрес', ok: any((p) => p.contacts.address), detail: '' },
    { id: 'legalId', weight: 8, label: 'Реквизиты юрлица', ok: any((p) => p.contacts.legalId), detail: '' },
    { id: 'orgSchema', weight: 6, label: 'Организация в разметке', ok: ORG_TYPES.some((t) => schemaTypes.has(t)), detail: '' },
    { id: 'social', weight: 6, label: 'Соцсети (от двух)', ok: social.length >= 2, detail: social.join(', ') },
    { id: 'authors', weight: 10, label: 'Авторы у материалов', ok: articles.length > 0 && authorShare >= 0.5, detail: articles.length ? `${pct(authorShare)} статей` : 'статей в выборке нет' },
    { id: 'dates', weight: 5, label: 'Даты у материалов', ok: articles.length > 0 && dateShare >= 0.5, detail: articles.length ? `${pct(dateShare)} статей` : '' },
    { id: 'sources', weight: 5, label: 'Ссылки на внешние источники', ok: refs > 0, detail: articles.length ? `в ${refs} из ${articles.length} статей` : '' },
    { id: 'age', weight: 10, label: 'Возраст домена от 2 лет', ok: domainAgeYears != null && domainAgeYears >= 2, detail: domainAgeYears == null ? 'нет данных о регистрации' : yearsText(domainAgeYears) },
  ];
  return { score: signals.reduce((s, x) => s + (x.ok ? x.weight : 0), 0), signals, social, emails, phones };
}
