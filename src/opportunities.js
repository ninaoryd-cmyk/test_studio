// «Что можем сделать лучше» без ИИ: слабые места конкурента → действия.

const CONTENT_ADVICE = {
  depth: ['Писать глубже конкурента', 'Раскрывать темы полнее: у конкурента материалы короткие.'],
  thin: ['Закрыть темы, где у конкурента короткие страницы', 'Найти его тонкие страницы и сделать по этим запросам полноценные материалы.'],
  structure: ['Структурировать материалы подзаголовками', 'H2/H3 под подвопросы — проще читать и легче попасть в быстрые ответы.'],
  media: ['Добавить иллюстрации и собственные фото', 'Свои фото, схемы и скриншоты — признак реального опыта.'],
  alt: ['Заполнять alt у изображений', 'Даёт трафик из поиска по картинкам и доступность.'],
  authors: ['Показывать автора и его опыт', 'Блок автора с био и ссылкой на профиль усиливает E-E-A-T.'],
  dates: ['Показывать даты публикации и обновления', 'Свежесть видна пользователю и поиску.'],
  sources: ['Ссылаться на источники', 'Ссылки на исследования и первоисточники повышают доверие.'],
  titles: ['Держать title уникальными', 'У конкурента заголовки дублируются — страницы конкурируют между собой.'],
  descriptions: ['Заполнять description', 'Управляемый сниппет повышает кликабельность.'],
  h1: ['Следить за H1 на каждой странице', 'У конкурента часть страниц без H1.'],
};
const USEFUL_FEATURES = ['search', 'toc', 'calculator', 'comments', 'newsletter', 'reviews', 'video', 'chat', 'forms', 'filters'];

export function listOpportunities(report) {
  const out = [];
  for (const s of report.content?.quality?.signals || []) {
    if (s.ok || !CONTENT_ADVICE[s.id]) continue;
    const [title, how] = CONTENT_ADVICE[s.id];
    out.push({ area: 'Контент', title, why: `У конкурента: ${s.label.toLowerCase()} — ${s.detail}.`, how });
  }
  for (const s of report.trust?.signals || []) {
    if (s.ok || s.id === 'age') continue;
    out.push({ area: 'Траст', title: `Показать то, чего нет у конкурента: ${s.label.toLowerCase()}`, why: s.detail ? `У конкурента: ${s.detail}.` : 'У конкурента этого сигнала нет.', how: 'Разместить на сайте и продублировать в разметке.' });
  }
  for (const m of report.schema?.missing || []) {
    out.push({ area: 'Микроразметка', title: `Внедрить разметку ${m.type}`, why: `У конкурента: ${m.why}.`, how: 'JSON-LD в шаблоне соответствующего типа страниц, проверка в Rich Results Test.' });
  }
  for (const f of report.features?.features || []) {
    if (f.present || !USEFUL_FEATURES.includes(f.id)) continue;
    out.push({ area: 'Функционал', title: `Добавить: ${f.label.toLowerCase()}`, why: 'На проверенных страницах конкурента этого нет.', how: 'Оценить пользу для своей аудитории и внедрить там, где это помогает решить задачу.' });
  }
  const p = report.posting;
  if (p?.trend === 'stopped') {
    out.push({ area: 'Постинг', title: 'Публиковать регулярно — конкурент остановился', why: `Последняя публикация ${p.daysSinceLast} дн. назад.`, how: 'Стабильный график и обновление старых материалов.' });
  } else if (p?.trend === 'declining') {
    out.push({ area: 'Постинг', title: 'Нарастить темп — конкурент сбавляет', why: `За 3 мес. в среднем ${p.perMonth3} в месяц против ${p.perMonth12} за год.`, how: 'Занять темы, которые он перестал покрывать.' });
  } else if (p?.datedCount >= 4 && p.perMonth12 > 0) {
    out.push({ area: 'Постинг', title: `Держать темп выше ${p.perMonth12} материалов в месяц`, why: 'Это средний темп конкурента за год (по найденным датам).', how: 'Планировать выпуск с запасом и следить за его новыми темами.' });
  }
  return out;
}

const METRICS = [
  { id: 'quality', label: 'Качество контента (эвристика, 0–100)', get: (r) => r.content?.quality?.score },
  { id: 'words', label: 'Медианный объём материала, слов', get: (r) => r.content?.articleWords?.median },
  { id: 'size', label: 'Страниц в карте сайта', get: (r) => r.content?.siteUrls },
  { id: 'posting', label: 'Публикаций в месяц (за год)', get: (r) => r.posting?.perMonth12 },
  { id: 'trust', label: 'Траст (0–100)', get: (r) => r.trust?.score },
  { id: 'schema', label: 'Страниц с микроразметкой, %', get: (r) => (r.schema?.coverage == null ? null : Math.round(r.schema.coverage * 100)) },
  { id: 'features', label: 'Найдено функций', get: (r) => (r.features?.features ? r.features.features.filter((f) => f.present).length : null) },
];

export function compareSites(theirs, ours) {
  return METRICS.map((m) => {
    const a = m.get(theirs) ?? null;
    const b = m.get(ours) ?? null;
    const better = a == null || b == null || a === b ? null : (b > a ? 'ours' : 'theirs');
    return { id: m.id, label: m.label, theirs: a, ours: b, better };
  });
}
