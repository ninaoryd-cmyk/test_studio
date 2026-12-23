import { hostOf } from './util.js';
import { request } from './http.js';

// Реальная выдача Google через Serper.dev: топ-10 и позиция анализируемого сайта.
export async function serperSearch(query, { config, geo, lang, siteHost }) {
  const res = await request(`${config.serperBase}/search`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-api-key': config.serperKey },
    body: JSON.stringify({ q: query, num: 10, ...(geo ? { gl: geo } : {}), ...(lang ? { hl: lang } : {}) }),
    signal: AbortSignal.timeout(config.timeoutMs),
  });
  if (!res.ok) throw new Error(`Serper ${res.status}: ${(await res.text()).slice(0, 200)}`);
  const body = await res.json();
  const results = (body.organic || []).slice(0, 10).map((r, i) => ({ position: r.position ?? i + 1, domain: hostOf(r.link), title: r.title || '', url: r.link }));
  const own = results.find((r) => r.domain === siteHost || r.domain.endsWith('.' + siteHost));
  return { query, results, position: own ? own.position : null };
}
