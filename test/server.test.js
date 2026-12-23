import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createApp } from '../server.js';
import { startSite, startExternal, testConfig } from './fixtures/servers.js';

let site, ext, app, base, dir;
before(async () => {
  site = await startSite();
  ext = await startExternal();
  dir = mkdtempSync(join(tmpdir(), 'lens-srv-'));
  app = createApp(testConfig(ext, { dataDir: dir }));
  await new Promise((r) => app.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${app.address().port}`;
});
after(async () => {
  await new Promise((r) => app.close(r));
  await site.close();
  await ext.close();
  rmSync(dir, { recursive: true });
});

const api = async (path, init) => {
  const res = await fetch(base + path, init);
  return { status: res.status, body: await res.json() };
};
const post = (path, body) => api(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });

async function waitJob(id) {
  for (let i = 0; i < 200; i++) {
    const { body } = await api(`/api/jobs/${id}`);
    if (body.status !== 'running') return body;
    await new Promise((r) => setTimeout(r, 50));
  }
  throw new Error('задача не завершилась');
}

test('интерфейс отдаётся с корня, чужие пути закрыты', async () => {
  const res = await fetch(base + '/');
  assert.equal(res.status, 200);
  assert.match(res.headers.get('content-type'), /text\/html/);
  assert.match(await res.text(), /<title>/);
  assert.equal((await fetch(base + '/app.js')).status, 200);
  assert.equal((await fetch(base + '/..%2Fpackage.json')).status, 404);
  assert.equal((await fetch(base + '/%2e%2e/server.js')).status, 404);
});

test('настройки: какие ключи подключены (без самих ключей)', async () => {
  const { body } = await api('/api/config');
  assert.deepEqual(body, { gemini: true, serper: false, model: 'gemini-test', maxPages: 40, proxies: 0 });
});

test('запуск анализа, прогресс, отчёт и история', async () => {
  const started = await post('/api/analyze', { url: site.origin });
  assert.equal(started.status, 202);
  const job = await waitJob(started.body.jobId);
  assert.equal(job.status, 'done');
  assert.deepEqual(job.steps.map((s) => s.id), ['crawl', 'history', 'ours', 'ai', 'serp']);
  assert.equal(job.steps[0].state, 'done');
  assert.equal(job.steps[2].state, 'skip');

  const report = await api(`/api/reports/${job.reportId}`);
  assert.equal(report.status, 200);
  assert.equal(report.body.pages.length, 14);
  assert.equal(report.body.diff, null);

  const list = await api('/api/reports');
  assert.equal(list.body[0].id, job.reportId);

  // Повторный запуск того же сайта сравнивается с предыдущим.
  const again = await waitJob((await post('/api/analyze', { url: site.origin })).body.jobId);
  const second = await api(`/api/reports/${again.reportId}`);
  assert.equal(second.body.diff.pages.compared, 14);
});

test('ошибки: пустой адрес, недоступный сайт, неизвестные задача и отчёт', async () => {
  assert.equal((await post('/api/analyze', { url: '  ' })).status, 400);
  assert.equal((await post('/api/analyze', { url: 'ftp://x.test' })).status, 400);
  const job = await waitJob((await post('/api/analyze', { url: 'http://127.0.0.1:1' })).body.jobId);
  assert.equal(job.status, 'error');
  assert.match(job.error, /недоступна/);
  assert.equal((await api('/api/jobs/nope')).status, 404);
  assert.equal((await api('/api/reports/nope')).status, 404);
  assert.equal((await api('/api/unknown')).status, 404);
});
