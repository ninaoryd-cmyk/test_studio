// Учебный сайт для тестов: блог о кофе на WordPress с магазином.
// buildSite(origin) возвращает Map: путь → { type, body }.

const lorem = (n, seed) => Array.from({ length: n }, (_, i) => `слово${(i * 7 + seed) % 97}`).join(' ');

const head = (title, extra = '') => `<!doctype html><html lang="ru"><head>
<meta charset="utf-8"><title>${title}</title>
<meta name="generator" content="WordPress 6.7">
<link rel="stylesheet" href="/wp-content/themes/coffee/style.css">
<link rel="alternate" type="application/rss+xml" href="/feed/">
<script async src="https://www.googletagmanager.com/gtag/js?id=G-TEST"></script>
<script>(function(m,e,t,r,i,k,a){})(window,document,"script","https://mc.yandex.ru/metrika/tag.js","ym");</script>
${extra}</head><body>
<header><nav><a href="/">Главная</a> <a href="/blog/">Блог</a> <a href="/product/kofemolka-x1/">Магазин</a>
<a href="/about/">О нас</a> <a href="/contact/">Контакты</a>
<form role="search" action="/"><input type="search" name="s"></form></nav></header>`;

const foot = `<footer><p>ООО «Кофе Тест», ИНН 7701234567. Пишите: hello@site.test, звоните +7 (495) 123-45-67</p>
<a href="/privacy/">Политика конфиденциальности</a>
<a href="https://t.me/coffeetest">Telegram</a> <a href="https://vk.com/coffeetest">VK</a>
<a href="https://www.youtube.com/@coffeetest">YouTube</a></footer></body></html>`;

export const ARTICLES = [
  { slug: 'kak-vybrat-kofemolku', date: '2026-03-12', title: 'Как выбрать кофемолку' },
  { slug: 'pomol-dlya-espresso', date: '2026-03-02', title: 'Помол для эспрессо' },
  { slug: 'voronka-v60-recept', date: '2026-02-20', title: 'Воронка V60: рецепт' },
  { slug: 'hranenie-zerna', date: '2026-02-05', title: 'Хранение зерна' },
  { slug: 'aeropress-gid', date: '2026-01-15', title: 'Аэропресс: гид' },
  { slug: 'obzharka-doma', date: '2025-12-10', title: 'Обжарка дома' },
  { slug: 'voda-dlya-kofe', date: '2025-11-08', title: 'Вода для кофе' },
  { slug: 'moka-bez-gorechi', date: '2025-09-01', title: 'Мока без горечи' },
];

const articleUrl = (a) => `/blog/${a.date.slice(0, 4)}/${a.date.slice(5, 7)}/${a.slug}/`;

function articlePage(origin, a, i) {
  const ld = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Article',
        headline: a.title,
        datePublished: `${a.date}T08:00:00+00:00`,
        dateModified: `${a.date}T12:00:00+00:00`,
        author: { '@type': 'Person', name: 'Анна Бариста' },
      },
      { '@type': 'BreadcrumbList', itemListElement: [] },
    ],
  };
  return `${head(`${a.title} | Кофе Тест`, `<meta name="description" content="${a.title}: личный опыт и замеры.">
<link rel="canonical" href="${origin}${articleUrl(a)}">
<meta property="og:type" content="article"><meta property="og:title" content="${a.title}">
<meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">${JSON.stringify(ld)}</script>`)}
<main><article><h1>${a.title}</h1>
<p>Мы протестировали это на своей кухне. ${lorem(260, i)}</p>
<h2>Что важно знать</h2><p>${lorem(220, i + 3)}</p>
<img src="/wp-content/uploads/a${i}.jpg" alt="Фото теста"><img src="/wp-content/uploads/b${i}.jpg">
<h2>Наш опыт</h2><ul><li>пункт один</li><li>пункт два</li></ul><p>${lorem(200, i + 5)}</p>
<h2>Частые вопросы</h2><p>${lorem(120, i + 9)}</p>
<p>Источник: <a href="https://sca.coffee/research">исследование SCA</a>. См. также <a href="/blog/">другие статьи</a>.</p>
</article><section id="comments"><h3>Комментарии</h3><form><textarea name="comment"></textarea><input name="author"><input type="submit"></form></section></main>${foot}`;
}

export function buildSite(origin) {
  const site = new Map();
  const html = (body) => ({ type: 'text/html; charset=utf-8', body });
  const xml = (body) => ({ type: 'application/xml', body });

  const org = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: 'Кофе Тест',
    url: origin,
    sameAs: ['https://t.me/coffeetest'],
  };
  site.set('/', html(`${head('Кофе Тест — блог и магазин кофемолок', `<meta name="description" content="Обзоры и тесты кофейного оборудования.">
<link rel="manifest" href="/manifest.json"><script type="application/ld+json">${JSON.stringify(org)}</script>`)}
<main><h1>Кофе Тест</h1><p>Пишем о кофе с 2019 года и продаём то, что проверили сами. ${lorem(80, 1)}</p>
${ARTICLES.map((a) => `<a href="${articleUrl(a)}">${a.title}</a>`).join('\n')}
<form class="subscribe"><input type="email" name="email"><button>Подписаться на рассылку</button></form></main>${foot}`));

  site.set('/blog/', html(`${head('Блог | Кофе Тест')}<main><h1>Блог</h1>
