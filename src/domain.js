import { toIso, daysBetween } from './util.js';

// ---------- Регистрационные данные ----------

export function parseRdap(json) {
  const event = (action) => toIso((json?.events || []).find((e) => e.eventAction === action)?.eventDate);
  const registrarEntity = (json?.entities || []).find((e) => (e.roles || []).includes('registrar'));
  const fn = (registrarEntity?.vcardArray?.[1] || []).find((f) => f[0] === 'fn');
  return {
    created: event('registration'),
    expires: event('expiration'),
    updated: event('last changed'),
    registrar: fn?.[3] || registrarEntity?.handle || '',
    statuses: json?.status || [],
  };
}

export function parseWhois(text) {
  const field = (...names) => {
    for (const name of names) {
      const m = String(text || '').match(new RegExp(`^\\s*${name}\\s*:\\s*(.+)$`, 'im'));
      if (m) return m[1].trim();
    }
    return '';
  };
  return {
    created: toIso(field('Creation Date', 'created', 'Registered on', 'Registration Time', 'Domain Registration Date', 'registered')),
    expires: toIso(field('Registry Expiry Date', 'Registrar Registration Expiration Date', 'paid-till', 'Expiry Date', 'Expiration Time', 'expires')),
    updated: toIso(field('Updated Date', 'Last Modified', 'last-modified', 'changed')),
    registrar: field('Registrar', 'registrar', 'Sponsoring Registrar'),
    statuses: [],
  };
}

// ---------- Веб-архив ----------

const tsToIso = (ts) => `${ts.slice(0, 4)}-${ts.slice(4, 6)}-${ts.slice(6, 8)}T${ts.slice(8, 10) || '00'}:${ts.slice(10, 12) || '00'}:${ts.slice(12, 14) || '00'}.000Z`;
const monthIndex = (ym) => Number(ym.slice(0, 4)) * 12 + Number(ym.slice(5, 7)) - 1;

// rows — копии главной из CDX, не более одной на месяц: [{ timestamp, digest }].
export function summarizeCaptures(rows) {
  const sorted = [...rows].sort((a, b) => a.timestamp.localeCompare(b.timestamp));
  if (!sorted.length) return { first: null, last: null, months: 0, years: [], longestGap: null, timestamps: [] };
  const byYear = new Map();
  let longestGap = null;
  let prevMonth = null;
  for (const row of sorted) {
    const iso = tsToIso(row.timestamp);
    const ym = iso.slice(0, 7);
    const year = Number(ym.slice(0, 4));
    const y = byYear.get(year) || { year, monthSet: new Set(), digests: new Set() };
    y.monthSet.add(ym);
    y.digests.add(row.digest);
    byYear.set(year, y);
    if (prevMonth && prevMonth !== ym) {
      const gap = monthIndex(ym) - monthIndex(prevMonth) - 1;
      if (gap >= 1 && (!longestGap || gap > longestGap.months)) longestGap = { from: prevMonth, to: ym, months: gap };
    }
    prevMonth = ym;
  }
  const years = [...byYear.values()].map((y) => ({ year: y.year, months: y.monthSet.size, versions: y.digests.size }));
  return {
    first: tsToIso(sorted[0].timestamp),
    last: tsToIso(sorted.at(-1).timestamp),
    months: years.reduce((s, y) => s + y.months, 0),
    years,
    longestGap,
    timestamps: sorted.map((r) => r.timestamp),
  };
}

// Какие копии скачать для сравнения тематики: первая, последняя и равномерно между ними.
export function pickSampleTimestamps(timestamps, max = 7) {
  if (timestamps.length <= max) return [...timestamps];
  const out = new Set();
  for (let i = 0; i < max; i++) out.add(timestamps[Math.round((i * (timestamps.length - 1)) / (max - 1))]);
  return [...out];
}

// ---------- Тематика ----------

const STOP = new Set(['для', 'или', 'как', 'что', 'это', 'при', 'под', 'над', 'без', 'the', 'and', 'for', 'with', 'you', 'your', 'from', 'сайт', 'official', 'официальный', 'главная', 'home', 'www', 'com']);
const stems = (text) => new Set((String(text || '').toLowerCase().match(/[\p{L}\p{N}]{3,}/gu) || []).filter((w) => !STOP.has(w)).map((w) => w.slice(0, 6)));

export function titleSimilarity(a, b) {
  const A = stems(a);
  const B = stems(b);
  if (!A.size || !B.size) return 0;
  const common = [...A].filter((x) => B.has(x)).length;
  return Math.round((common / (A.size + B.size - common)) * 100) / 100;
}

