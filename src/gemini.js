// Минимальный клиент Gemini API (REST generateContent), без SDK.
import { request } from './http.js';

export function extractJson(text) {
  const s = String(text || '').trim();
  if (!s) return null;
  const candidates = [s];
  const fenced = s.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced) candidates.push(fenced[1].trim());
  for (const [open, close] of [['{', '}'], ['[', ']']]) {
    const a = s.indexOf(open);
    const b = s.lastIndexOf(close);
    if (a >= 0 && b > a) candidates.push(s.slice(a, b + 1));
  }
  // Пробуем от более узких вариантов к более широким; из пары «объект/массив» берём тот, что начинается раньше.
  candidates.sort((x, y) => s.indexOf(x) - s.indexOf(y));
  for (const c of candidates) {
    try {
      const parsed = JSON.parse(c);
      if (parsed && typeof parsed === 'object') return parsed;
    } catch {
      // следующий вариант
    }
  }
  return null;
}

export function readResponse(body) {
  const candidate = body?.candidates?.[0];
  const text = (candidate?.content?.parts || []).map((p) => p.text || '').join('');
  if (!text) {
    const reason = body?.promptFeedback?.blockReason || candidate?.finishReason || 'пустой ответ';
    throw new Error(`Gemini не вернул текст: ${reason}`);
  }
  const meta = candidate.groundingMetadata || {};
  const seen = new Set();
  const sources = [];
  for (const chunk of meta.groundingChunks || []) {
    const url = chunk.web?.uri;
    if (!url || seen.has(url)) continue;
    seen.add(url);
    sources.push({ title: chunk.web.title || url, url });
  }
  return { text, sources, queries: meta.webSearchQueries || [] };
}

export function createGemini({ apiKey, model, baseUrl, fetchImpl = request, timeoutMs = 120000, retryDelayMs = 3000 }) {
  const url = `${baseUrl}/v1beta/models/${model}:generateContent`;

  async function call(body) {
    for (let attempt = 0; ; attempt++) {
      const res = await fetchImpl(url, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-goog-api-key': apiKey },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(timeoutMs),
      });
      if (res.ok) return readResponse(await res.json());
      if ([429, 500, 503].includes(res.status) && attempt === 0) {
        await new Promise((r) => setTimeout(r, retryDelayMs));
        continue;
      }
      let message = '';
      try {
        message = (await res.json())?.error?.message || '';
      } catch {
        // тело не JSON
      }
      throw new Error(`Gemini API ${res.status}: ${message || 'запрос отклонён'}`);
    }
  }

  const contents = (prompt) => [{ parts: [{ text: prompt }] }];
  return {
    model,
    // Ответ строго в JSON, без поиска.
    async json(prompt) {
      const r = await call({ contents: contents(prompt), generationConfig: { responseMimeType: 'application/json', temperature: 0.2 } });
      const parsed = extractJson(r.text);
      if (!parsed) throw new Error('Gemini вернул не JSON');
      return parsed;
    },
    // Ответ с опорой на поиск Google: текст, источники и поисковые запросы модели.
    grounded(prompt) {
      return call({ contents: contents(prompt), tools: [{ google_search: {} }] });
    },
  };
}
