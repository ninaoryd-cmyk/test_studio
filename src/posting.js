import { countBy, monthKey, daysBetween } from './util.js';

// Дата публикации из адреса вида /2026/03/ или /2026/03/12/.
export function dateFromUrl(url) {
  let path;
  try {
    path = new URL(url).pathname;
  } catch {
    return null;
  }
  const m = path.match(/\/((?:19|20)\d{2})\/(\d{2})(?:\/(\d{2}))?\//);
  if (!m) return null;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3] || 1)];
  if (mo < 1 || mo > 12 || d < 1 || d > 31) return null;
  return new Date(Date.UTC(y, mo - 1, d)).toISOString();
}

function lastMonths(nowIso, count) {
  const now = new Date(nowIso);
  const out = [];
  for (let i = count - 1; i >= 0; i--) {
    out.push(new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1)).toISOString().slice(0, 7));
  }
  return out;
}

// Частота публикаций по месяцам. published — даты выхода материалов,
// modified — lastmod из карты сайта (это правки, а не публикации).
export function postingDynamics({ published, modified }, nowIso = new Date().toISOString(), monthsBack = 24) {
  const seen = new Set();
  const pub = published.filter((x) => x.date && x.date <= nowIso && !seen.has(x.url) && seen.add(x.url));
  const mod = modified.filter((x) => x.date && x.date <= nowIso);
  const pubByMonth = countBy(pub, (x) => monthKey(x.date));
  const modByMonth = countBy(mod, (x) => monthKey(x.date));
  const months = lastMonths(nowIso, monthsBack).map((month) => ({
    month,
    published: pubByMonth.get(month) || 0,
    modified: modByMonth.get(month) || 0,
  }));

  const dates = pub.map((x) => x.date).sort();
  const lastPublished = dates.at(-1) || null;
  const daysSinceLast = lastPublished ? daysBetween(lastPublished, nowIso) : null;
  const sum = (slice) => slice.reduce((s, m) => s + m.published, 0);
  const recent = sum(months.slice(-6));
  const previous = sum(months.slice(-12, -6));

  let trend = 'unknown';
  if (pub.length >= 4) {
    if (daysSinceLast > 120) trend = 'stopped';
    else if (previous === 0) trend = recent > 0 ? 'growing' : 'unknown';
    else if (recent / previous > 1.3) trend = 'growing';
    else if (recent / previous < 0.7) trend = 'declining';
    else trend = 'stable';
  }

  // Если больше 60% lastmod приходится на один день — карту перегенерировали разом, верить ей нельзя.
  let lastmodReliable = true;
  if (mod.length >= 10) {
    const byDay = countBy(mod, (x) => x.date.slice(0, 10));
    lastmodReliable = Math.max(...byDay.values()) / mod.length <= 0.6;
  }

  return {
    months,
    datedCount: pub.length,
    modifiedCount: mod.length,
    firstPublished: dates[0] || null,
    lastPublished,
    daysSinceLast,
    perMonth3: Math.round((sum(months.slice(-3)) / 3) * 10) / 10,
    perMonth12: Math.round((sum(months.slice(-12)) / 12) * 10) / 10,
    trend,
    lastmodReliable,
  };
}