export function isParked(text) {
  return /(domain|домен)[^.|]{0,40}(for sale|продаётся|продается|expired|parked)|buy this domain|this domain (is|may be) for sale|domain parking|sedoparking|hugedomains|срок регистрации домена ист[её]к|регистрация домена (закончилась|истекла)|domain has expired|купить (этот )?домен/i.test(String(text || ''));
}

function topicShift(samples) {
  const usable = samples.filter((s) => !s.parked && stems(`${s.title} ${s.description}`).size >= 2);
  if (usable.length < 2) return null;
  let worst = null;
  for (let i = 1; i < usable.length; i++) {
    const sim = titleSimilarity(`${usable[i - 1].title} ${usable[i - 1].description}`, `${usable[i].title} ${usable[i].description}`);
    if (!worst || sim < worst.similarity) worst = { similarity: sim, at: usable[i].date, from: usable[i - 1].title, to: usable[i].title };
  }
  return { changed: worst.similarity < 0.1, ...worst };
}

// ---------- Вердикт: дроп / новорег / старый домен ----------

const LABELS = {
  drop: 'Дроп — домен перерегистрирован',
  'probable-drop': 'Вероятно дроп или смена владельца',
  newreg: 'Новорег',
  aged: 'Старый домен, признаков дропа не найдено',
  unknown: 'Недостаточно данных',
};
const day = (iso) => iso.slice(0, 10);

export function classifyHistory({ whois, captures, samples = [], now = new Date().toISOString() }) {
  const created = whois?.created || null;
  const first = captures?.first || null;
  const shift = topicShift(samples);
  const ageYears = created ? Math.round((daysBetween(created, now) / 365.25) * 10) / 10 : null;
  const evidence = [];
  const result = (verdict, confidence) => ({ verdict, label: LABELS[verdict], confidence, ageYears, created, firstCapture: first, topicShift: shift, evidence });

  if (!created && !first) {
    evidence.push('Нет ни даты регистрации, ни копий в веб-архиве.');
    return result('unknown', 'low');
  }
  if (created) evidence.push(`Текущая регистрация домена: ${day(created)}.`);
  else evidence.push('Дату регистрации получить не удалось — вывод только по веб-архиву.');
  if (first) evidence.push(`Первая копия в веб-архиве: ${day(first)}, копии есть за ${captures.months} мес.`);
  if (shift?.changed) evidence.push(`Тематика главной изменилась к ${day(shift.at)}: «${shift.from}» → «${shift.to}».`);

  if (created && first && daysBetween(first, created) > 60) {
    evidence.push('Сайт на этом домене существовал до нынешней регистрации — домен освобождался и был зарегистрирован заново.');
    return result('drop', 'high');
  }

  const parkedIdx = samples.findIndex((s) => s.parked);
  const parkedThenSite = parkedIdx >= 0 && samples.slice(parkedIdx + 1).some((s) => !s.parked);
  const gap = captures?.longestGap;
  const soldNote = () => {
    if (created) evidence.push('Дата регистрации старше этих событий: из реестра домен не удалялся, но мог быть продан.');
  };
  if (parkedThenSite) {
    evidence.push(`В ${day(samples[parkedIdx].date)} на домене была заглушка о продаже или истёкшей регистрации, позже появился сайт.`);
    soldNote();
    return result('probable-drop', 'medium');
  }
  if (gap && gap.months >= 12 && shift?.changed) {
    evidence.push(`В архиве разрыв ${gap.months} мес. (${gap.from} → ${gap.to}), после него тематика другая.`);
    soldNote();
    return result('probable-drop', 'medium');
  }
  if (gap && gap.months >= 36) {
    evidence.push(`В архиве разрыв ${gap.months} мес. (${gap.from} → ${gap.to}) — сайт мог не работать.`);
    soldNote();
    return result('probable-drop', 'low');
  }

  if (created && daysBetween(created, now) <= 365) {
    evidence.push('Домену меньше года, более ранней истории нет.');
    return result('newreg', 'high');
  }
  if (!created && daysBetween(first, now) <= 365) {
    evidence.push('Первая копия в архиве появилась меньше года назад.');
    return result('newreg', 'low');
  }
  if (!captures) {
    evidence.push('Веб-архив недоступен: была ли смена владельца или тематики за это время, проверить не удалось.');
    return result('aged', 'low');
  }
  evidence.push('Разрывов в истории и смены владельца не видно.');
  return result('aged', created ? 'medium' : 'low');
}
