import { parseProxyList } from './http.js';

// Настройки из окружения (.env подхватывается в server.js). Адреса внешних сервисов
// вынесены сюда, чтобы тесты могли подменить их локальными заглушками.
export function loadConfig(env = process.env) {
  return {
    port: Number(env.PORT) || 8787,
    host: env.HOST || '127.0.0.1',
    dataDir: env.DATA_DIR || 'data',
    geminiKey: env.GEMINI_API_KEY || '',
    geminiModel: env.GEMINI_MODEL || 'gemini-3.8-flash',
    geminiBase: env.GEMINI_BASE_URL || 'https://generativelanguage.googleapis.com',
    serperKey: env.SERPER_API_KEY || '',
    serperBase: env.SERPER_BASE_URL || 'https://google.serper.dev',
    waybackBase: env.WAYBACK_BASE_URL || 'https://web.archive.org',
    rdapBase: env.RDAP_BASE_URL || 'https://rdap.org',
    proxies: parseProxyList(env.PROXY_URL),
    whoisSocket: env.WHOIS_SOCKET !== '0',
    userAgent: env.USER_AGENT || 'Mozilla/5.0 (compatible; CompetitorLens/0.1; local site analysis)',
    maxPages: Number(env.MAX_PAGES) || 40,
    concurrency: Number(env.CONCURRENCY) || 4,
    timeoutMs: Number(env.TIMEOUT_MS) || 15000,
  };
}
