import { gunzipSync } from 'node:zlib';

// Текст ответа в правильной кодировке: заголовок → meta/XML-объявление → UTF-8.
// На старых сайтах рунета до сих пор встречается windows-1251.
export function decodeBody(buf, contentType = '') {
  const head = buf.subarray(0, 2048).toString('latin1');
  const charset = String(contentType).match(/charset=["']?([\w-]+)/i)?.[1]
    || head.match(/<meta[^>]+charset=["']?\s*([\w-]+)/i)?.[1]
    || head.match(/<\?xml[^>]+encoding=["']([\w-]+)/i)?.[1]
    || 'utf-8';
  try {
    return new TextDecoder(charset).decode(buf);
  } catch {
    return buf.toString('utf8');
  }
}

const BLOCKED = { 401: true, 403: true, 429: true, 503: true };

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
      text: decodeBody(buf, res.headers.get('content-type') || ''),
      error: res.ok ? null : `HTTP ${res.status}${BLOCKED[res.status] ? ' — сайт, вероятно, блокирует автоматические запросы' : ''}`,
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
