# Site selection for acquisition outreach: traffic filtering, type classification, risk filters, owner-email discovery (state as of 23 Dec 2026)

> **Read this first — verification status of everything below.**
> - Retrieval date for all items: **2026-12-23**.
> - Direct fetching of vendor pages was **blocked by the session network allowlist** (dataforseo.com, ahrefs.com, hunter.io, prospeo.io all failed DNS resolution). **No price below was read by me on the live primary page.** Every price comes from web-search result snippets. I label each one:
>   - **[P-snippet]** = search snippet of the vendor's own page/docs (best available; still re-check on the live page before budgeting);
>   - **[3P]** = third-party blog/aggregator/competitor claim (unverified);
>   - **[INFERENCE]** = my own arithmetic or design proposal, not a sourced fact.
> - Several email-finder "benchmarks" are published by competing vendors about each other; treat as directional only.
> - Funnel percentages in the last section are **planning assumptions**, not measurements. A 500-domain pilot must replace them.

---

## 1. Traffic estimation at scale: which sources, what cost per 1,000 domains, how accurate for 200–10k visits/month sites

### Takeaway
For bulk filtering, the cheapest usable source is DataForSEO Labs Bulk Traffic Estimation (roughly $0.13 per 1,000 domains at the snippet-listed rate, 1,000 targets per request); Ahrefs/Semrush APIs are subscription/unit-gated and far more expensive per domain, and Similarweb officially withholds data below 5,000 monthly visits, so it cannot cover most of the 200–10k band. All third-party estimates are *organic-search* estimates with ~50% median error even on vendor-run studies, so the 200–10k band must be treated as a fuzzy band (e.g. accept estimated 100–20,000) and combined with secondary signals.

### Cited Findings

