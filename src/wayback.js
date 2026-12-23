import { fetchText, pool } from './http.js';
import { analyzePage } from './page.js';
import { isParked } from './domain.js';

// Копии главной страницы из веб-архива, не чаще одной в месяц. null — архив не ответил.
export async function fetchCaptures(host, config) {
  const q = new URLSearchParams({ url: host, output: 'json', fl: 'timestamp,digest,statuscode', filter: 'statuscode:200', collapse: 'timestamp:6', limit: '5000' });
  const res = await fetchText(`${config.waybackBase}/cdx/search/cdx?${q}`, { timeoutMs: Math.max(config.timeoutMs, 30000), userAgent: config.userAgent });
  if (!res.ok) return null;
  try {
    const rows = JSON.parse(res.text || '[]');
    return rows.slice(1).map(([timestamp, digest]) => ({ timestamp, digest })).filter((r) => /^\d{14}$/.test(r.timestamp));
  } catch {
    return null;
  }
}

// Как выглядела главная в заданные моменты: заголовок, описание, язык, признак парковки.
export async function fetchSamples(host, timestamps, config) {
  const samples = await pool(timestamps, 2, async (ts) => {
    const res = await fetchText(`${config.waybackBase}/web/${ts}id_/http://${host}/`, { timeoutMs: Math.max(config.timeoutMs, 30000), userAgent: config.userAgent });
    if (!res.ok) return null;
    let page;
    try {
      page = analyzePage(res.text, `http://${host}/`);
    } catch {
      return null;
    }
    return {
      date: `${ts.slice(0, 4)}-${ts.slice(4, 6)}-${ts.slice(6, 8)}T00:00:00.000Z`,
      title: page.title || page.h1[0] || '',
      description: page.description,
      lang: page.lang,
      words: page.words,
      parked: isParked(`${page.title} ${page.textSample.slice(0, 600)}`),
    };
  });
  return samples.filter(Boolean);
}
