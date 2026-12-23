import { gunzipSync } from 'node:zlib';

// GET, который никогда не бросает исключение: ошибки возвращаются в поле error.
export async function fetchText(url, { timeoutMs = 15000, userAgent = '', maxBytes = 8_000_000, headers = {} } = {}) {
  try {
    const res = await fetch(url, {
      redirect: 'follow',
      signal: AbortSignal.timeout(timeoutMs),
      headers: { 'user-agent': userAgent, accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8', ...headers },
    });
    let buf = Buffer.from(await res.arrayBuffer());
    if (buf.length > maxBytes) buf = buf.subarray(0, maxBytes);
    // Карты сайта часто лежат как .xml.gz без Content-Encoding.
    if (buf[0] === 0x1f && buf[1] === 0x8b) {
      try {
        buf = gunzipSync(buf);
      } catch {
        // не gzip — оставляем как есть
      }
    }
    return {
      ok: res.ok,
      status: res.status,
      url: res.url || url,
      headers: Object.fromEntries(res.headers.entries()),
      text: buf.toString('utf8'),
      error: res.ok ? null : `HTTP ${res.status}`,
    };
  } catch (err) {
    const reason = err?.name === 'TimeoutError' ? `нет ответа за ${Math.round(timeoutMs / 1000)} с` : (err?.cause?.code || err?.cause?.message || err?.message || 'ошибка сети');
    return { ok: false, status: 0, url, headers: {}, text: '', error: String(reason) };
  }
}

// Параллельная обработка списка с ограничением числа одновременных задач.
export async function pool(items, limit, worker) {
  const results = new Array(items.length);
  let next = 0;
  const run = async () => {
    while (next < items.length) {
      const i = next++;
      results[i] = await worker(items[i], i);
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, run));
  return results;
}
