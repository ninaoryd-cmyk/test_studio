import { mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

// Отчёты лежат в JSON-файлах: по файлу на запуск плюс общий список index.json.
export function createStore(dir) {
  const reportsDir = join(dir, 'reports');
  const indexPath = join(dir, 'index.json');
  mkdirSync(reportsDir, { recursive: true });
  const readIndex = () => (existsSync(indexPath) ? JSON.parse(readFileSync(indexPath, 'utf8')) : []);
  const fileOf = (id) => join(reportsDir, `${id}.json`);

  return {
    save(report) {
      writeFileSync(fileOf(report.id), JSON.stringify(report));
      const index = readIndex().filter((r) => r.id !== report.id);
      index.push({ id: report.id, domain: report.domain, createdAt: report.createdAt, verdict: report.history?.verdict || null, pages: report.pages.length });
      writeFileSync(indexPath, JSON.stringify(index, null, 2));
    },
    list() {
      return readIndex().sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    },
    get(id) {
      if (!/^[\w.-]+$/.test(String(id)) || !existsSync(fileOf(id))) return null;
      return JSON.parse(readFileSync(fileOf(id), 'utf8'));
    },
    latest(domain) {
      const entry = this.list().find((r) => r.domain === domain);
      return entry ? this.get(entry.id) : null;
    },
  };
}
