import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createGemini, extractJson, readResponse } from '../src/gemini.js';

test('extractJson: чистый JSON, блок в ```json и JSON внутри текста', () => {
  assert.deepEqual(extractJson('{"a":1}'), { a: 1 });
  assert.deepEqual(extractJson('Вот ответ:\n```json\n[{"domain":"a.com"}]\n```\nГотово.'), [{ domain: 'a.com' }]);
  assert.deepEqual(extractJson('Ответ: {"ok": true, "list": [1, 2]} — всё.'), { ok: true, list: [1, 2] });
  assert.equal(extractJson('никакого JSON'), null);
  assert.equal(extractJson(''), null);
});

test('readResponse: текст, источники без дублей и поисковые запросы', () => {
  const r = readResponse({
    candidates: [{
      content: { parts: [{ text: 'Часть 1. ' }, { text: 'Часть 2.' }] },
      groundingMetadata: {
        webSearchQueries: ['site.test отзывы'],
        groundingChunks: [
          { web: { uri: 'https://redirect/1', title: 'otzovik.com' } },
          { web: { uri: 'https://redirect/1', title: 'otzovik.com' } },
          { web: { uri: 'https://redirect/2', title: 'vc.ru' } },
        ],
      },
    }],
  });
  assert.equal(r.text, 'Часть 1. Часть 2.');
  assert.deepEqual(r.sources, [{ title: 'otzovik.com', url: 'https://redirect/1' }, { title: 'vc.ru', url: 'https://redirect/2' }]);
  assert.deepEqual(r.queries, ['site.test отзывы']);
});

test('readResponse: пустой ответ с причиной блокировки даёт понятную ошибку', () => {
  assert.throws(() => readResponse({ promptFeedback: { blockReason: 'SAFETY' } }), /SAFETY/);
});

function fakeFetch(responses) {
  const calls = [];
  const impl = async (url, init) => {
    calls.push({ url, headers: init.headers, body: JSON.parse(init.body) });
    const r = responses.shift();
    return { ok: r.status === 200, status: r.status, json: async () => r.body, text: async () => JSON.stringify(r.body) };
  };
  return { impl, calls };
}
const okBody = (text) => ({ candidates: [{ content: { parts: [{ text }] } }] });

test('grounded: запрос включает поиск Google, ключ идёт в заголовке', async () => {
  const f = fakeFetch([{ status: 200, body: okBody('ответ') }]);
  const g = createGemini({ apiKey: 'KEY', model: 'gemini-test', baseUrl: 'https://api.test', fetchImpl: f.impl });
  const r = await g.grounded('вопрос');
  assert.equal(r.text, 'ответ');
  assert.equal(f.calls[0].url, 'https://api.test/v1beta/models/gemini-test:generateContent');
  assert.equal(f.calls[0].headers['x-goog-api-key'], 'KEY');
  assert.deepEqual(f.calls[0].body.tools, [{ google_search: {} }]);
  assert.equal(f.calls[0].body.contents[0].parts[0].text, 'вопрос');
});

test('json: просит JSON и возвращает разобранный объект', async () => {
  const f = fakeFetch([{ status: 200, body: okBody('{"niche":"кофе"}') }]);
  const g = createGemini({ apiKey: 'KEY', model: 'm', baseUrl: 'https://api.test', fetchImpl: f.impl });
  assert.deepEqual(await g.json('дай json'), { niche: 'кофе' });
  assert.equal(f.calls[0].body.generationConfig.responseMimeType, 'application/json');
  assert.equal(f.calls[0].body.tools, undefined);
});

test('ошибка API превращается в сообщение со статусом и текстом Google', async () => {
  const f = fakeFetch([{ status: 400, body: { error: { message: 'API key not valid' } } }]);
  const g = createGemini({ apiKey: 'BAD', model: 'm', baseUrl: 'https://api.test', fetchImpl: f.impl });
  await assert.rejects(() => g.json('x'), /400.*API key not valid/);
});

test('перегрузка (503) повторяется один раз', async () => {
  const f = fakeFetch([{ status: 503, body: { error: { message: 'overloaded' } } }, { status: 200, body: okBody('{"ok":true}') }]);
  const g = createGemini({ apiKey: 'K', model: 'm', baseUrl: 'https://api.test', fetchImpl: f.impl, retryDelayMs: 1 });
  assert.deepEqual(await g.json('x'), { ok: true });
  assert.equal(f.calls.length, 2);
});
