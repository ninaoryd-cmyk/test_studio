// Общие мелочи: даты, статистика, нормализация адресов.

export function toIso(value) {
  if (!value) return null;
  const d = new Date(String(value).trim());
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

export function median(nums) {
  return quantile(nums, 0.5);
}

export function quantile(nums, q) {
  if (!nums.length) return 0;
  const s = [...nums].sort((a, b) => a - b);
  const pos = (s.length - 1) * q;
  const lo = Math.floor(pos);
  const hi = Math.ceil(pos);
  return Math.round(s[lo] + (s[hi] - s[lo]) * (pos - lo));
}

export function share(part, total) {
  return total ? Math.round((part / total) * 100) / 100 : 0;
}

export function countBy(items, keyFn) {
  const m = new Map();
  for (const it of items) {
    const k = keyFn(it);
    if (k == null) continue;
    m.set(k, (m.get(k) || 0) + 1);
  }
  return m;
}

// Адрес без якоря и без хвостового слэша у непустого пути — чтобы сравнивать страницы.
export function normalizeUrl(href, base) {
  try {
    const u = new URL(href, base);
    if (!/^https?:$/.test(u.protocol)) return null;
    u.hash = '';
    return u.toString();
  } catch {
    return null;
  }
}

export function hostOf(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, '').toLowerCase();
  } catch {
    return '';
  }
}

export function sameSite(url, siteHost) {
  const h = hostOf(url);
  return h === siteHost || h.endsWith('.' + siteHost);
}

export function words(text) {
  return text.match(/[\p{L}\p{N}][\p{L}\p{N}'’-]*/gu) || [];
}

export function monthKey(iso) {
  return iso.slice(0, 7);
}

export function daysBetween(aIso, bIso) {
  return Math.round((new Date(bIso) - new Date(aIso)) / 86400000);
}

const segments = (url) => {
  try {
    return new URL(url).pathname.split('/').filter(Boolean);
  } catch {
    return [];
  }
};

// Функция «адрес → раздел». Обычно раздел — первый сегмент пути, но если почти все
// адреса лежат под языковым префиксом (/en/, /ru/, /en-us/), раздел — два сегмента.
export function sectionOf(urls) {
  const first = countBy(urls.map(segments).filter((s) => s.length), (s) => s[0]);
  const [top, n] = [...first.entries()].sort((a, b) => b[1] - a[1])[0] || ['', 0];
  const prefix = /^[a-z]{2}(-[a-z]{2,4})?$/i.test(top) && n / urls.length > 0.8 ? top : null;
  return (url) => {
    const s = segments(url);
    if (!s.length) return '/';
    return prefix && s[0] === prefix && s.length > 1 ? `/${s[0]}/${s[1]}/` : `/${s[0]}/`;
  };
}

// «5 лет», «2 года», «17,2 года» — дробные числа всегда требуют «года».
export function yearsText(n) {
  const a = Math.abs(n) % 100;
  const b = a % 10;
  const word = !Number.isInteger(n) ? 'года' : a > 10 && a < 20 ? 'лет' : b === 1 ? 'год' : b >= 2 && b <= 4 ? 'года' : 'лет';
  return `${String(n).replace('.', ',')} ${word}`;
}
