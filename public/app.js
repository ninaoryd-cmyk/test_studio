// Интерфейс: форма запуска, ход анализа, отчёт. Все данные сайтов и ответы ИИ
// вставляются в страницу только через esc() — в заголовках чужих страниц может быть что угодно.

const $ = (s) => document.querySelector(s);
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const arr = (v) => (Array.isArray(v) ? v : []);
const pct = (v) => `${Math.round((v || 0) * 100)}%`;
const num = (v) => (v == null ? '—' : Number(v).toLocaleString('ru-RU'));
const day = (iso) => (iso ? new Date(iso).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' }) : '—');
const dayTime = (iso) => new Date(iso).toLocaleString('ru-RU', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
const safeUrl = (u) => (/^https?:\/\//i.test(String(u)) ? String(u) : '#');
const link = (url, text) => `<a href="${esc(safeUrl(url))}" target="_blank" rel="noopener noreferrer">${esc(text ?? url)}</a>`;
const pathOf = (u) => {
  try {
    const x = new URL(u);
    return decodeURI(x.pathname + x.search);
  } catch {
    return u;
  }
};
const plural = (n, one, few, many) => {
  const a = Math.abs(n) % 100;
  const b = a % 10;
  return a > 10 && a < 20 ? many : b === 1 ? one : b >= 2 && b <= 4 ? few : many;
};

const state = { config: null, reports: [], current: null };

async function api(path, init) {
  const res = await fetch(path, init);
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error || `Ошибка ${res.status}`);
  return body;
}

// ---------- Мелкие блоки ----------

const list = (items, cls = 'bullets') => (arr(items).length ? `<ul class="${cls}">${arr(items).map((i) => `<li>${esc(i)}</li>`).join('')}</ul>` : '');

const checks = (signals) => `<ul class="checks">${arr(signals).map((s) => `
  <li class="${s.ok ? 'yes' : 'no'}"><span class="mark" aria-hidden="true">${s.ok ? '✓' : '✕'}</span>
  <span class="what">${esc(s.label)}<span class="sr"> — ${s.ok ? 'есть' : 'нет'}</span></span>
  ${s.detail ? `<small>${esc(s.detail)}</small>` : ''}</li>`).join('')}</ul>`;

const shareBars = (rows) => `<ul class="bars">${rows.map((r) => `
  <li><span>${esc(r.label)}</span><span class="track"><span class="fill" style="width:${Math.max(0, Math.min(100, r.share * 100))}%"></span></span><span class="n">${esc(r.value)}</span></li>`).join('')}</ul>`;

const needKey = (what) => `<p class="callout">${esc(what)} Добавьте строку <code>GEMINI_API_KEY=ваш_ключ</code> в файл <code>.env</code> рядом с <code>server.js</code> и перезапустите сервер.</p>`;
const aiError = (msg) => `<p class="callout error">Gemini не ответил: ${esc(msg)}</p>`;

// Простой текст от Gemini с **жирным** и списками → безопасный HTML.
function prose(text) {
  const out = [];
  let items = [];
  const flush = () => {
    if (items.length) out.push(`<ul class="bullets">${items.join('')}</ul>`);
    items = [];
  };
  const inline = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/(^|\s)\*(\S[^*]*?)\*/g, '$1<i>$2</i>');
  for (const raw of String(text || '').split('\n')) {
    const line = raw.trim();
    if (!line) {
      flush();
      continue;
    }
    const li = line.match(/^(?:[-*•]|\d+[.)])\s+(.*)$/);
    const h = line.match(/^#{1,4}\s+(.*)$/);
    if (li) items.push(`<li>${inline(li[1])}</li>`);
    else {
      flush();
      out.push(h ? `<h3>${inline(h[1])}</h3>` : `<p>${inline(line)}</p>`);
    }
  }
  flush();
  return out.join('');
}

const sources = (list_) => (arr(list_).length ? `<p class="note">Источники поиска: ${arr(list_).slice(0, 12).map((s) => link(s.url, s.title)).join(', ')}</p>` : '');

// ---------- График: столбцы одного ряда, подсказка при наведении, таблица рядом ----------

function barChart({ caption, data, color, unit }) {
  const W = 720, H = 190, L = 34, B = 22, T = 8;
  const max = Math.max(1, ...data.map((d) => d.value));
  const step = Math.max(1, Math.ceil(max / 4));
  const top = step * Math.ceil(max / step);
  const band = (W - L) / data.length;
  const bw = Math.min(44, Math.max(2, band - 2));
  const y = (v) => T + (H - T - B) * (1 - v / top);
  let ticks = '';
  for (let v = 0; v <= top; v += step) {
    ticks += `<line class="${v ? 'grid' : 'base'}" x1="${L}" x2="${W}" y1="${y(v)}" y2="${y(v)}"/><text class="axis" x="${L - 6}" y="${y(v) + 4}" text-anchor="end">${v}</text>`;
  }
  const bars = data.map((d, i) => {
    const x = L + i * band + (band - bw) / 2;
    const h = H - B - y(d.value);
    const r = Math.min(4, bw / 2, h);
    const bar = h > 0 ? `<path class="bar" fill="${color}" d="M${x},${H - B} V${y(d.value) + r} Q${x},${y(d.value)} ${x + r},${y(d.value)} H${x + bw - r} Q${x + bw},${y(d.value)} ${x + bw},${y(d.value) + r} V${H - B} Z"/>` : '';
    const label = d.axis ? `<text class="axis" x="${x + bw / 2}" y="${H - 6}" text-anchor="middle">${esc(d.axis)}</text>` : '';
    return `<g data-tip="${esc(`${d.label}: ${d.value} ${unit(d.value)}`)}">${bar}<rect class="band" x="${L + i * band}" y="${T}" width="${band}" height="${H - T - B}"/>${label}</g>`;
  }).join('');
  return `<figure class="chart"><figcaption>${esc(caption)}</figcaption>
  <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(caption)}">${ticks}${bars}</svg>
  <details class="table"><summary>Показать таблицей</summary><div class="scroll"><table><tbody>
  ${data.filter((d) => d.value).map((d) => `<tr><td>${esc(d.label)}</td><td class="num">${d.value}</td></tr>`).join('') || '<tr><td>Нет данных</td></tr>'}
  </tbody></table></div></details></figure>`;
}

const MONTHS = ['янв', 'фев', 'мар', 'апр', 'май', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'];
const monthData = (months, key) => months.map((m) => {
  const [y, mo] = m.month.split('-').map(Number);
  return { label: `${MONTHS[mo - 1]} ${y}`, value: m[key], axis: mo === 1 ? String(y) : mo % 3 === 1 ? MONTHS[mo - 1] : '' };
});

// ---------- Разделы отчёта ----------

const TREND = {
  growing: 'темп растёт',
  stable: 'темп стабильный',
  declining: 'темп падает',
  stopped: 'публикации остановились',
  unknown: 'данных о датах мало, чтобы судить о темпе',
};
const HERO_TREND = {
  growing: 'Темп публикаций растёт.',
  stable: 'Публикует в стабильном темпе.',
  declining: 'Темп публикаций падает.',
  stopped: 'Публикации остановились.',
  unknown: '',
};
const CONFIDENCE = { high: 'высокая', medium: 'средняя', low: 'низкая' };

function hero(r) {
  const h = r.history;
  const tech = arr(r.features.tech).slice(0, 3).map((t) => t.label).join(', ');
  const bits = [
    `${h.label}${h.ageYears != null ? `, возраст регистрации ${num(h.ageYears)} ${Number.isInteger(h.ageYears) ? plural(h.ageYears, 'год', 'года', 'лет') : 'года'}` : ''}.`,
    r.ai.insights?.niche ? `Ниша: ${r.ai.insights.niche}.` : '',
    tech ? `Работает на: ${tech}.` : '',
    HERO_TREND[r.posting.trend],
  ].filter(Boolean);
  return `<header>
  <h1 class="domain">${esc(r.domain)}</h1>
  <p class="verdict">${esc(bits.join(' '))}</p>
  <p class="meta">Проверено ${esc(dayTime(r.createdAt))}. Скачано ${r.pages.length} ${plural(r.pages.length, 'страница', 'страницы', 'страниц')} из ${num(r.content.siteUrls)} известных адресов.</p>
  <dl class="figures">
    <div><dt>Известно адресов</dt><dd>${num(r.content.siteUrls)}</dd></div>
    <div><dt>Медиана материала</dt><dd>${num(r.content.articleWords.median)} <small>слов</small></dd></div>
    <div><dt>Публикаций в месяц</dt><dd>${num(r.posting.perMonth12)}</dd></div>
    <div><dt>Качество контента</dt><dd>${r.content.quality.score} <small>из 100</small></dd></div>
    <div><dt>Траст</dt><dd>${r.trust.score} <small>из 100</small></dd></div>
  </dl></header>`;
}

function secBetter(r) {
  const ai = r.ai.improvements;
  const impactTag = (label, v) => (v ? `<span class="tag ${/высок/i.test(v) && label === 'эффект' ? 'hi' : ''}">${label}: ${esc(v)}</span>` : '');
  let html = '';
  if (ai) {
    html += `${ai.summary ? `<p class="lead">${esc(ai.summary)}</p>` : ''}
    <h3>План от Gemini</h3><ol class="actions">${arr(ai.items).map((i) => `
      <li><h4>${esc(i.title)}</h4><div class="tags">${impactTag('эффект', i.impact)}${impactTag('затраты', i.effort)}</div>
      ${i.why ? `<p><b>Почему:</b> ${esc(i.why)}</p>` : ''}${i.how ? `<p><b>Как:</b> ${esc(i.how)}</p>` : ''}</li>`).join('')}</ol>`;
  } else if (r.ai.errors.improvements) html += aiError(r.ai.errors.improvements);
  else if (!r.ai.enabled) html += needKey('План с приоритетами составит Gemini.');

  const byArea = new Map();
  for (const o of arr(r.opportunities)) byArea.set(o.area, [...(byArea.get(o.area) || []), o]);
  html += `<h3>Слабые места конкурента, найденные проверкой</h3>`;
  html += byArea.size ? [...byArea].map(([area, items]) => `<h3>${esc(area)}</h3><ul class="actions">${items.map((o) => `
    <li><h4>${esc(o.title)}</h4><p>${esc(o.why)} ${esc(o.how)}</p></li>`).join('')}</ul>`).join('') : '<p>Явных слабых мест по формальным признакам не найдено.</p>';
  return html;
}

function secHistory(r) {
  const h = r.history;
  const w = h.whois;
  const c = h.captures;
  let html = `<p class="lead">${esc(h.label)}. Уверенность вывода: ${CONFIDENCE[h.confidence]}.</p>
  ${list(h.evidence)}${arr(h.notes).map((n) => `<p class="note">${esc(n)}</p>`).join('')}
  <div class="cols" style="margin-top:20px">
    <div><h3>Регистрация</h3>${w ? `<table><tbody>
      <tr><th>Зарегистрирован</th><td>${day(w.created)}</td></tr>
      <tr><th>Оплачен до</th><td>${day(w.expires)}</td></tr>
      <tr><th>Регистратор</th><td>${esc(w.registrar || '—')}</td></tr>
      <tr><th>Источник</th><td>${esc(w.source || '—')}</td></tr></tbody></table>` : '<p>Данных нет.</p>'}</div>
    <div><h3>Веб-архив</h3>${c?.first ? `<table><tbody>
      <tr><th>Первая копия</th><td>${day(c.first)}</td></tr>
      <tr><th>Последняя копия</th><td>${day(c.last)}</td></tr>
      <tr><th>Месяцев с копиями</th><td>${c.months}</td></tr>
      <tr><th>Самый длинный разрыв</th><td>${c.longestGap ? `${c.longestGap.months} мес. (${esc(c.longestGap.from)} → ${esc(c.longestGap.to)})` : 'нет'}</td></tr></tbody></table>` : `<p>${c ? 'Копий главной страницы в архиве нет.' : 'Архив не ответил.'}</p>`}</div>
  </div>`;

  html += '<h3>Менялась ли тематика</h3>';
  if (h.ai) {
    html += `<p>${h.ai.changed ? 'Да, по оценке Gemini тематика менялась.' : 'Нет, по оценке Gemini тематика не менялась.'} ${esc(h.ai.comment || '')}</p>
    ${arr(h.ai.timeline).length ? `<div class="scroll"><table><thead><tr><th>Период</th><th>Тематика</th></tr></thead><tbody>${arr(h.ai.timeline).map((t) => `<tr><td>${esc(t.period)}</td><td>${esc(t.topic)}</td></tr>`).join('')}</tbody></table></div>` : ''}`;
  } else if (h.topicShift) {
    html += `<p>${h.topicShift.changed ? `Похоже, да: заголовки главной до и после ${day(h.topicShift.at)} не имеют общих слов.` : 'По заголовкам главной страницы смены тематики не видно.'} Это сравнение слов в заголовках; редизайн оно может принять за смену темы.</p>`;
  } else {
    html += '<p>Недостаточно копий в архиве, чтобы сравнить.</p>';
  }
  if (r.ai.errors.topics) html += aiError(r.ai.errors.topics);
  if (arr(h.samples).length) {
    html += `<h3>Как выглядела главная</h3><div class="scroll"><table><thead><tr><th>Дата копии</th><th>Заголовок</th><th>Язык</th><th class="num">Слов</th></tr></thead><tbody>
    ${h.samples.map((s) => `<tr><td>${day(s.date)}</td><td>${esc(s.title || '—')}${s.parked ? ' <span class="tag">заглушка</span>' : ''}<small>${esc(s.description)}</small></td><td>${esc(s.lang || '—')}</td><td class="num">${num(s.words)}</td></tr>`).join('')}</tbody></table></div>`;
  }
  return html;
}

function secContent(r) {
  const c = r.content;
  const q = r.ai.insights?.contentQuality;
  return `<p class="lead">В выборке ${c.sampled} ${plural(c.sampled, 'страница', 'страницы', 'страниц')}, из них материалов — ${c.contentPages}. Медианный объём материала ${num(c.articleWords.median)} слов (половина лежит между ${num(c.articleWords.p25)} и ${num(c.articleWords.p75)}), самый длинный — ${num(c.articleWords.max)}.</p>
  <h3>Типы страниц</h3>
  ${shareBars(c.typeMix.map((t) => ({ label: t.label, share: t.share, value: `${t.count} (${pct(t.share)})` })))}
  <h3>Качество по формальным признакам <span class="score"><b>${c.quality.score}</b>из 100</span></h3>
  ${checks(c.quality.signals)}
  <p class="note">Это эвристика по разметке страниц, а не оценка Google: она показывает, что конкурент делает и чего не делает.</p>
  ${q ? `<h3>Оценка Gemini <span class="score"><b>${esc(q.score)}</b>из 10</span></h3><div class="cols">
    <div><h3>Сильные стороны</h3>${list(q.strengths) || '<p>—</p>'}</div>
    <div><h3>Слабые стороны</h3>${list(q.weaknesses) || '<p>—</p>'}</div></div>` : ''}`;
}

function secPosting(r) {
  const p = r.posting;
  const known = `Дата публикации найдена у ${p.datedCount} ${plural(p.datedCount, 'материала', 'материалов', 'материалов')} (страницы, RSS, даты в адресах).`;
  let html = p.datedCount
    ? `<p class="lead">За год в среднем ${num(p.perMonth12)} в месяц, за последние три месяца — ${num(p.perMonth3)}: ${TREND[p.trend]}. Последняя публикация ${day(p.lastPublished)} (${num(p.daysSinceLast)} дн. назад).</p><p class="note">${known} Если сайт не показывает даты, реальный темп выше.</p>
      ${barChart({ caption: 'Публикации по месяцам, за 24 месяца', data: monthData(p.months, 'published'), color: 'var(--series-1)', unit: (n) => plural(n, 'публикация', 'публикации', 'публикаций') })}`
    : '<p class="lead">Даты публикаций не найдены: их нет ни на страницах, ни в RSS, ни в адресах.</p>';
  if (p.modifiedCount) {
    html += `<h3>Правки страниц по карте сайта</h3>
    ${p.lastmodReliable ? '' : '<p class="callout">Больше 60% дат lastmod приходятся на один день — карту сайта перегенерировали разом, по ней нельзя судить о реальных правках.</p>'}
    ${barChart({ caption: `Дата последнего изменения (lastmod), ${num(p.modifiedCount)} адресов`, data: monthData(p.months, 'modified'), color: 'var(--series-2)', unit: (n) => plural(n, 'страница', 'страницы', 'страниц') })}`;
  }
  return html;
}

function secChanges(r) {
  const d = r.diff;
  const years = arr(r.history.captures?.years);
  let html = '';
  if (d) {
    const delta = (s) => (s.before == null || s.after == null ? '—' : `${s.before} → ${s.after}`);
    html += `<p class="lead">С прошлого запуска (${day(d.prevDate)}, ${d.days} дн. назад): адресов было ${num(d.urls.before)}, стало ${num(d.urls.after)}; новых ${num(d.urls.addedCount)}, пропало ${num(d.urls.removedCount)}. Повторно скачано страниц: ${d.pages.compared}, из них изменилось: ${d.pages.changed.length}.</p>
    <div class="cols">
      <div><h3>Новые адреса</h3>${d.urls.added.length ? `<ul class="bullets">${d.urls.added.map((u) => `<li>${link(u, pathOf(u))}</li>`).join('')}</ul>` : '<p>Нет.</p>'}</div>
      <div><h3>Пропавшие адреса</h3>${d.urls.removed.length ? `<ul class="bullets">${d.urls.removed.map((u) => `<li>${esc(pathOf(u))}</li>`).join('')}</ul>` : '<p>Нет.</p>'}</div>
    </div>
    <h3>Изменённые страницы</h3>${d.pages.changed.length ? `<div class="scroll"><table><thead><tr><th>Страница</th><th>Что изменилось</th></tr></thead><tbody>${d.pages.changed.map((p) => `<tr><td>${link(p.url, pathOf(p.url))}</td><td>${esc(p.changes.join(', '))}</td></tr>`).join('')}</tbody></table></div>` : '<p>Изменений нет.</p>'}
    <h3>Функционал, разметка и оценки</h3>
    <table><tbody>
      <tr><th>Появился функционал</th><td>${esc(d.features.added.join(', ') || '—')}</td></tr>
      <tr><th>Исчез функционал</th><td>${esc(d.features.removed.join(', ') || '—')}</td></tr>
      <tr><th>Новые типы разметки</th><td>${esc(d.schemaTypes.added.join(', ') || '—')}</td></tr>
      <tr><th>Убранные типы разметки</th><td>${esc(d.schemaTypes.removed.join(', ') || '—')}</td></tr>
      <tr><th>Траст</th><td>${delta(d.scores.trust)}</td></tr>
      <tr><th>Качество контента</th><td>${delta(d.scores.quality)}</td></tr></tbody></table>`;
  } else {
    html += '<p class="lead">Это первый запуск по сайту. Запустите анализ ещё раз позже — здесь появится сравнение: новые и пропавшие страницы, правки текстов, изменения функционала и разметки.</p>';
  }
  if (years.length) {
    html += `<h3>Как часто менялась главная, по веб-архиву</h3>
    ${barChart({ caption: 'Разных версий главной страницы за год (не больше одной копии в месяц)', data: years.map((y) => ({ label: String(y.year), value: y.versions, axis: String(y.year) })), color: 'var(--series-3)', unit: (n) => plural(n, 'версия', 'версии', 'версий') })}`;
  }
  return html;
}

function secSchema(r) {
  const s = r.schema;
  const f = s.formats;
  return `<p class="lead">Структурированные данные есть на ${pct(s.coverage)} проверенных страниц.</p>
  <h3>Форматы</h3>
  ${shareBars([['JSON-LD', f.jsonld], ['Microdata', f.microdata], ['RDFa', f.rdfa], ['Open Graph', f.og], ['Twitter Cards', f.twitter]].map(([label, v]) => ({ label, share: v, value: pct(v) })))}
  <h3>Типы schema.org</h3>
  ${s.types.length ? `<div class="pill-list">${s.types.map((t) => `<span class="pill">${esc(t.type)} <small>${t.pages} стр.</small></span>`).join('')}</div>` : '<p>Не найдены.</p>'}
  ${s.byPageType.length ? `<h3>По типам страниц</h3><div class="scroll"><table><tbody>${s.byPageType.map((g) => `<tr><th>${esc(g.label)}</th><td>${g.types.map((t) => `${esc(t.type)} (${t.pages})`).join(', ')}</td></tr>`).join('')}</tbody></table></div>` : ''}
  <h3>Чего не хватает</h3>
  ${s.missing.length ? `<ul class="bullets">${s.missing.map((m) => `<li><b>${esc(m.type)}</b> — ${esc(m.why)}</li>`).join('')}</ul>` : '<p>Базовые типы на месте.</p>'}`;
}

function secFeatures(r) {
  const f = r.features;
  const present = f.features.filter((x) => x.present);
  const absent = f.features.filter((x) => !x.present);
  return `<div class="cols">
    <div><h3>Есть на сайте</h3><ul class="checks">${present.map((x) => `<li class="yes"><span class="mark" aria-hidden="true">✓</span><span class="what">${esc(x.label)}</span><small>на ${pct(x.share)} страниц</small></li>`).join('') || '<li>Ничего не найдено</li>'}</ul></div>
    <div><h3>Не найдено</h3><ul class="checks">${absent.map((x) => `<li class="no"><span class="mark" aria-hidden="true">✕</span><span class="what">${esc(x.label)}</span></li>`).join('')}</ul></div>
  </div>
  <h3>Технологии</h3>
  ${f.tech.length ? `<div class="pill-list">${f.tech.map((t) => `<span class="pill">${esc(t.label)}</span>`).join('')}</div>` : '<p>Не определены.</p>'}
  ${f.generator ? `<p class="note">Сайт сообщает о себе: ${esc(f.generator)}</p>` : ''}
  <p class="note">Функции ищутся в исходном HTML. То, что сайт дорисовывает скриптами после загрузки, может не попасть в список.</p>`;
}

function secTrust(r) {
  const t = r.trust;
  return `<h3>Сигналы доверия <span class="score"><b>${t.score}</b>из 100</span></h3>${checks(t.signals)}
  <p class="note">Учитывается только то, что видно на самом сайте. Ссылочный профиль и поведенческие данные сюда не входят.</p>`;
}

function secUsp(r) {
  const i = r.ai.insights;
  if (!i) return r.ai.errors.insights ? aiError(r.ai.errors.insights) : needKey('УТП и признаки личного опыта определяет Gemini по текстам страниц.');
  const ue = i.uniqueExperience || {};
  return `<p class="lead">${esc([i.siteType, i.niche].filter(Boolean).join(': '))}${i.audience ? `. Аудитория: ${esc(i.audience)}` : ''}.</p>
  <div class="cols">
    <div><h3>УТП</h3>${list(i.usp) || '<p>Явных отличий не найдено.</p>'}</div>
    <div><h3>Уникальный опыт <span class="score"><b>${esc(ue.score ?? '—')}</b>из 10</span></h3><p>${esc(ue.summary || '')}</p>
    ${arr(ue.evidence).length ? `<ul class="bullets" style="margin-top:10px">${arr(ue.evidence).map((e) => `<li class="quote">${esc(e)}</li>`).join('')}</ul>` : ''}</div>
  </div>`;
}

function secPatterns(r) {
  const p = r.patterns;
  const ai = arr(r.ai.insights?.patterns);
  return `${ai.length ? `<h3>Приёмы подачи, по оценке Gemini</h3>${list(ai)}` : ''}
  <h3>Шаблоны title</h3>
  ${p.titleTemplates.length ? `<ul class="bullets">${p.titleTemplates.map((t) => `<li>${esc(t.pattern)} — на ${pct(t.share)} страниц</li>`).join('')}</ul>` : '<p>Единого шаблона нет.</p>'}
  <p class="note">Средняя длина title — ${p.titleLength} символов.</p>
  <h3>Повторяющиеся подзаголовки в статьях</h3>
  ${p.recurringH2.length ? `<ul class="bullets">${p.recurringH2.map((h) => `<li>«${esc(h.text)}» — в ${pct(h.share)} статей</li>`).join('')}</ul>` : '<p>Типовых блоков не найдено.</p>'}
  <h3>Разделы сайта по адресам</h3>
  ${shareBars(p.sections.map((s) => ({ label: s.section, share: s.share, value: `${num(s.count)} (${pct(s.share)})` })))}
  <p class="note">Вложенность адресов: в среднем ${p.depth.avg}, максимум ${p.depth.max}. Дата в адресе — у ${pct(p.datedUrlShare)}. Слэш в конце — у ${pct(p.trailingSlashShare)}.</p>`;
}

function secGoogle(r) {
  const g = r.ai.googleSays;
  if (!g) return r.ai.errors.googleSays ? aiError(r.ai.errors.googleSays) : needKey('Этот раздел собирает Gemini через поиск Google.');
  return `${prose(g.text)}${sources(g.sources)}
  ${arr(g.queries).length ? `<p class="note">Что искал Gemini: ${esc(g.queries.join('; '))}</p>` : ''}`;
}

function secSerp(r) {
  const s = r.serp;
  if (!s.provider) return `<p class="callout">${esc(s.note || 'Выдача не проверялась.')}</p>`;
  const intro = s.approximate
    ? '<p class="callout">Данные получены через поиск Gemini: это сайты, которые он увидел в Google по запросу, без точных позиций. Для реальных позиций добавьте <code>SERPER_API_KEY</code> в <code>.env</code>.</p>'
    : '<p class="note">Реальная выдача Google через Serper, первые 10 результатов.</p>';
  const blocks = arr(s.queries).map((q) => {
    const status = s.approximate
      ? (q.targetVisible ? `<span class="win">сайт виден в результатах</span>` : 'сайт в результатах не замечен')
      : (q.position ? `<span class="win">позиция ${esc(q.position)}</span>` : 'нет в первой десятке');
    return `<h3>«${esc(q.query)}» — ${status}</h3><div class="scroll"><table><tbody>${arr(q.results).map((x, i) => `
      <tr><td class="num">${esc(x.position ?? i + 1)}</td><td>${esc(x.domain)}<small>${esc(x.title)}</small></td></tr>`).join('')}</tbody></table></div>`;
  }).join('');
  return `${intro}${blocks || (s.note ? prose(s.note) : '<p>Результатов нет.</p>')}${sources(s.sources)}`;
}

function secCompetitors(r) {
  const c = r.ai.competitors;
  if (!c) return r.ai.errors.competitors ? aiError(r.ai.errors.competitors) : needKey('Конкурентов подбирает Gemini через поиск Google.');
  const rows = arr(c.list);
  return `${rows.length ? `<div class="scroll"><table><thead><tr><th>Сайт</th><th>Почему конкурент</th><th>Чем силён</th></tr></thead><tbody>${rows.map((x) => `
    <tr><td><b>${esc(x.domain)}</b><small>${esc(x.name)}</small></td><td>${esc(x.why)}</td><td>${esc(x.strengths)}</td></tr>`).join('')}</tbody></table></div>
    <p class="note">Любой домен из списка можно вставить в форму сверху и разобрать так же.</p>` : prose(c.text) || '<p>Gemini не назвал конкурентов.</p>'}${sources(c.sources)}`;
}

function secCompare(r) {
  if (r.ours?.error) return `<p class="callout error">Наш сайт проверить не удалось: ${esc(r.ours.error)}</p>`;
  const cell = (v, win) => `<td class="num ${win ? 'win' : ''}">${num(v)}${win ? ' ✓' : ''}</td>`;
  return `<div class="scroll"><table><thead><tr><th>Показатель</th><th class="num">${esc(r.domain)}</th><th class="num">${esc(r.ours.domain)}</th></tr></thead><tbody>
  ${arr(r.comparison).map((c) => `<tr><td>${esc(c.label)}</td>${cell(c.theirs, c.better === 'theirs')}${cell(c.ours, c.better === 'ours')}</tr>`).join('')}</tbody></table></div>
  <p class="note">Галочкой отмечен тот, у кого показатель выше. У нашего сайта скачано ${r.ours.pages} ${plural(r.ours.pages, 'страница', 'страницы', 'страниц')}.</p>`;
}

function secPages(r) {
  const types = Object.fromEntries(r.content.typeMix.map((t) => [t.type, t.label]));
  const errs = arr(r.site.errors);
  return `<div class="scroll"><table><thead><tr><th>Страница</th><th>Тип</th><th class="num">Слов</th><th class="num">H2</th><th>Разметка</th><th>Опубликована</th></tr></thead><tbody>
  ${r.pages.map((p) => `<tr><td>${link(p.url, p.title || pathOf(p.url))}<small>${esc(pathOf(p.url))}</small></td><td>${esc(types[p.type] || p.type)}</td><td class="num">${num(p.words)}</td><td class="num">${p.h2.length}</td>
    <td>${esc([...new Set([...p.schema.jsonld, ...p.schema.microdata, ...p.schema.rdfa])].slice(0, 5).join(', ') || '—')}</td><td>${p.published ? esc(new Date(p.published).toLocaleDateString('ru-RU')) : '—'}</td></tr>`).join('')}</tbody></table></div>
  <p class="note">robots.txt ${r.site.robots.found ? 'найден' : 'не найден'}; карта сайта ${r.site.sitemap.found ? `найдена (${r.site.sitemap.files} ${plural(r.site.sitemap.files, 'файл', 'файла', 'файлов')}, ${num(r.site.sitemap.urlCount)} адресов${r.site.sitemap.truncated ? ', прочитана не полностью' : ''})` : 'не найдена — страницы собраны по ссылкам'}; RSS ${r.site.feeds.length ? 'найден' : 'не найден'}.</p>
  ${errs.length ? `<details class="table"><summary>Не удалось скачать: ${errs.length}</summary><ul class="bullets">${errs.map((e) => `<li>${esc(pathOf(e.url))} — ${esc(e.error)}</li>`).join('')}</ul></details>` : ''}`;
}

const SECTIONS = [
  ['better', 'Что можем сделать лучше', secBetter],
  ['compare', 'Сравнение с нашим сайтом', secCompare, (r) => r.ours],
  ['history', 'Возраст домена, дроп или новорег', secHistory],
  ['content', 'Контент: тип, объём, качество', secContent],
  ['posting', 'Динамика постинга', secPosting],
  ['changes', 'Динамика изменений', secChanges],
  ['schema', 'Микроразметка', secSchema],
  ['features', 'Функционал и технологии', secFeatures],
  ['trust', 'Траст', secTrust],
  ['usp', 'УТП и уникальный опыт', secUsp],
  ['patterns', 'Паттерны', secPatterns],
  ['google', 'Что говорит о сайте Google', secGoogle],
  ['serp', 'Выдача', secSerp],
  ['competitors', 'Конкуренты по Gemini', secCompetitors],
  ['pages', 'Проверенные страницы', secPages],
];

function renderReport(r) {
  const shown = SECTIONS.filter(([, , , when]) => !when || when(r));
  $('#main').innerHTML = hero(r) + shown.map(([id, title, fn]) => {
    let body;
    try {
      body = fn(r);
    } catch (err) {
      body = `<p class="callout error">Раздел не удалось показать: ${esc(err.message)}</p>`;
    }
    return `<section class="sec" id="${id}"><h2>${esc(title)}</h2>${body}</section>`;
  }).join('');
  $('#toc').innerHTML = `<h2 class="rail-h">Разделы</h2><ol>${shown.map(([id, title]) => `<li><a href="#${id}">${esc(title)}</a></li>`).join('')}</ol>`;
  document.title = `${r.domain} — анализ конкурентов`;
}

// ---------- Состояния страницы ----------

function renderIntro() {
  $('#toc').innerHTML = '';
  $('#main').innerHTML = `<div class="intro">
  <h1>Введите адрес сайта конкурента</h1>
  <p>Инструмент скачает выборку страниц, карту сайта и RSS, поднимет историю домена и соберёт отчёт. Один запуск занимает от одной до нескольких минут.</p>
  <ul class="bullets">
    <li>Контент: типы страниц, объём, формальные признаки качества</li>
    <li>Динамика постинга и изменения между запусками</li>
    <li>Микроразметка, функционал, технологии, сигналы траста</li>
    <li>Возраст домена, дроп или новорег, менялась ли тематика</li>
    <li>С ключом Gemini: УТП, уникальный опыт, что говорит Google, конкуренты, выдача, план «что сделать лучше»</li>
  </ul></div>`;
}

const ICON = { wait: '○', run: '◐', done: '✓', skip: '–', error: '✕' };
const STATE = { wait: 'ожидает', run: 'выполняется', done: 'готово', skip: 'пропущено', error: 'ошибка' };
function renderProgress(job, target) {
  $('#toc').innerHTML = '';
  $('#main').innerHTML = `<div class="intro"><h1>Анализирую ${esc(target)}</h1>
  <ol class="steps">${job.steps.map((s) => `<li class="${s.state}"><span class="ico" aria-hidden="true">${ICON[s.state]}</span><span>${esc(s.label)} <span class="sr">— ${STATE[s.state]}</span></span>${s.note ? `<small>${esc(s.note)}</small>` : ''}</li>`).join('')}</ol></div>`;
}

function renderHistory() {
  $('#runs').innerHTML = state.reports.length
    ? state.reports.map((r) => `<li><a href="#r=${encodeURIComponent(r.id)}" ${state.current === r.id ? 'aria-current="true"' : ''}>${esc(r.domain)}<small>${esc(dayTime(r.createdAt))}</small></a></li>`).join('')
    : '<li class="empty">Пока пусто</li>';
}

async function openReport(id) {
  try {
    const report = await api(`/api/reports/${encodeURIComponent(id)}`);
    state.current = id;
    renderReport(report);
    renderHistory();
    $('#url').value = report.input.url;
    $('#ourUrl').value = report.input.ourUrl || '';
  } catch (err) {
    $('#main').innerHTML = `<p class="callout error">${esc(err.message)}</p>`;
  }
}

async function run(form) {
  const body = Object.fromEntries(new FormData(form));
  const button = $('#go');
  button.disabled = true;
  try {
    const { jobId } = await api('/api/analyze', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    for (;;) {
      const job = await api(`/api/jobs/${jobId}`);
      if (job.status === 'done') {
        state.reports = await api('/api/reports');
        location.hash = `r=${encodeURIComponent(job.reportId)}`;
        break;
      }
      if (job.status === 'error') throw new Error(job.error);
      renderProgress(job, body.url);
      await new Promise((r) => setTimeout(r, 700));
    }
  } catch (err) {
    $('#toc').innerHTML = '';
    $('#main').innerHTML = `<div class="intro"><h1>Анализ не выполнен</h1><p class="callout error">${esc(err.message)}</p><p>Проверьте адрес и доступность сайта, затем запустите снова.</p></div>`;
  } finally {
    button.disabled = false;
  }
}

function route() {
  const id = new URLSearchParams(location.hash.slice(1)).get('r');
  if (id) return openReport(id);
  if (!location.hash.slice(1)) {
    state.current = null;
    renderIntro();
    renderHistory();
  }
  return null;
}

// Подсказка графика следует за курсором.
const tip = $('#tip');
document.addEventListener('mousemove', (e) => {
  const g = e.target.closest?.('[data-tip]');
  if (!g) {
    tip.hidden = true;
    return;
  }
  tip.textContent = g.dataset.tip;
  tip.hidden = false;
  const w = tip.offsetWidth;
  tip.style.left = `${Math.min(window.innerWidth - w - 8, Math.max(8, e.clientX - w / 2))}px`;
  tip.style.top = `${e.clientY - 36}px`;
});

$('#form').addEventListener('submit', (e) => {
  e.preventDefault();
  run(e.target);
});
window.addEventListener('hashchange', route);

(async function init() {
  try {
    [state.config, state.reports] = await Promise.all([api('/api/config'), api('/api/reports')]);
    $('#maxPages').placeholder = state.config.maxPages;
    const k = state.config;
    $('#keys').innerHTML = k.gemini
      ? `Gemini подключён (${esc(k.model)}). Выдача: ${k.serper ? 'реальные позиции через Serper' : 'через поиск Gemini, без точных позиций'}.`
      : 'Ключ Gemini не задан — работают разделы без ИИ. Чтобы включить остальные, добавьте <code>GEMINI_API_KEY</code> в файл <code>.env</code> и перезапустите сервер.'
    if (k.proxies) $('#keys').innerHTML += ` Запросы идут через прокси (${k.proxies}).`;
  } catch (err) {
    $('#keys').textContent = `Сервер не отвечает: ${err.message}`;
  }
  route();
})();
