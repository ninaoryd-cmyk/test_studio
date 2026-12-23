// Каталоги признаков: функционал сайта, технологии, соцсети.
// Каждый детектор получает { $, html, url, headers } и отвечает да/нет.

const has = ($, sel) => $(sel).length > 0;
const re = (pattern) => ({ html }) => pattern.test(html);

export const FEATURES = [
  { id: 'search', label: 'Поиск по сайту', test: ({ $ }) => has($, 'input[type=search], form[role=search], input[name=q], input[name=s], input[name=search], input[name=query]') },
  { id: 'auth', label: 'Вход / личный кабинет', test: ({ $ }) => has($, 'input[type=password], a[href*="login"], a[href*="signin"], a[href*="sign-in"], a[href*="/account"], a[href*="/lk"], a[href*="wp-login"]') },
  { id: 'cart', label: 'Корзина / покупка', test: ({ $, html }) => has($, '[class*="add-to-cart"], [class*="add_to_cart"], [class*="addtocart"], a[href*="/cart"], a[href*="/basket"], a[href*="/checkout"]') || /в корзину|add to cart/i.test(html) },
  { id: 'forms', label: 'Формы заявок', test: ({ $ }) => $('form').filter((_, f) => {
    const form = $(f);
    if (form.attr('role') === 'search' || form.find('input[type=search], input[type=password]').length) return false;
    if (form.closest('#comments, .comments, #respond').length) return false;
    return form.find('input:not([type=hidden]):not([type=submit]), textarea, select').length >= 2;
  }).length > 0 },
  { id: 'comments', label: 'Комментарии', test: ({ $, html }) => has($, '#comments, .comments-area, #disqus_thread, .comment-list, #respond') || /disqus\.com\/embed|commento|giscus/i.test(html) },
  { id: 'newsletter', label: 'Подписка на рассылку', test: ({ $ }) => $('form').filter((_, f) => $(f).find('input[type=email]').length && /подпис|рассылк|subscribe|newsletter/i.test($(f).text() + ($(f).attr('class') || '') + ($(f).attr('action') || ''))).length > 0 },
  { id: 'chat', label: 'Онлайн-чат', test: re(/jivosite|jivo\.ru|intercom|tawk\.to|crisp\.chat|drift\.com|livechatinc|carrotquest|tidio|bitrix24.*widget|chatra|talk-me/i) },
  { id: 'calculator', label: 'Калькуляторы / инструменты', test: ({ $ }) => has($, 'input[type=range]') || $('input[type=number]').length >= 2 || (/калькулятор|calculator/i.test($('h1, h2, title').text()) && has($, 'form, input')) },
  { id: 'filters', label: 'Фильтры каталога', test: ({ $ }) => has($, '[class*="filter"] input, [class*="filter"] select, [class*="facet"] input') },
  { id: 'pagination', label: 'Пагинация', test: ({ $ }) => has($, 'link[rel=next], a[rel=next], .pagination, .nav-links .page-numbers, [class*="pager"]') },
  { id: 'multilang', label: 'Языковые версии (hreflang)', test: ({ $ }) => $('link[rel=alternate][hreflang]').length >= 2 },
  { id: 'amp', label: 'AMP-версии', test: ({ $ }) => has($, 'link[rel=amphtml]') },
  { id: 'pwa', label: 'PWA (манифест)', test: ({ $ }) => has($, 'link[rel=manifest]') },
  { id: 'video', label: 'Видео', test: ({ $ }) => has($, 'video, iframe[src*="youtube"], iframe[src*="youtu.be"], iframe[src*="vimeo"], iframe[src*="rutube"], iframe[src*="vk.com/video"]') },
  { id: 'reviews', label: 'Отзывы / рейтинги', test: ({ $, html }) => has($, '[itemtype*="AggregateRating"], [itemtype*="Review"], [class*="review"], [class*="rating"]') || /"@type"\s*:\s*"(AggregateRating|Review)"/.test(html) },
  { id: 'toc', label: 'Оглавление в статьях', test: ({ $ }) => has($, '#toc, .toc, [class*="table-of-contents"], #ez-toc-container, .lwptoc') },
  { id: 'push', label: 'Push-уведомления', test: re(/onesignal|sendpulse.*push|pushwoosh|gravitec|push\.world/i) },
  { id: 'ads', label: 'Реклама', test: re(/adsbygoogle|googlesyndication|yandex\.ru\/ads|yaContextCb|doubleclick\.net|mgid\.com|taboola|adfox/i) },
  { id: 'affiliate', label: 'Спонсорские / партнёрские ссылки', test: ({ $, html }) => has($, 'a[rel~=sponsored]') || /admitad|actionpay|cityads|awin1\.com|amzn\.to|[?&]tag=[\w-]+-2\d|shareasale|partnerize/i.test(html) },
  { id: 'app', label: 'Мобильное приложение', test: ({ $ }) => has($, 'a[href*="apps.apple.com"], a[href*="play.google.com/store"], a[href*="apps.rustore.ru"], meta[name="apple-itunes-app"]') },
];

