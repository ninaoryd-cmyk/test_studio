import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { join, extname, normalize, sep, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadConfig } from './src/config.js';
import { configureProxies } from './src/http.js';
import { createStore } from './src/store.js';
import { analyze, STEPS, siteKey } from './src/analyze.js';

const ROOT = fileURLToPath(new URL('.', import.meta.url));
const PUBLIC = join(ROOT, 'public');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.json': 'application/json' };

function parseTarget(raw) {
  const value = String(raw || '').trim();
  if (!value) return null;
  if (/^[a-z][a-z0-9+.-]*:\/\//i.test(value) && !/^https?:\/\//i.test(value)) return null;
  try {
    const url = new URL(/^https?:\/\//i.test(value) ? value : `https://${value}`);
    return url.hostname.includes('.') || url.hostname === 'localhost' ? value : null;
  } catch {
    return null;
  }
}

export function createApp(config = loadConfig()) {
  const store = createStore(config.dataDir);
  const jobs = new Map();
  configureProxies(config.proxies || []);

  function startJob(input) {
    const id = randomUUID();
    const job = { id, status: 'running', error: null, reportId: null, steps: STEPS.map((s) => ({ ...s, state: 'wait', note: '' })) };
    jobs.set(id, job);
    let previous = null;
    try {
      previous = store.latest(siteKey(/^https?:\/\//i.test(input.url) ? input.url : `https://${input.url}`));
    } catch {
      previous = null;
    }
    analyze(input, {
      config,
      previous,
      onProgress: ({ id: stepId, state, note }) => {
        const step = job.steps.find((s) => s.id === stepId);
        if (step) Object.assign(step, { state, note });
      },
    }).then((report) => {
      store.save(report);
      job.reportId = report.id;
      job.status = 'done';
    }).catch((err) => {
      job.error = err.message;
      job.status = 'error';
    });
    return job;
  }

  const send = (res, status, body) => res.writeHead(status, { 'content-type': 'application/json; charset=utf-8' }).end(JSON.stringify(body));
  const readBody = (req) => new Promise((resolve) => {
    let raw = '';
    req.on('data', (c) => {
      raw += c;
      if (raw.length > 100_000) req.destroy();
    });
    req.on('end', () => {
      try {
        resolve(JSON.parse(raw || '{}'));
      } catch {
        resolve(null);
      }
    });
  });

  async function serveStatic(pathname, res) {
    let rel;
    try {
      rel = decodeURIComponent(pathname === '/' ? '/index.html' : pathname);
    } catch {
      rel = '';
    }
    const file = normalize(join(PUBLIC, rel));
    if (!rel || !file.startsWith(PUBLIC + sep) || !existsSync(file) || !MIME[extname(file)]) return send(res, 404, { error: 'не найдено' });
    res.writeHead(200, { 'content-type': MIME[extname(file)], 'cache-control': 'no-cache' }).end(await readFile(file));
  }

  return http.createServer(async (req, res) => {
    const { pathname } = new URL(req.url, 'http://local');
    try {
      if (!pathname.startsWith('/api/')) return await serveStatic(pathname, res);
      if (req.method === 'GET' && pathname === '/api/config') {
        return send(res, 200, { gemini: Boolean(config.geminiKey), serper: Boolean(config.serperKey), model: config.geminiModel, maxPages: config.maxPages, proxies: (config.proxies || []).length });
      }
      if (req.method === 'POST' && pathname === '/api/analyze') {
        const body = await readBody(req);
        const url = parseTarget(body?.url);
        if (!url) return send(res, 400, { error: 'Укажите адрес сайта, например example.com' });
        const ourUrl = body.ourUrl ? parseTarget(body.ourUrl) : '';
        if (body.ourUrl && !ourUrl) return send(res, 400, { error: 'Адрес нашего сайта не распознан' });
        const queries = Array.isArray(body.queries) ? body.queries : String(body.queries || '').split('\n');
        const job = startJob({ url, ourUrl, queries, geo: String(body.geo || '').trim().toLowerCase().slice(0, 5), maxPages: body.maxPages });
        return send(res, 202, { jobId: job.id });
      }
      const jobMatch = pathname.match(/^\/api\/jobs\/([\w-]+)$/);
      if (req.method === 'GET' && jobMatch) {
        const job = jobs.get(jobMatch[1]);
        return job ? send(res, 200, job) : send(res, 404, { error: 'Задача не найдена' });
      }
      if (req.method === 'GET' && pathname === '/api/reports') return send(res, 200, store.list());
      const reportMatch = pathname.match(/^\/api\/reports\/([^/]+)$/);
      if (req.method === 'GET' && reportMatch) {
        const report = store.get(decodeURIComponent(reportMatch[1]));
        return report ? send(res, 200, report) : send(res, 404, { error: 'Отчёт не найден' });
      }
      return send(res, 404, { error: 'не найдено' });
    } catch (err) {
      return send(res, 500, { error: err.message });
    }
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    process.loadEnvFile(join(ROOT, '.env'));
  } catch {
    // .env необязателен
  }
  const config = loadConfig();
  config.dataDir = resolve(ROOT, config.dataDir);
  createApp(config).listen(config.port, config.host, () => {
    console.log(`Анализ конкурентов: http://${config.host === '0.0.0.0' ? 'localhost' : config.host}:${config.port}`);
    console.log(`Gemini: ${config.geminiKey ? config.geminiModel : 'ключ не задан (разделы ИИ выключены)'} · Serper: ${config.serperKey ? 'подключён' : 'нет'} · прокси: ${config.proxies.length || 'нет'}`);
  });
}
