// Разбор robots.txt: карты сайта и правила для всех ботов (User-agent: *).

export function parseRobots(text) {
  const sitemaps = [];
  const rules = [];
  let agents = [];
  let lastWasAgent = false;
  for (const raw of String(text || '').split(/\r?\n/)) {
    const line = raw.replace(/#.*$/, '').trim();
    const m = line.match(/^([A-Za-z-]+)\s*:\s*(.*)$/);
    if (!m) continue;
    const field = m[1].toLowerCase();
    const value = m[2].trim();
    if (field === 'sitemap') {
      if (value) sitemaps.push(value);
      continue;
    }
    if (field === 'user-agent') {
      if (!lastWasAgent) agents = [];
      agents.push(value.toLowerCase());
      lastWasAgent = true;
      continue;
    }
    lastWasAgent = false;
    if ((field === 'disallow' || field === 'allow') && agents.includes('*') && value) {
      rules.push({ allow: field === 'allow', path: value });
    }
  }
  return { sitemaps, rules };
}

function ruleRegex(path) {
  const anchored = path.endsWith('$');
  const body = (anchored ? path.slice(0, -1) : path)
    .split('*')
    .map((p) => p.replace(/[.+?^${}()|[\]\\]/g, '\\$&'))
    .join('.*');
  return new RegExp('^' + body + (anchored ? '$' : ''));
}

// Побеждает самое длинное подходящее правило; при равенстве — Allow.
export function isAllowed(robots, pathWithQuery) {
  let best = null;
  for (const rule of robots.rules) {
    if (!ruleRegex(rule.path).test(pathWithQuery)) continue;
    if (!best || rule.path.length > best.path.length || (rule.path.length === best.path.length && rule.allow)) {
      best = rule;
    }
  }
  return best ? best.allow : true;
}