const headerHas = (name, pattern) => ({ headers }) => pattern.test(String(headers?.[name] || ''));

export const TECH = [
  { label: 'WordPress', test: re(/wp-content\/|wp-includes\/|content="WordPress/i) },
  { label: '1С-Битрикс', test: re(/\/bitrix\/(js|templates|cache)|BX\.setCSSList/i) },
  { label: 'Tilda', test: re(/tildacdn\.|tilda\.ws|data-tilda/i) },
  { label: 'Shopify', test: re(/cdn\.shopify\.com|Shopify\.theme/i) },
  { label: 'Wix', test: re(/wixstatic\.com|content="Wix\.com/i) },
  { label: 'Squarespace', test: re(/squarespace\.com|static1\.squarespace/i) },
  { label: 'Webflow', test: re(/webflow\.(com|io)|data-wf-site/i) },
  { label: 'Drupal', test: re(/content="Drupal|\/sites\/default\/files|drupal-settings-json/i) },
  { label: 'Joomla', test: re(/content="Joomla|\/media\/jui\/|\/components\/com_/i) },
  { label: 'OpenCart', test: re(/route=product\/|catalog\/view\/theme/i) },
  { label: 'MODX', test: re(/content="MODX|assets\/components\//i) },
  { label: 'Ghost', test: re(/content="Ghost /i) },
  { label: 'Next.js', test: re(/__NEXT_DATA__|\/_next\/static\//) },
  { label: 'Nuxt', test: re(/__NUXT__|\/_nuxt\//) },
  { label: 'Gatsby', test: re(/id="___gatsby"/) },
  { label: 'Astro', test: re(/astro-island|content="Astro /i) },
  { label: 'Google Analytics / GTM', test: re(/googletagmanager\.com|google-analytics\.com|gtag\(/) },
  { label: 'Яндекс.Метрика', test: re(/mc\.yandex\.ru|metrika\/tag\.js|ym\(\d+/) },
  { label: 'Meta Pixel', test: re(/connect\.facebook\.net\/[^"']+\/fbevents\.js/) },
  { label: 'Hotjar', test: re(/static\.hotjar\.com/) },
  { label: 'Microsoft Clarity', test: re(/clarity\.ms\/tag/) },
  { label: 'Cloudflare', test: ({ headers }) => Boolean(headers?.['cf-ray']) || /cloudflare/i.test(String(headers?.server || '')) },
  { label: 'PHP', test: headerHas('x-powered-by', /php/i) },
  { label: 'ASP.NET', test: headerHas('x-powered-by', /asp\.net/i) },
  { label: 'Nginx', test: headerHas('server', /nginx/i) },
  { label: 'Apache', test: headerHas('server', /apache/i) },
];

export const SOCIAL = [
  ['Telegram', /(^|\.)t\.me$|telegram\.me$/],
  ['VK', /(^|\.)vk\.com$|vk\.ru$/],
  ['YouTube', /(^|\.)youtube\.com$|youtu\.be$/],
  ['Instagram', /(^|\.)instagram\.com$/],
  ['Facebook', /(^|\.)facebook\.com$|fb\.com$/],
  ['X / Twitter', /(^|\.)twitter\.com$|(^|\.)x\.com$/],
  ['LinkedIn', /(^|\.)linkedin\.com$/],
  ['TikTok', /(^|\.)tiktok\.com$/],
  ['Дзен', /(^|\.)dzen\.ru$|zen\.yandex\.ru$/],
  ['Одноклассники', /(^|\.)ok\.ru$/],
  ['Pinterest', /(^|\.)pinterest\.[a-z.]+$/],
  ['WhatsApp', /(^|\.)wa\.me$|whatsapp\.com$/],
  ['Rutube', /(^|\.)rutube\.ru$/],
];

export function detect(catalog, ctx) {
  const out = [];
  for (const item of catalog) {
    let hit = false;
    try {
      hit = Boolean(item.test(ctx));
    } catch {
      hit = false;
    }
    if (hit) out.push(item.id || item.label);
  }
  return out;
}

export const featureLabel = (id) => FEATURES.find((f) => f.id === id)?.label || id;
