import net from 'node:net';
import { fetchText } from './http.js';
import { parseRdap, parseWhois } from './domain.js';

function whoisQuery(server, query, timeoutMs = 8000) {
  return new Promise((resolve) => {
    let data = '';
    const socket = net.createConnection({ host: server, port: 43 });
    socket.setTimeout(timeoutMs);
    socket.on('connect', () => socket.write(query + '\r\n'));
    socket.on('data', (chunk) => (data += chunk));
    socket.on('end', () => resolve(data));
    socket.on('timeout', () => socket.destroy());
    socket.on('error', () => resolve(''));
    socket.on('close', () => resolve(data));
  });
}

// Регистрационные данные: сначала RDAP, для зон без RDAP (например .ru) — классический WHOIS.
export async function lookupWhois(domain, config) {
  const res = await fetchText(`${config.rdapBase}/domain/${encodeURIComponent(domain)}`, { timeoutMs: config.timeoutMs, userAgent: config.userAgent, headers: { accept: 'application/rdap+json, application/json' } });
  if (res.ok) {
    try {
      const parsed = parseRdap(JSON.parse(res.text));
      if (parsed.created) return { ...parsed, source: 'RDAP' };
    } catch {
      // не JSON — пробуем WHOIS
    }
  }
  if (!config.whoisSocket || !domain.includes('.') || /^[\d.:]+$/.test(domain)) return null;
  const tld = domain.split('.').pop();
  const iana = await whoisQuery('whois.iana.org', tld);
  const server = iana.match(/^whois:\s*(\S+)/im)?.[1];
  if (!server) return null;
  const parsed = parseWhois(await whoisQuery(server, domain));
  return parsed.created ? { ...parsed, source: `WHOIS (${server})` } : null;
}