**DataForSEO (pay-as-you-go)**
- Bulk Traffic Estimation (Google) returns estimated monthly traffic for **up to 1,000 domains, subdomains or pages per request**. [P-snippet] — [DataForSEO docs](https://docs.dataforseo.com/v3/dataforseo_labs-google-bulk_traffic_estimation-live/)
- Labs Google live endpoints are listed at **$0.012 per task + $0.00012 per item** for every Labs endpoint not in the exceptions table; Bulk Traffic Estimation is not in the exceptions table. [P-snippet] — [DataForSEO Labs Google pricing](https://dataforseo.com/pricing/dataforseo-labs/dataforseo-google-api)
- An older/dev copy of the same pricing page shows **$0.01 per task + $0.0001 per item** for "all other endpoints" (conflict — probably the previous rate). [P-snippet, conflicting] — [dev copy of pricing page](https://dev_wp.dataforseo.com/pricing/dataforseo-labs/dataforseo-google-api)
- **Historical Bulk Traffic Estimation** (needed for 12-month trend) is priced separately at **$0.12 per task + $0.0012 per domain**. [P-snippet] — [DataForSEO Labs Google pricing](https://dataforseo.com/pricing/dataforseo-labs/dataforseo-google-api); endpoint docs: [Historical Bulk Traffic Estimation](https://docs.dataforseo.com/v3/dataforseo_labs/google/historical_bulk_traffic_estimation/live)
- DataForSEO is pay-as-you-go with no subscription; **minimum top-up $50**. [P-snippet] — [DataForSEO pricing](https://dataforseo.com/pricing)
- A separate Bing Bulk Traffic Estimation endpoint exists (price not found). — [DataForSEO Bing docs](https://docs.dataforseo.com/v3/dataforseo_labs/bing/bulk_traffic_estimation/live)

**Ahrefs**
- API v3: cost depends on rows returned and fields requested; **minimum 50 units per request**; buying extra units is "currently available only on the Enterprise plan"; Batch Analysis via API returns metrics for **up to 100 targets per request**. [P-snippet] — [Ahrefs API docs](https://docs.ahrefs.com/docs/api/reference/introduction)
- Ahrefs help says API v3 is available on all paid plans from Lite, but the same snippet says "all new applications require an Enterprise subscription for activation" (ambiguous — confirm which applies to a private script). [P-snippet] — [Ahrefs help: About API v3](https://help.ahrefs.com/en/articles/6559232-about-api-v3)
- Pricing-page snippet shows **API integration units per month: 200,000 / 800,000 / 2M / 4M** for Lite / Standard / Advanced / Enterprise; a pricing tracker reports these were **doubled on 24 Oct 2026** (previously 100k / 400k / 1M / 2M). [P-snippet + 3P] — [Ahrefs pricing](https://ahrefs.com/pricing?currency=USD); [UsagePricing change log](https://www.usagepricing.com/blueprint/activity/ahrefs-2026-10-24-api-units-doubled)
- Plan prices reported: **Lite $129/mo, Standard $249/mo**; Enterprise custom quote. [3P] — [ryandoser.com](https://ryandoser.com/ahrefs-api-pricing/); [UsagePricing](https://www.usagepricing.com/blueprint/activity/ahrefs-2026-10-24-api-units-doubled)
- UI Batch Analysis limits per report are listed as **200 / 500 / 1,000 target URLs** depending on plan. [P-snippet] — [Ahrefs pricing](https://ahrefs.com/pricing?currency=USD)

**Semrush**
- Domain Overview report: **10 API units per line** (live), 50 units per line (historical). [P-snippet] — [Semrush developer docs: Overview reports](https://developer.semrush.com/api/seo/overview-reports)
- Trends (Traffic Analytics) API: Traffic Summary **1 API unit per line**. [P-snippet] — [Semrush Trends API reference](https://developer.semrush.com/api/trends/api-reference/)
- "Traffic & Market API" plan listed at **$2,000/mo (billed annually) with 1M API units/month**, no rollover. [P-snippet, page undated] — [Semrush API pricing](https://www.semrush.com/pricing/semrush-api/)

**Similarweb**
- Similarweb's own help centre: if the latest monthly snapshot is **below 5,000 visits the platform withholds data** ("Not enough data"); it checks only the latest month. Low-volume sites have higher variance. [P-snippet] — [Similarweb's Data Accuracy](https://support.similarweb.com/hc/en-us/articles/360002219177); [What does 'Not enough data' mean?](https://support.similarweb.com/hc/en-us/articles/207698639-What-does-Not-enough-data-mean-)
- The API does return values for small sites, but Similarweb warns these carry more variance and advises aggregating across periods. [P-snippet] — [Similarweb developer docs](https://developers.similarweb.com:443/docs/why-does-the-api-return-exact-values-for-small-sites)
- API pricing is quote-only (credits-based); self-serve packages reported at **$199 / $399 / $649 per month with API access crossed out**. [3P] — [api.market blog](https://api.market/blog/proapi/similarweb/similarweb-api-pricing); [Similarweb pricing](https://www.similarweb.com/pricing)

**SE Ranking**
- Data API: **$50/month pay-as-you-go wallet with 250K credits**; enterprise volume "from **$30 per 1M credits**"; subscription plans include 25,000 (Core) / 100,000 (Growth) credits/month; 14-day trial with 100,000 free credits; failed calls are not charged. Pages conflict on standalone entry size. [P-snippet] — [SE Ranking API pricing](https://seranking.com/api-pricing.html); [SE Ranking help: API pricing](https://help.seranking.com/hc/en-us/articles/21487397355420-API-pricing)

**Free popularity proxies**
- **CrUX (Chrome UX Report) in BigQuery** exposes `experimental.popularity.rank` — origins bucketed by popularity magnitude (top 1k, 10k, 100k, 1M…); since Oct 2022 half-step buckets up to 50,000,000 (that month's dataset had ~7.6M origins at that level); country-specific rank magnitude is also available. — [Chrome for Developers: CrUX rank magnitude](https://developer.chrome.com/blog/crux-rank-magnitude)
- **Cloudflare Radar** gives exact ranks only for the top 100 domains and **bucketed ranks** (top 200k, top 1M, etc.) for the rest, downloadable as datasets; the per-domain endpoint `/radar/ranking/domain/{domain}` returns rank, categories and top locations. — [Cloudflare Radar domain ranking datasets](https://developers.cloudflare.com/radar/investigate/domain-ranking-datasets/); [Radar ranking API](https://developers.cloudflare.com/api/radar/ranking/domain/methods/get/)

**Accuracy evidence**
- Ahrefs' own study: 1,635 sites, Ahrefs US organic estimate vs Google Search Console US clicks — **median deviation 49.52%**, Pearson correlation 0.76. — [Ahrefs blog: traffic estimations accuracy](https://ahrefs.com/blog/traffic-estimations-accuracy)
- Same study (JA edition, updated Feb 2026): error varies by site type/industry — **some sites <5% off, others >1,000% off**. — [Ahrefs blog (JA)](https://ahrefs.com/ja/blog/traffic-estimations-accuracy/)
- Ahrefs help: organic traffic is an estimate (keyword positions × volume × CTR), not actual traffic. — [Ahrefs help](https://help.ahrefs.com/ahrefs-metrics/how-accurate-is-ahrefs-organic-traffic-metric-and-how-do-we-calculate-it)
- Screaming Frog 25-site test (Similarweb, Ahrefs, Semrush vs analytics): accuracy "can vary quite considerably"; Ahrefs was most accurate on high-traffic sites. — [Screaming Frog](https://www.screamingfrog.co.uk/how-accurate-are-website-traffic-estimators/)
- Authority Hacker case study: Ahrefs consistently **under-reports**; Moz notably worse than Ahrefs and Semrush. — [Authority Hacker](https://www.authorityhacker.com/traffic-estimates-accuracy)
- SparkToro comparison (Semrush, Datos, Similarweb, Ahrefs vs shared Google Analytics): accuracy generally better on small/mid-size sites "but even there variance can be massive"; Similarweb reported closest overall (per secondary/vendor summaries). — [SparkToro study (via cur.at link)](https://cur.at/SDVn7HK?m=web); vendor-side summary: [Similarweb vs Semrush page](https://similarweb.com/corp/fr/similarweb-vs-semrush)
- Promodo 2024 test: no single service is accurate; Similarweb improved after a July 2024 update. — [Promodo](https://promodo.com/blog/data-accuracy-at-similarweb-ahrefs-and-semrush)

### Inferences
- [INFERENCE] **Cost per 1,000 domains (arithmetic from snippet prices):**
  - DataForSEO Bulk Traffic Estimation: 1 task × $0.012 + 1,000 × $0.00012 = **≈ $0.13 / 1,000 domains** (≈ $0.11 at the older rate). 10,000 domains ≈ $1.32.
  - DataForSEO Historical Bulk Traffic: $0.12 + 1,000 × $0.0012 = **≈ $1.32 / 1,000 domains** — run only on domains that pass the first cut.
  - Semrush Domain Overview: 10,000 units per 1,000 domains **per country database**; dollar cost depends on unit price, which I could not confirm.
  - Ahrefs: with 200k–800k units/month on Lite/Standard and a 50-unit minimum per request, tens of thousands of domains/month are plausible only if Batch Analysis rows are cheap; the unit cost per batch row was not found. Practically, Ahrefs is a $129–$249+/month fixed cost and best used for *deep checks of the shortlist*, not the first-pass filter.
  - Similarweb: unusable as primary filter for this band (official 5,000-visit floor), and API is enterprise-quoted.
- [INFERENCE] "Traffic" should be defined operationally as **estimated monthly organic visits (sum over countries)**, because that is the only metric obtainable in bulk for tiny sites. It systematically misses direct/social/referral/Discover traffic and under-counts non-English/long-tail keyword markets (keyword databases are thinner there). For worldwide databases, query per major market (or the provider's "all locations" aggregate, if supported) and take the sum/max.
- [INFERENCE] Given ~50% median error and outliers of 10×, do **not** cut hard at 200 and 10,000. Recommended first-pass band on the estimate: **~100 to ~20,000 est. organic visits/month**, then score with secondary signals:
  - ranking keywords count (e.g. ≥ 30–50 keywords in top-100, ≥ 5–10 in top-10) — filters estimates driven by one lucky keyword;
  - top-page share of traffic (flag if one URL > 60–70%);
  - 12-month trend from the historical endpoint (flag > 50% drop; classify "declining / stable / growing");
  - top-country share (to route language of outreach and to value traffic);
  - referring domains (e.g. ≥ 10–20 RDs suggests a real site; 0–3 RDs with traffic suggests fresh/AI/expired-domain project);
  - free corroboration: presence of the origin in CrUX (means measurable real Chrome users) and Cloudflare Radar bucket.
- [INFERENCE] The thresholds above are my proposed starting values, not benchmarks from a source; calibrate them on a labelled sample of ~200 sites from the buyer's own database (ideally including a few sites where real GA/GSC data is known).

### Gaps
- Exact current DataForSEO rate for the standard Bulk Traffic Estimation endpoint ($0.012+$0.00012 vs $0.01+$0.0001) and whether a single call can return a worldwide aggregate without specifying location — **must be checked on the live pricing/docs page** (blocked in this session).
- Ahrefs: units consumed per Batch Analysis row, pay-as-you-go overage price, and whether a non-Enterprise account can activate a private API integration in Dec 2026 — not found.
- Semrush: dollar price per API unit for the standard SEO API in 2026 — not found (one Semrush page even says the SEO API needs no unit purchase, contradicting per-line unit prices).
- Serpstat, Moz, Majestic API prices — search returned nothing usable; not covered.
- Tranco list: no source retrieved. (From memory, unverified: it is a research top-1M list; sites with 200–10k visits/month would almost never appear, so it is useful only as an *exclusion* of big sites.)
- **No study was found that measures estimator accuracy specifically for sites with 200–10k visits/month.** All accuracy numbers above are for mixed or larger samples; small-site error is likely larger.
- DataForSEO Domain Analytics (technologies), WHOIS and On-Page per-item prices — not found (an aggregator mentions On-Page "from $0.00015/page", unverified: [toolradar](https://toolradar.com/tools/dataforseo/pricing)).

---

## 2. Automatically classifying site type and excluding affiliate / casino-operator sites (footprints, ready-made APIs, LLM classification)

### Takeaway
No ready-made categorisation API distinguishes "content site" from "affiliate site" — they return topical/IAB categories (useful for flagging *Gambling*), so the split has to be done with your own HTML footprints plus a small-LLM pass; at late-2026 small-model prices the LLM step costs on the order of $0.25–$1.50 per 1,000 sites (my arithmetic on third-party-reported prices), which is negligible next to data and email costs.

### Cited Findings

**Ready-made categorisation / technology APIs**
- Cloudflare Radar's ranking API returns a `categories` list (id, name, superCategoryId) per domain, and the per-domain endpoint returns category details. — [Cloudflare Radar API](https://developers.cloudflare.com/api/radar/ranking/domain/methods/get/)
- Klazify classifies sites into **620+ IAB v3 categories with confidence scores**. [P-snippet] — [Klazify docs](https://www.klazify.com/llms-full.txt)
- Klazify has seven price tiers; a competitor review claims overage of **~$0.128 per extra call** and calls it "costly at scale". [3P, competitor] — [Prospeo review of Klazify](https://prospeo.io/s/klazify-pricing-reviews-pros-and-cons)
- WhoisXML API Website Categorization is sold as query-volume-based (annual) subscription; no public per-1,000 figure retrieved. [3P/marketplace] — [AWS Marketplace listing](https://aws.amazon.com/marketplace/pp/prodview-n4uyzeoxotlpu); product background: [CircleID announcement, Feb 2024](https://circleid.com/posts/20240202-whoisxml-api-launches-new-and-improved-website-categorization-products)
- Apify marketplace classifiers: general website classifier **from $3.20 per 1,000 pages**; multi-LLM URL classifier **from $7.00 per 1,000 results**; "comparable dedicated classifiers charge ~$4 per 1,000 sites". [3P marketplace listings] — [Apify: AI page classifier](https://apify.com/tidytools/ai-page-classifier); [Apify: consensus web classifier](https://apify.com/yanmiayn/consensus-web-classifier)
- BuiltWith Domain API: **1 API credit per domain**, failed lookups free, up to 16 domains per call; pricing reported **from $295/mo to $495/mo** for API access. [P-snippet for credits; 3P for prices] — [BuiltWith products](https://builtwith.com/all-products); [BuiltWith Domain API](https://api.builtwith.com/domain-api); [toolradar](https://toolradar.com/tools/builtwith/pricing)
- Wappalyzer API credits: **1 credit** per stored lookup, **3** per live single-page scan, **5** per live crawl; Business plan includes 20,000 credits/month; packs 5,000–1,000,000 credits valid 12 months. Dollar prices inconsistent across third parties ($250–$450/mo). [P-snippet for credits; 3P for prices] — [Wappalyzer API credits docs](https://www.wappalyzer.com/docs/api/v3/credits); [Wappalyzer pricing](https://wappalyzer.com/pricing)

**Affiliate-link detection techniques**
- Publisher-analytics vendor Marfeel treats a link as affiliate when it is external and carries `rel="nofollow"`/`rel="sponsored"` or an affiliate-style query parameter, and separately flags internal **redirect endpoints that wrap a merchant URL**. — [Marfeel docs](https://www.marfeel.com/docs/revenue-monetization/affiliation/affiliate-link-tracking-and-detection-for-publishers)
- The "Affiliate Link Marker" WordPress plugin ships built-in tracking domains for networks incl. Amazon, **Webgains (track.webgains.com)** and **AWIN (awin1.com)**. — [WordPress plugin page](https://wordpress.org/plugins/affiliate-link-marker/)
- An affiliate-link health monitor follows redirect chains to see whether the affiliate parameter survives; many networks strip parameters after recording the click, so the final URL alone is not reliable. — [Apify actor README](https://apify.com/pebbly_thyme/affiliate-link-health-monitor.md)
- Google's `rel="sponsored"` attribute is intended for paid/affiliate links; `nofollow` remains an accepted alternative. — [Ahrefs glossary](https://ahrefs.com/seo/glossary/sponsored-link-attribute)
- Academic work on affiliate-disclosure detection (AdIntuition) identified affiliate content via affiliate-marketing URL parameters and published the parameter list. — [AdIntuition paper (PDF)](https://classes.cs.uchicago.edu/archive/2020/fall/33231-1/readings/AdIntuition.pdf)

**Gambling-site detection**
- The UK Gambling Commission's illegal-site identification tool works by **automated Google searches of a list of relevant search terms**. — [GOV.UK algorithmic transparency record](https://www.gov.uk/algorithmic-transparency-records/the-gambling-commission-illegal-gambling-website-identification-tool)
- A systematic review of online-gambling detection systems notes the lack of shared cross-regional benchmarks, so published accuracy claims don't generalise. — [F1000Research](https://f1000research.com/articles/15-1763)
- Published classifiers combine **title, meta keywords and page text** (e.g. BERT-BiLSTM). — [Journal of Data Acquisition and Processing (PDF)](https://sjcj.nuaa.edu.cn/sjcjycl/article/pdf/202105020)
- Industry write-up on MGA monitoring describes NLP that scans for licence-claim phrases ("licensed by MGA", "Malta licence", licence-number formats). [3P vendor blog] — [3l3c.ai](https://www.3l3c.ai/mt/blog/kif-l-intelligenza-artificjali-qed-tittrasforma-l-igaming-u-l-loghob-online-f-malta/unauthorised-urls-ai-safety)

**Small-LLM prices (all third-party; official page not fetched)**
- Claude Haiku 5.5: **$0.10 / MTok input, $0.50 / MTok output** for prompts ≤ 100K tokens (5× above that); **Batch API ≈ 50% off** ($0.05 / $0.25). [3P] — [techenclave news](https://techenclave.com/news/items/claude-haiku-5-5-launches-with-0-10-input-pricing-for-shorter-prompts); [UsagePricing](https://www.usagepricing.com/ai-token-pricing/anthropic/claude-haiku-5-5); official page to verify: [Claude pricing docs](https://platform.claude.com/docs/en/about-claude/pricing)
- Other small models reported: GPT-5 nano $0.05 / $0.40; Gemini 2.5 Flash-Lite $0.10 / $0.40; Gemini 3.1 Flash-Lite $0.25 / $1.50 per MTok (sources disagree on model names and rates). [3P] — [hackceleration pricing index](https://hackceleration.com/labs/pricing-index/llm-api-pricing); [awesomeagents](https://awesomeagents.ai/tools/best-llms-under-1-dollar-per-million-2026/)

### Inferences
- [INFERENCE] **LLM cost per 1,000 sites:** homepage reduced to ~3,000 tokens of visible text + link/footprint summary, ~500-token instruction, ~200-token JSON output → 3,500 × $0.10/M + 200 × $0.50/M ≈ $0.00045/site ≈ **$0.45 per 1,000 sites** ($0.23 with batch). With homepage + about page + one article (~10k tokens) ≈ **$1.1 per 1,000**. Fetching/rendering pages costs more than the model.
- [INFERENCE] **Recommended architecture: rules first, LLM second.** Compute deterministic features in the crawler, pass them *with* trimmed text to the LLM, and let rules veto (e.g. gambling licence footer ⇒ operator regardless of LLM answer).
- [INFERENCE — proposed rule set, own domain knowledge, not source-verified] **Footprint features to extract per site (home + 3–5 internal pages):**
  - *Gambling lexicon in domain / title / H1 / nav / URL slugs* (multilingual, word-boundary matched): casino, kasino, cassino, казино, slots, слоты, tragamonedas, tragaperras, caça-níqueis, Spielautomaten, machines à sous, bet, betting, ставки, букмекер, apuestas, apostas, scommesse, Sportwetten, paris sportifs, bahis, zakłady, poker, покер, roulette, рулетка, blackjack, bingo, lotto/lottery, jackpot, free spins, фриспины, bonus/бонус + deposit, sportsbook, togel, judi, slot gacor, カジノ, 카지노, 赌场/博彩. Score by density and position; "bet" needs context (alphabet, better).
  - *Operator signals:* licence footer strings (MGA/B2C/…, "Malta Gaming Authority", "Curaçao eGaming", "Antillephone 8048/JAZ", "Gaming Curaçao", "UK Gambling Commission" + account number, "Kahnawake", "Anjouan", "PAGCOR"), 18+/21+ and responsible-gambling badges (GamCare, BeGambleAware, GamStop), login/register/deposit buttons, cashier/payment-method icon rows, game-provider logos (Pragmatic Play, NetEnt, Evolution), game iframes/lobbies.
  - *Gambling-affiliate signals:* "best/top N casinos" titles, bonus comparison tables with "Play now / Claim bonus / Visit casino" CTAs, T&Cs-apply microcopy next to CTAs, outbound links through /go/, /out/, /visit/, /play/, /goto/, /recommends/, /refer/, /link/, /redirect/ that 30x to other domains, tracker hosts/params typical of iGaming affiliate platforms (e.g. Income Access, NetRefer, MyAffiliates, Cellxpert, Affilka; params like btag=, affid=, aff_id=, clickid=, stag=).
  - *General affiliate signals:* share of outbound links with rel="sponsored"/"nofollow"; Amazon `tag=` / amzn.to; hosts of ShareASale (shareasale.com), CJ (anrdoezrs.net, jdoqocy.com, tkqlhce.com, dpbolvw.net, kqzyfj.com), Impact (*.sjv.io, *.pxf.io), Awin (awin1.com), Rakuten (click.linksynergy.com), Partnerize (prf.hn), ClickBank (hop.clickbank.net), Skimlinks/Sovrn scripts, Digistore24, Admitad; cloaking plugins (ThirstyAffiliates, Pretty Links, Lasso); disclosure text ("we may earn a commission", "affiliate disclosure", "As an Amazon Associate", "Werbelinks/Affiliate-Links", "liens affiliés", "партнёрские ссылки"); page templates dominated by "best X", "X vs Y", "review", comparison tables, pros/cons boxes, product schema with offers on non-shop sites.
  - *Positive content/media signals:* display-ad scripts (adsbygoogle / pagead2.googlesyndication.com, Mediavine, Raptive/AdThrive, Ezoic, Setupad, Yandex РСЯ `yandex.ru/ads`), ads.txt present, RSS feed, Article/NewsArticle/BlogPosting schema, dated posts with author bylines, category/tag archives, low ratio of monetised outbound links per 1,000 words.
  - *Other classes to bucket out:* e-commerce (cart/checkout paths, Shopify/WooCommerce/Magento fingerprints, Product+Offer schema), corporate/lead-gen (services/pricing/"request a quote", LocalBusiness schema, few posts), parked/for-sale (Sedo/Afternic/Dan/Bodis/ParkingCrew templates, single-page with ad links), PBN (see §4).
- [INFERENCE] **Decision rule for "affiliate" vs "content with some affiliate links":** exclude only when affiliate is the *primary* model — e.g. ≥ 30–40% of sampled articles are commercial-intent templates AND monetised outbound links per article exceed a threshold, or any gambling-affiliate signal fires. Many genuine blogs carry a few Amazon links; a zero-tolerance rule would discard most of the target pool. This threshold is a judgement call the buyer should set.
- [INFERENCE] **Recommended LLM output schema (JSON, enum-constrained):** `primary_type` ∈ {media_news, content_blog, online_tool, community_forum, affiliate_review, gambling_operator, gambling_affiliate, ecommerce, corporate_leadgen, saas_product, parked_or_forsale, pbn_or_spam, adult, other}; `secondary_type`; `gambling_related` (bool); `affiliate_intensity` (none/low/medium/primary); `monetisation` (list: display_ads, affiliate, own_product, sponsored_posts, subscriptions, none_visible); `topic` (short) + `iab_category`; `language`; `main_geo_guess`; `owner_type_guess` (individual/small_team/company/network); `content_quality` (1–5) and `ai_generated_suspected` (bool + reason); `last_post_date_seen`; `confidence` (0–1); `evidence` (≤ 3 short quotes). Send low-confidence rows (< 0.7) to a second model or manual review.
- [INFERENCE] Ready-made category APIs are worth using only as a cheap *gambling/adult/parked* pre-flag (e.g. Cloudflare Radar categories where the domain is covered); they cannot identify business model.

### Gaps
- Cloudflare's domain-categorisation coverage for tiny sites, rate limits and licence terms for commercial use were not retrieved; whether the free Radar/Intel API can be used for 10k+ lookups/day is unconfirmed.
- Zvelo and WhoisXML categorisation prices: not public / not found. Klazify tier prices not retrieved (only a competitor's overage claim).
- No published, maintained master list of affiliate-network link domains or iGaming-affiliate tracker hosts was found; the lists above are my own starting set and need extension from the buyer's database (mine outbound-link hosts across all crawled sites and review the top 500).
- No benchmark was found for LLM accuracy on affiliate-vs-content classification; needs a hand-labelled validation set (≥ 200 sites, stratified by language).
- LLM prices are from aggregators with inconsistent model names; verify on the provider's pricing page.

---

## 3. Detecting "online tool" sites and media/news sites programmatically

### Takeaway
I found no dedicated source for tool-site or news-site detection; the practical approach is a set of HTML/structured-data heuristics plus the LLM `primary_type` field, validated on a labelled sample.

### Cited Findings
- Cloudflare Radar per-domain categories can serve as a coarse topical pre-label (e.g. news vs other) where the domain is covered. — [Cloudflare Radar API](https://developers.cloudflare.com/api/radar/ranking/domain/methods/get/)
- Technology-detection APIs (Wappalyzer 1–5 credits/site; BuiltWith 1 credit/domain) expose CMS/ad-network/e-commerce stack that separates WordPress content sites from apps and shops. — [Wappalyzer credits docs](https://www.wappalyzer.com/docs/api/v3/credits); [BuiltWith products](https://builtwith.com/all-products)

### Inferences
- [INFERENCE — proposed heuristics, own domain knowledge, not source-verified] **Online-tool signals:** title/H1/domain tokens (calculator, converter, generator, checker, counter, compressor, downloader, formatter, validator, "online … tool", "free online"; RU калькулятор/конвертер/генератор/онлайн; DE Rechner/Umrechner; ES/PT calculadora/conversor/gerador; FR calculatrice/convertisseur/générateur; PL kalkulator; TR hesaplama; ID kalkulator/konversi); schema.org `WebApplication` / `SoftwareApplication`; homepage with `<form>`/`<input>`/`<select>`/`<textarea>`/`<canvas>`/file-upload elements above the fold and a low text-to-script ratio; many near-identical parametric URLs (/km-to-miles/, /usd-to-eur/); no blog dates; traffic spread across many templated pages; PWA manifest; no cart. Distinguish from SaaS products (pricing page, login/sign-up, app subdomain) — the LLM field `saas_product` vs `online_tool`.
- [INFERENCE] **Media/news signals:** `NewsArticle` schema, Google News sitemap (`<news:news>` namespace in sitemap), RSS/Atom `<link rel="alternate">`, ≥ N posts in the last 30 days from sitemap `lastmod`/feed dates (publishing frequency), multiple authors, section navigation (politics/sport/…), `og:type=article`, presence of an editorial/masthead page. **Blog/content signals:** `BlogPosting`/`Article` schema, WordPress fingerprints (`/wp-content/`, `/wp-json/`), 1–3 authors, lower frequency.
- [INFERENCE] Publishing frequency doubles as a *seller-intent* signal: a content site whose last post is 6–24 months old but still has traffic is a more likely seller (abandoned asset) than an actively published one.
- [INFERENCE] `/wp-json/wp/v2/users` and `/wp-json/wp/v2/posts?per_page=1` (when not disabled) give author names and last-post date for WordPress sites cheaply; `/author/` archives give the owner's name for email-pattern guessing.

### Gaps
- No primary or practitioner source was retrieved on Google News inclusion checks, schema-based detection accuracy or tool-site detection; everything in Inferences is unvalidated and should be tested on a labelled sample.
- No programmatic "is in Google News" API was identified in this session.

---

## 4. Quality and risk filters before making an offer

### Takeaway
Between 2023 and Dec 2026 Google shipped a dense series of core and spam updates (five spam updates in 2026 alone per one tracker) and, since March 2024, explicit policies against expired-domain abuse, scaled content abuse and site-reputation abuse — so 12–36-month organic history aligned to update dates, domain-history/topic-drift checks and top-page concentration are the essential pre-offer filters.

### Cited Findings
- In **March 2024** Google announced three new spam policies — **expired domain abuse, scaled content abuse, site reputation abuse** — alongside a spam update. — [Ahrefs: Google algorithm updates history](https://ahrefs.com/google-algorithm-updates)
- 2025 confirmed updates: **March 2025 core** (13–27 Mar), **June 2025 core** (30 Jun–17 Jul), **August 2025 spam** (26 Aug–~22 Sep), **December 2025 core** (11–29 Dec). — [Search Engine Land: 2025 updates](https://searchengineland.com/google-algorithm-updates-2025-437568); [SEL 2025 in review](https://searchengineland.com/google-algorithm-updates-2025-in-review-3-core-updates-and-1-spam-update-466450)
- 2026 updates per third-party trackers: Feb 2026 Discover core update (5 Feb); **March 2026 spam** (24–25 Mar); **March 2026 core** (27 Mar–8 Apr); **May 2026 core** (21 May–2 Jun); **June 2026 spam** (24–26 Jun); **August 2026 spam** (18–21 Aug); **September 2026 spam** (24 Sep–8 Oct); **November 2026 core** (10–24 Nov; single-source); **December 2026 spam** (began 8 Dec, described as the fifth spam update of 2026, still rolling out at time of report). [3P trackers; dates partly disagree — verify on Google Search Status Dashboard] — [Rank Math updates tracker](https://rankmath.com/fr/google-updates/); [Search Engine Journal algorithm history](https://www.searchenginejournal.com/google-algorithm-history/); [HackerNoon on Dec 2026 spam update](https://hackernoon.com/google-rolls-out-its-december-2026-spam-update-the-fifth-this-year)
- Historical monthly traffic for bulk domain lists is obtainable via DataForSEO Historical Bulk Traffic Estimation ($0.12/task + $0.0012/domain). [P-snippet] — [DataForSEO pricing](https://dataforseo.com/pricing/dataforseo-labs/dataforseo-google-api)
- Estimated traffic for an individual site can be off by anything from <5% to >1,000%. — [Ahrefs study (JA edition)](https://ahrefs.com/ja/blog/traffic-estimations-accuracy/)
- Off-market practitioners stress that owners sell only to buyers they trust with the site, and that WHOIS-based owner discovery often fails due to privacy protection. — [Crazy Egg: how to buy websites](https://www.crazyegg.com/blog/how-to-buy-websites/); [Ahrefs: buying a website](https://ahrefs.com/blog/buying-a-website/)

### Inferences
- [INFERENCE — proposed checklist; thresholds are mine] **Automatable pre-offer filters (run only on type-matched shortlist):**
  1. **Update-hit detection:** pull 24–36 months of monthly organic estimates; flag a ≥ 40–50% step-down within the 1–2 months following a known update window (Sept 2023 helpful-content update and the March 2024 core+spam update are, from memory, the two that hit small content sites hardest — not source-checked in this session). A hit site is not necessarily a reject — it is cheaper — but pricing must be on *current* traffic and recovery should not be assumed.
  2. **Trend class:** growing / flat / slow decline / collapse; exclude "collapse to near-zero" unless the domain/backlinks are the asset.
  3. **Concentration:** share of traffic on top page and top keyword (flag > 60–70%); branded-keyword share (a site ranking mostly for someone else's brand = trademark risk).
  4. **Trademark/brand-squat domain:** domain contains a third-party brand (regex against a brand list; LLM check). Exclude — legally unsafe to acquire.
  5. **Expired-domain repurposing / PBN:** compare Wayback snapshots (title/topic/language at −1, −3, −5 years) with today's topic via embedding or LLM; flag topic drift, language switch, registration-gap/drop history, anchor-text profile unrelated to current topic, sitewide outbound "sponsored post" links to gambling/crypto/pharma, "write for us / sponsored post" pages with price lists, shared IP/AdSense/GA IDs across many thin sites.
  6. **AI/scaled-content farm:** very high publishing velocity from sitemap lastmod (hundreds of posts/month on a small site), uniform article length/structure, no author entity, generic stock/AI images, LLM `ai_generated_suspected` flag. Given the scaled-content-abuse policy, treat as high risk of future de-indexing.
  7. **Backlink hygiene:** referring-domain count vs traffic, share of links from known link farms/comment spam, sudden RD spikes, exact-match commercial anchors.
  8. **Monetisation presence:** ads.txt + ad scripts / affiliate links / none. "Traffic but no monetisation" = likely hobbyist owner and lower price expectation; "Mediavine/Raptive" implies traffic thresholds that contradict a <10k estimate (check — the estimate may be far too low).
  9. **Technical/ownership:** HTTPS, CMS (WordPress = easy transfer), index status (site: query / presence in SERP DB), domain age, hosting on site-builder subdomains (wixsite, blogspot — harder/impossible to transfer), malware/blacklist flags.
- [INFERENCE] For a 200–10k-visit site the purchase price is small, so deep manual due diligence does not pay per site; the economical design is **automated scoring → email → request GA/GSC read access only from owners who reply**. Real analytics from the owner supersedes all third-party estimates.

### Gaps
- No source retrieved quantifies what share of small content sites lost traffic in the 2023–2026 updates, nor recovery rates.
- Google's own Search Status Dashboard was not fetched; 2026 update dates are from third-party trackers that disagree on some dates.
- Wayback/CDX API limits and bulk-use terms were not checked in this session.
- No validated automatic detector for AI-generated content farms was found; treat any such flag as a heuristic.
- No small-site valuation multiples for late 2026 were researched (outside this task's scope).

---

## 5. Finding and verifying the owner's email at scale

### Takeaway
For small owner-run sites the highest-yield, cheapest source is the site itself (contact/about/imprint pages, mailto, footer, privacy policy — the German-law Impressum must contain an email); WHOIS/RDAP is mostly redacted (~86% of gTLD records redacted or proxied per a 2025-era Interisle figure), and domain-based email finders cost roughly $5–$50 per 1,000 found emails but have unproven find rates on tiny sites — vendor benchmarks range 38–86% and were run on B2B company samples, not blogs.

### Cited Findings

**WHOIS / RDAP**
- Interisle 2021: registrars/registries redacted contact data for **57.3%** of all domains; only **13.5%** of domains had an actual registrant identified in WHOIS. — [Interisle Contact Study 2021](https://interisle.net/insights/contactstudy2021)
- Later Interisle reporting (via trade press): **86.4%** of domain records had redacted or privacy/proxy-protected contact data; identifiable contact data available for **10.8%** of gTLD domains, projected to rise to ~22.5% in 2025 if NIS2 is complied with. [secondary coverage — verify in original] — [DNIB coverage](https://dnib.com/articles/interisle-report-examines-domain-name-contact-data-availability); [Interisle: Domain Registration Data at the Crossroads](https://interisle.net/insights/domainregistrationdata)
- ICANN's Registration Data Policy took effect **21 Aug 2025** (replacing the GDPR-era Temporary Specification); since **28 Jan 2025** gTLD registrars/most registries are no longer required to run WHOIS (RDAP is the channel). — [DNSimple support article](https://support.dnsimple.com/articles/domain-privacy-after-gdpr/)

**Legally mandated on-site contact data**
- Germany, **§ 5 DDG**: an email address is mandatory in the Impressum; a contact form alone is insufficient; a mailbox answering only with an auto-reply violates § 5 DDG (LG München I, 2025); fines up to €50,000 (§ 33 DDG). — [e-recht24](https://www.e-recht24.de/impressum/7641-impressumspflicht-e-mail.html); [IHK Regensburg](https://www.ihk.de/regensburg/fachthemen/recht/online-recht-und-datenschutz/online-recht/pflichtangaben-im-internet-impressum-1394836)
- France, **LCEN (2004)**: mentions légales are mandatory for every site publisher, professional or not; publisher identity and contact details (phone, email) are among required items for companies. — [economie.gouv.fr](https://www.economie.gouv.fr/entreprises/site-internet-mentions-obligatoires); [CMS Law](https://cms.law/fr/fra/legal-updates/editeurs-de-site-internet-soignez-vos-mentions-legales)

**Email-finder prices (snippets; re-verify)**
- **Hunter**: Free 50 credits; **Starter 2,000 credits $49/mo ($34/mo yearly); Growth 10,000 $149 ($104); Scale 25,000 $299 ($209)**. Domain Search = 1 credit per email found; **Bulk Domain Search = 1 credit for up to 10 emails found per domain**; no result = no charge; verification = 0.5 credit; shared credit pool since July 2025. [P-snippet + 3P; one outlier source lists different tier prices] — [Hunter pricing](https://hunter.io/pricing); [Hunter help: plans overview](https://help.hunter.io/en/articles/6001212-plans-overview); [dupple.com breakdown](https://dupple.com/learn/hunter-io-pricing)
- **Snov.io**: Starter **$39/mo for 1,000 credits**; annual billing −25%; 1 credit per verification regardless of result. [3P] — [Capterra listing](https://www.capterra.com/p/182902/Snovio/pricing/); [dupple.com](https://dupple.com/learn/snov-io-pricing)
- **Findymail**: from **$49/mo for 1,000 credits**; charges only for valid results per one comparison (a competitor claims otherwise). [3P, conflicting] — [Prospeo on Findymail pricing](https://prospeo.io/s/findymail-pricing); [Rework comparison](https://resources.rework.com/tools/sales-intelligence/best-email-finder-tools-2026)
- **Prospeo**: Starter **$39/mo for 1,000 credits**; Pro **$199/mo for 20,000 credits** (~$0.01/email). [vendor's own blog] — [Prospeo](https://prospeo.io/s/email-finder-comparison)
- **Tomba**: **$89/mo for 5,000 credits**, pay-per-valid (other Tomba page lists $49/$99/$249 tiers — conflicting). [vendor's own blog] — [Tomba comparison](https://tomba.io/comparison/snov-vs-prospeo)
- **Anymail Finder**: monthly **$29 (400 credits) → $799 (100,000 credits)**; yearly $228 (4,800) → $6,420 (1.2M); bills per valid/verified result; credits roll over while subscribed. [3P] — [scrupp.com](https://scrupp.com/blog/anymail-finder-pricing); [Prospeo review](https://prospeo.io/s/anymail-finder-pricing-reviews-pros-and-cons)
- **Apollo.io**: per-seat — Basic **$49/user/mo annual ($59 monthly)**, Professional $79/$99. [3P] — [Tomba on Apollo pricing](https://tomba.io/blog/apolloio-pricing)
- **Clay**: paid plans reported **$167–$446/mo**; another source puts Launch at $185 for ~1,000 emails/month, up to ~$1,080 for 20,000. [3P, estimates] — [costbench](https://www.costbench.com/compare/clay-vs-apollo/); [landbase](https://landbase.com/blog/clay-pricing)

**Find-rate claims (vendor-run, B2B samples)**
- Anymail Finder's Sept 2025 benchmark: Hunter **37.6%** verified rate, Findymail **75.1%**, Snov.io **46.1%**, Anymail Finder **86.4%** (self-reported). — [Anymail Finder blog](https://anymailfinder.com/blog/email-finder-pricing-models-compared); summarised in [Prospeo comparison](https://prospeo.io/s/email-finder-comparison)
- A Dropcontact benchmark put Anymail Finder's effective enrichment rate at **41.3%**; Reddit-sourced complaints put Hunter find rates at 35–40% with 20–25% bounces after verification. [3P / competitor] — [Prospeo: Anymail Finder vs Hunter](https://prospeo.io/s/anymail-finder-vs-hunter)
- Tomba's blind test: Anymail Finder 78.3% on company-name searches. [competitor] — [Tomba](https://tomba.io/blog/email-finder-comparison)

**Contact availability and reply rates**
- A link-outreach case study notes that only a minority of sites publish an email; usually you find a contact form or social links (anecdotal). — [Mangools](https://mangools.com/blog/email-outreach-tips-for-link-building/)
- Off-market acquisition outreach: 82,035 emails to small-business owners in 2025 → **3.87% reply rate**, 34% of repliers (454) interested in a real conversation. [single vendor-ish source] — [Searchfunder](https://searchfunder.com/post/2025-in-review-what-82000-emails-taught-us-about-off-market-search)
- Backlinko/Pitchbox study: **8.5%** of outreach emails get a response; Adsy 2026 study: avg reply rate 16% by email, 24% on LinkedIn (link-building context). — [Backlinko](https://backlinko.com/email-outreach-study); [Adsy press release](https://www.marketingdive.com/press-release/20261204-21-emails-needed-to-secure-1-backlink-finds-new-study-by-adsy/)
- Website-acquisition cold-email playbook exists (process description). — [playbooks.com](https://playbooks.com/guide/cold-emails/)

**Verification prices (per 10,000; third-party, conflicting)**
- MillionVerifier from **$37/10k** (catch-all/unknown results free); Bouncer **$50–60/10k** (no charge for unknowns, credits don't expire); NeverBounce **$50–80/10k**; ZeroBounce **$64–129/10k** (charges for unknowns). [3P] — [puzzleinbox on MillionVerifier](https://puzzleinbox.com/blog/millionverifier-pricing-guide); [nerdbot comparison](https://nerdbot.com/2026/08/25/7-best-bulk-email-verification-tools-in-2026-price-at-10000-volume-compared/); [reply.io](https://reply.io/blog/best-email-verification-apis/)
- One cited benchmark (10,000 B2B emails): accuracy MillionVerifier 95.8%, NeverBounce 96.9%, ZeroBounce 97.8%; catch-all resolution only 8–15%. [3P] — [Prospeo bulk verification roundup](https://prospeo.io/s/bulk-email-address-verification)

### Inferences
- [INFERENCE] **Cost per 1,000 domains looked up (arithmetic):** Hunter Bulk Domain Search ≤ 1,000 credits ⇒ ≈ **$24.5** (Starter monthly), ≈ $15 (Growth), ≈ $12 (Scale), charged only where emails are found; Prospeo ≈ $39 (Starter) / ≈ $10 (Pro) per 1,000 credits; Snov.io ≈ $39; Findymail ≈ $49; Tomba ≈ $18 (if $89/5,000 is right); Anymail Finder ≈ $72 (smallest plan) down to ≈ $8 (largest monthly) per 1,000 *valid* emails.
- [INFERENCE] **Recommended waterfall (cheapest first):**
  1. **On-site scrape (≈ free):** fetch `/`, footer, and candidate pages by multilingual slug/anchor: contact, contact-us, about, about-us, team, imprint, impressum, legal, legal-notice, privacy, advertise, write-for-us; DE/AT/CH *Impressum, Kontakt, Über uns, Datenschutz*; FR *mentions-legales, contact, à-propos, qui-sommes-nous*; ES *contacto, aviso-legal, quiénes-somos, sobre-nosotros*; IT *contatti, chi-siamo, note-legali*; PT *contato/contacto, sobre, quem-somos*; NL *contact, over-ons, colofon*; PL *kontakt, o-nas, regulamin*; RU/UA *контакты, о-нас, о-проекте, реклама*; TR *iletişim, hakkımızda, künye*; SV/NO/DA *kontakt, om-oss/om-os*; CZ *kontakt, o-nas*. Extract `mailto:`, plain emails, obfuscations (`[at]`, `(at)`, `{dot}`, HTML entities, Cloudflare `data-cfemail` XOR decoding, JS-assembled addresses → use a headless render for misses). Also parse `security.txt`, `ads.txt` contact lines, RSS `<managingEditor>`/`<webMaster>`, JSON-LD `Organization/Person.email`, privacy-policy "data controller" paragraphs, and author pages.
  2. **RDAP** (free): keep only non-redacted, non-proxy emails; expect a low hit rate (≈ 10–15% identifiable per Interisle) but better on some ccTLDs — ccTLD-specific rates not researched here.
  3. **Domain-search finder** (Hunter Bulk Domain Search or a pay-per-valid tool) for the remainder.
  4. **Name + domain pattern guess** (author name from bylines/WP users → firstname@domain) validated by a verifier — only on non-catch-all domains.
  5. **Fallbacks (manual or semi-manual, for higher-value sites only):** contact form submission, X/LinkedIn/Facebook page/Telegram links found on site, GitHub profile for tool sites.
- [INFERENCE] **Role vs personal addresses:** for 200–10k-visit sites the owner usually *is* info@/contact@/admin@/hello@ — do not discard role addresses; rank candidates: (1) named mailbox on the site's domain, (2) role mailbox on the site's domain, (3) free-mail (gmail/outlook/yandex/mail.ru/gmx/web.de/proton) published on the site, (4) finder-supplied address not visible on the site. Exclude abuse@, postmaster@, noreply@, privacy@/dpo@ (legal mailboxes), hosting/registrar/agency/theme-author addresses (check that the email domain ≠ a web agency credited in the footer), and any address that appears on > N different sites in the database unless it is a legitimate portfolio owner (which is itself a useful signal: one owner, many sites → one consolidated offer).
- [INFERENCE] **Personal Gmail addresses:** legitimate and common for solo owners *when published on the site as the contact*; SMTP verification of Gmail is reliable (Google rejects unknown users), but personal mailboxes carry higher legal exposure — an individual's email is personal data under GDPR and ePrivacy rules for unsolicited email to individuals are stricter in several EU states than for corporate mailboxes. Legal review of per-country B2C/B2B cold-email rules is outside this note; flag for the report writer.
- [INFERENCE] **Verification policy:** verify every address not copied directly from the live site; for catch-all domains (very common on small custom domains using cPanel/Workspace catch-all) verifiers return "unknown/accept-all" — send to these only at low volume from a separate sender pool or keep only addresses that were published on-site.
- [INFERENCE] Expected find rate on small content sites is **unknown**; my planning range is 50–70% of type-matched sites yielding at least one usable address after the full waterfall (on-site scrape likely contributing the majority), higher for DE/AT/CH (Impressum), lower for anonymous niche sites. This range is an assumption to be replaced by a pilot.

### Gaps
- **No measured find rate for small blogs/tool sites exists in the sources found.** All benchmarks are B2B company datasets run by competing vendors.
- Hunter, Prospeo, Snov.io, Findymail, Tomba, Anymail Finder, Apollo, Clay live pricing pages could not be fetched; several third-party figures conflict (Tomba, Findymail billing rule, Hunter outlier tiers).
- Clay's per-email waterfall cost (credits per provider in a chain) — not found.
- Voila Norbert pricing — not researched (no results retrieved).
- ccTLD-specific WHOIS openness (e.g. which registries still publish registrant emails) — not researched.
- France: whether a non-professional individual publisher may withhold personal contact details (publishing only the host's details) under LCEN — I believe so from memory but did not retrieve a source.
- Legal compliance of cold acquisition emails per jurisdiction (CAN-SPAM, GDPR/ePrivacy, CASL) — not researched here.

---

## 6. Recommended end-to-end pipeline, cost per 10,000 input domains and expected funnel

### Takeaway
A rules-plus-LLM pipeline built on DataForSEO (traffic), an own crawler (footprints + contact scraping), a small LLM (classification), one domain email finder and one verifier should cost on the order of $30–$120 in variable fees per 10,000 input domains (plus ~$100–$150 of plan minimums) and, under my unvalidated assumptions, yield roughly 300–850 verified owner emails — i.e. 3–8.5% of input — so a 500–2,000 new-emails/day programme needs hundreds of thousands of input domains per month.

### Cited Findings
- DataForSEO Bulk Traffic Estimation: up to 1,000 targets per request at $0.012/task + $0.00012/item; Historical variant $0.12/task + $0.0012/domain; $50 minimum top-up. [P-snippet] — [DataForSEO Labs pricing](https://dataforseo.com/pricing/dataforseo-labs/dataforseo-google-api); [DataForSEO pricing](https://dataforseo.com/pricing)
- Similarweb withholds data for sites under 5,000 visits in the latest month — excludes it from this pipeline. — [Similarweb Data Accuracy](https://support.similarweb.com/hc/en-us/articles/360002219177)
- Median error of organic estimates ≈ 50% (Ahrefs vs GSC, 1,635 sites) — motivates a widened acceptance band. — [Ahrefs study](https://ahrefs.com/blog/traffic-estimations-accuracy)
- Small-model pricing ≈ $0.10 in / $0.50 out per MTok (Haiku 5.5 ≤100K prompt), batch ≈ half. [3P] — [UsagePricing](https://www.usagepricing.com/ai-token-pricing/anthropic/claude-haiku-5-5)
- Hunter Bulk Domain Search: 1 credit per domain with up to 10 emails; no charge when nothing is found; Starter $49/2,000 credits. [P-snippet/3P] — [Hunter pricing](https://hunter.io/pricing)
- Verification ≈ $37–$129 per 10,000 depending on vendor. [3P] — [nerdbot comparison](https://nerdbot.com/2026/08/25/7-best-bulk-email-verification-tools-in-2026-price-at-10000-volume-compared/)
- Off-market outreach benchmark: 3.87% reply rate, ~1/3 of replies genuinely interested (small-business owners, 2025). — [Searchfunder](https://searchfunder.com/post/2025-in-review-what-82000-emails-taught-us-about-off-market-search)

### Inferences
- [INFERENCE] **Pipeline (all steps scriptable; order chosen so the cheapest filters run on the largest set):**
  0. **Normalise & dedupe** input to registrable domains; drop subdomain-hosted sites on platforms (blogspot, wordpress.com, wixsite, medium) unless the buyer wants them; drop obvious gambling tokens in the domain name (cheap first cut).
  1. **Liveness check** (DNS + HTTP GET of homepage, follow redirects): drop dead, parked, redirected-to-other-domain, and for-sale landers. Store HTML.
  2. **Bulk traffic estimate** (DataForSEO, 1,000 per request; main markets or global): keep est. organic **100–20,000**/month (widened band). Keep the raw number.
  3. **Cheap HTML rules** on stored homepage: gambling lexicon/licence footers, parked templates, e-commerce fingerprints, language detection → hard-exclude clear casino/operator/parked/shop.
  4. **Light crawl** of survivors (home + about + contact/imprint + 2–3 latest articles + sitemap/RSS): compute affiliate-link metrics, ad-network scripts, schema types, publishing dates, tool-site signals; extract emails at the same time (the contact scrape is free here).
  5. **LLM classification** (small model, JSON schema from §2) with the rule features in the prompt; keep `media_news`, `content_blog`, `online_tool` (optionally `community_forum`) with `gambling_related=false` and `affiliate_intensity ≤ low/medium` (buyer's choice); route confidence < 0.7 to a second pass.
  6. **Enrichment for the shortlist only:** historical traffic (12–36 months), keyword count, top-page share, referring domains, Wayback topic-drift check, trademark-domain check → risk score and price-band hint (§4).
  7. **Contact waterfall** (§5): on-site emails → RDAP → domain finder → pattern guess; choose one best address per site (plus one alternate); group sites by shared owner email/AdSense ID.
  8. **Verify** addresses; segment valid / catch-all / invalid; tag language and country for templating.
  9. **Hand-off** to sender with fields: domain, site type, topic, language, est. traffic, trend class, owner name (if any), email, email source, confidence, risk flags.
- [INFERENCE] **Variable cost per 10,000 input domains (my arithmetic; assumes own crawler on a VPS):**
  | Step | Volume | Cost |
  |---|---|---|
  | Liveness + homepage fetch (own crawler; optional proxies) | 10,000 | ~$0–5 |
  | Bulk traffic estimate (×1 location set; multiply by number of markets queried) | 10,000 | ~$1.3 (≈$6.6 for 5 markets) |
  | Light crawl (5–8 pages/site) | ~2,500 sites | ~$0–10 (own crawler) |
  | LLM classification (~$0.5–1.1 per 1,000) | ~2,500 | ~$1.5–3 |
  | Historical traffic + extra SEO metrics | ~1,000 | ~$1.5–5 |
  | Email finder for sites without on-site email (Hunter bulk ≈ $12–25 per 1,000 found) | ~400–600 lookups | ~$5–15 |
  | Verification ($4–13 per 1,000) | ~800–1,200 emails | ~$3–15 |
  | **Total variable** | | **≈ $15–60** (≈ $30–120 with scraping-API/proxy use and multi-market traffic calls) |
  Fixed/minimum outlays: DataForSEO $50 top-up; Hunter $49/mo (or pay-per-valid alternative); verifier pack; optional Ahrefs $129–$249/mo for manual shortlist checks. Engineering time dominates the real cost.
- [INFERENCE] **Planning funnel per 10,000 input domains (ASSUMPTIONS, not data — the shape depends entirely on where the database came from; if it was built from gambling/affiliate link sources, the type-match rate will be far lower):**
  | Stage | Assumed pass rate | Remaining |
  |---|---|---|
  | Input | — | 10,000 |
  | Live, non-parked | 80–90% | 8,000–9,000 |
  | Est. traffic in widened band | 25–35% | 2,000–3,000 |
  | Type match (media/content/tool, not affiliate/casino) | 35–50% | 700–1,500 |
  | Passes risk filters (not PBN/trademark/collapsed) | 70–85% | 500–1,250 |
  | ≥ 1 owner email found | 60–75% | 300–950 |
  | Verified deliverable (or on-site-published) | 85–90% | **≈ 300–850** |
  With a 3–9% reply rate (range of cited outreach benchmarks) that is roughly 10–75 replies per 10,000 input domains.
- [INFERENCE] **Capacity implication for the stated plan (500–2,000 new cold emails/day):** one contact per site means 500–2,000 *new qualified sites per day*, i.e. ~11,000–44,000 per month (22 sending days). At a 3–8.5% input-to-verified yield this requires roughly **130,000–1,500,000 input domains per month**. The database size and its type mix — not tooling cost — will be the binding constraint; follow-up emails in a sequence also consume daily sending volume. If the database is smaller, either lower daily volume or widen criteria (traffic band, allow light-affiliate content sites).
- [INFERENCE] **Pilot before scale:** run 500 random domains through the full pipeline, hand-label 200 for type, and measure (a) traffic-band match, (b) classifier precision/recall on affiliate/casino exclusion, (c) email find rate by source, (d) bounce rate on a 100-email test. Replace every assumed percentage above with measured values.

### Gaps
- All funnel rates are assumptions; nothing in the retrieved sources measures them for this kind of database.
- The composition, size and origin of the buyer's database (and what the service on "port 3035" on their Mac exposes) are unknown to me; the pipeline assumes a flat list of domains.
- Scraping-API/proxy prices were not researched; "own crawler ≈ $0" assumes modest volume and tolerance for some blocked fetches (Cloudflare-protected sites need a headless/proxy fallback).
- Legal review (GDPR/ePrivacy for scraping and emailing personal addresses, per-country cold-email rules) is not covered.
- Because primary pricing pages were unreachable from this session, **every price must be re-verified on the live vendor page**; hosts to allow or check manually: dataforseo.com, ahrefs.com, hunter.io, prospeo.io (confirmed blocked), plus semrush.com, similarweb.com, snov.io, findymail.com, tomba.io, anymailfinder.com, klazify.com, platform.claude.com.