${ARTICLES.map((a) => `<div><a href="${articleUrl(a)}">${a.title}</a></div>`).join('\n')}
<div class="pagination"><a rel="next" href="/blog/page/2/">Дальше</a></div></main>${foot}`));

  ARTICLES.forEach((a, i) => site.set(articleUrl(a), html(articlePage(origin, a, i))));

  site.set('/product/kofemolka-x1/', html(`${head('Кофемолка X1 | Кофе Тест')}
<main><div itemscope itemtype="https://schema.org/Product"><h1 itemprop="name">Кофемолка X1</h1>
<div itemprop="offers" itemscope itemtype="https://schema.org/Offer"><span itemprop="price">12990</span> ₽</div>
<div itemprop="aggregateRating" itemscope itemtype="https://schema.org/AggregateRating"><span itemprop="ratingValue">4.8</span></div>
<p>${lorem(90, 4)}</p><button class="add-to-cart">В корзину</button></div></main>${foot}`));

  site.set('/contact/', html(`${head('Контакты | Кофе Тест')}<main><h1>Контакты</h1>
<address>Москва, ул. Тестовая, 1</address><form><input name="name"><input name="phone"><textarea name="msg"></textarea><button>Отправить</button></form></main>${foot}`));
  site.set('/about/', html(`${head('О нас | Кофе Тест')}<main><h1>О нас</h1><p>${lorem(150, 2)}</p></main>${foot}`));
  site.set('/privacy/', html(`${head('Политика конфиденциальности | Кофе Тест')}<main><h1>Политика конфиденциальности</h1><p>${lorem(300, 6)}</p></main>${foot}`));
  site.set('/admin/secret/', html(`${head('Админка')}<main><h1>Закрыто</h1></main>${foot}`));

  site.set('/robots.txt', { type: 'text/plain', body: `User-agent: *\nDisallow: /admin/\nSitemap: ${origin}/sitemap.xml\n` });
  site.set('/sitemap.xml', xml(`<?xml version="1.0"?><sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
<sitemap><loc>${origin}/post-sitemap.xml</loc></sitemap><sitemap><loc>${origin}/page-sitemap.xml</loc></sitemap></sitemapindex>`));
  site.set('/post-sitemap.xml', xml(`<?xml version="1.0"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${ARTICLES.map((a) => `<url><loc>${origin}${articleUrl(a)}</loc><lastmod>${a.date}T12:00:00+00:00</lastmod></url>`).join('\n')}</urlset>`));
  site.set('/page-sitemap.xml', xml(`<?xml version="1.0"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${['/', '/blog/', '/product/kofemolka-x1/', '/contact/', '/about/', '/privacy/', '/admin/secret/'].map((p) => `<url><loc>${origin}${p}</loc></url>`).join('\n')}</urlset>`));
  site.set('/feed/', xml(`<?xml version="1.0"?><rss version="2.0"><channel><title>Кофе Тест</title>
${ARTICLES.slice(0, 5).map((a) => `<item><title>${a.title}</title><link>${origin}${articleUrl(a)}</link><pubDate>${new Date(a.date + 'T08:00:00Z').toUTCString()}</pubDate></item>`).join('\n')}</channel></rss>`));
  return site;
}

export { articleUrl };
