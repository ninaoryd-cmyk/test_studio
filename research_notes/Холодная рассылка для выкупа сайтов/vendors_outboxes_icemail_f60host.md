# Vendor profiles: Outboxes (SMTP), Icemail (Google), Icemail (Microsoft), F60Host — cold-email mailbox supply, state as of 23 Dec 2026

**Method caveat (read first).** Observation date for everything below: **2026-12-23**. Direct page fetches of `outboxes.io`, `icemail.ai`, `f60host.com` and `toolradar.com` were blocked by this session's network allow-list, and `reddit.com` is not accessible to the search tool. All "vendor page" facts below were therefore read from **search-engine extracts of the vendors' own pages** (domain-restricted searches), not from a full page load. They are the vendors' own words but could be truncated; every price should be re-checked at checkout. Labels used: **[VENDOR]** = vendor's own page via search extract; **[3P]** = third-party claim (competitor blogs are flagged as biased); **[INFERENCE]** = my reasoning. Vendor identity confirmed: Outboxes = **outboxes.io**; Icemail = **icemail.ai**; F60Host = **f60host.com** (F60HOST LLP).

## 1. What exactly is sold (real Google/Microsoft seats vs private SMTP; IP model; F60Host product type and acceptable use)

### Takeaway
Outboxes sells private SMTP/IMAP mailboxes on its own servers in Germany (shared IPs by default, a dedicated IP once you have 20 live domains) — not Google or Microsoft seats. Icemail sells Google Workspace and Microsoft 365 mailboxes (plus a separate per-domain "M365 Azure" product and an IMAP/SMTP product); F60Host is an India-based Google Workspace reseller and domain seller, not a VPS/SMTP host, with a separate "pre-warmed Google Workspace accounts" product aimed at Instantly/Smartlead users.

### Cited Findings
**Outboxes (outboxes.io)**
- [VENDOR] Self-description: "private SMTP mailboxes for cold email, hosted in Germany"; homepage title "Email accounts for Instantly & Smartlead". — [Outboxes About](https://outboxes.io/about/); [Outboxes home](https://outboxes.io/)
- [VENDOR] Mailboxes run on the company's own servers in Germany; they are private SMTP mailboxes, not Google Workspace or Microsoft 365 seats. — [Outboxes About](https://outboxes.io/about/); [Outboxes vs InboxKit](https://outboxes.io/compare/inboxkit/)
- [VENDOR] IP model: accounts begin on shared IPs; a dedicated IP is included at no extra cost for every 20 live paid sending domains; extra IPs cost €9 / $10 each per month before tax. The comparison page lists the IP model simply as "Shared". — [Outboxes home](https://outboxes.io/); [Outboxes vs InboxKit](https://outboxes.io/compare/inboxkit/)
- [VENDOR] Explicitly out of scope: no sending platform, no lead lists, no campaign management, no pre-warmed accounts, no inbox-placement guarantee, no promise of open rates. — [Outboxes About](https://outboxes.io/about/)
- [3P] Toolradar (aggregator) describes Outboxes as SMTP and IMAP mailboxes hosted in Germany for teams that already use a sequencer, warm-up runs in your sequencer; pricing check dated 14 Dec 2026 citing outboxes.io/pricing. — [Toolradar: Outboxes](https://toolradar.com/tools/outboxes)

**Icemail — Google Workspace product (icemail.ai)**
- [VENDOR] Homepage: "Cold Email Mailboxes & Domain Setup from $2.5"; Google or Microsoft mailboxes with DKIM, SPF, DMARC set up automatically. — [Icemail home](https://icemail.ai/)
- [VENDOR] Help center lists Google Workspace and Microsoft 365 mailboxes at $2.50/mailbox/month, "US IP". — [Icemail FAQs: Subscription and Plans](https://icemail.ai/help/articles/55-%F0%9F%93%A6faqs-subscription-and-plans-at-icemailai); [Icemail blog: US IP Google Workspace mailboxes](https://icemail.ai/blog/us-ip-google-workspace-mailboxes-from-icemail)
- [3P, reviewer inference, unconfirmed] Reviewers question how the low price is possible: one says it "may indicate EDU/Azure rather than full business-licensed accounts", another says the price comes "through the cheap reseller channel, which means India-origin accounts rather than Google's direct channel". Which of the listed reviews made which statement was not individually confirmed. — [Nerdy Joe review](https://nerdyjoe.com/blog/icemail-review/); [Aerosend review](https://www.aerosend.io/review/icemail/); [Primeforge review (competitor)](https://www.primeforge.ai/blog/icemail-review); [Maildoso review (competitor)](https://maildoso.ai/blog/tools/icemail)
- [3P] Icemail holds mailbox credentials and Microsoft login codes, and 2FA cannot be turned off (reported in the same cluster of third-party reviews). — [Nerdy Joe review](https://nerdyjoe.com/blog/icemail-review/); [Aerosend review](https://www.aerosend.io/review/icemail/)

**Icemail — Microsoft 365 product**
- [VENDOR] Two different Microsoft products: (a) Microsoft 365 mailboxes sold per mailbox ($2.50; older blog posts say $3.00); (b) "M365 Azure" billed per domain — pricing page "$29/Domain/month, 50 mailboxes per domain"; other Icemail pages say "$30/domain/month" and "100 mailboxes per domain". — [Icemail pricing](https://icemail.ai/pricing); [Icemail FAQs: Subscription and Plans](https://icemail.ai/help/articles/55-%F0%9F%93%A6faqs-subscription-and-plans-at-icemailai); [Icemail's own "review 2026" blog](https://icemail.ai/blog/icemail-review-2026-features-pricing-and-honest-pros-and-cons)
- [VENDOR] Icemail FAQ: Microsoft 365 is "stronger for Outlook/Office 365 recipients and cheaper at high mailbox counts via Azure". — [Icemail FAQs](https://icemail.ai/faqs)
- [VENDOR] Icemail also sells IMAP/SMTP mailboxes: one page says $18/domain/month, dedicated isolated IP, 10 mailboxes/domain, 25 emails/day per mailbox, 250 sends/domain/day; the pricing page says $49/month for 2 domains (30 mailboxes, 600 emails/day). The two pages conflict. — [Icemail IMAP/SMTP page](https://icemail.ai/imap-smtp-mailboxes-for-cold-outreach); [Icemail pricing](https://icemail.ai/pricing)
- [3P, conflicting] Puzzle Inbox (competitor) says Icemail is "Google Workspace only, no Microsoft Outlook 365" — contradicted by Icemail's own pricing page. — [Puzzle Inbox: Icemail](https://puzzleinbox.com/tools/icemail); contradicted by [Icemail pricing](https://icemail.ai/pricing)

**F60Host (f60host.com, F60HOST LLP)**
- [VENDOR] Site titles: "F60Host LLP - Google Workspace Reseller & Cloud Directory Provider" and "F60HOST LLP - Lowest Prices for Google Workspace and Domains"; describes itself as "one of the Google Cloud Partner certified Google Workspace Resellers in India", authorized distributor with offices in Mumbai. — [F60Host home](https://f60host.com/); [F60Host reseller page](https://f60host.com/google-workspace-reseller-usa.php)
- [VENDOR] Two relevant products: (1) standard Google Workspace seats (homepage: $1.90/month mailbox, free setup, domain $10/year); (2) "Pre-warmed Google Workspace Email Accounts" sold as a package of one domain + five prewarmed accounts, connected to Instantly or Smartlead after purchase. — [F60Host home](https://f60host.com/); [F60Host pre-warmed page](https://f60host.com/pre-warmed-google-workspace-email-accounts.php); [F60Host store: prewarmed-email](https://f60host.com/members/store/prewarmed-email)
- [VENDOR] Terms mention both "Google Workspace and Microsoft 365 business email" as non-refundable services, but no Microsoft 365 cold-email product or price was found. — [F60Host Terms and Conditions](https://www.f60host.com/terms-condition.php)
- [VENDOR] Suspension article: emails "may be suspended or disabled due to excessive sending volumes, spam complaints, or suspicious activity"; reconnecting requires contacting support and carries a fee tied to their "Email Connect" setup price; phone verification after an automatic suspension must be done by the client. — [F60Host KB: What if my Email gets Suspended?](https://f60host.com/members/knowledgebase/9/6.-What-if-my-Email-gets-Suspended.html)
- [3P, competitor blogs] F60 "provides standard Google Workspace accounts but is not specifically designed for cold email"; no warm-up, OAuth automation or deliverability tooling on the standard seats; most reviews say it is Google Workspace only (no Microsoft). — [LiteMail review (competitor)](https://litemail.ai/blog/f60-host-review); [Puzzle Inbox review (competitor)](https://puzzleinbox.com/blog/f60-host-review/); [Primeforge alternatives (competitor)](https://www.primeforge.ai/blog/f60-host-alternatives)

### Inferences
- [INFERENCE] F60Host is not a hosting/VPS/SMTP relay provider in any sense useful here: nothing in its indexed pages offers VPS, dedicated IPs or SMTP relays. Its only cold-email-relevant goods are (a) cheap real Google Workspace seats and (b) prewarmed Google accounts.
- [INFERENCE] F60Host has no published acceptable-use clause that explicitly permits cold email, but selling prewarmed accounts that it connects to Instantly/Smartlead shows de facto tolerance. Google's own Workspace/Gmail bulk-sender and spam policies still apply to every seat regardless of reseller, and F60's own suspension article puts the suspension risk on the buyer.
- [INFERENCE] Because Icemail keeps credentials/2FA under its control, its Google and Microsoft mailboxes most likely sit in tenants/admin consoles administered by Icemail (or its upstream reseller), not in a tenant you own. That means losing the vendor relationship likely means losing the mailboxes.
- [INFERENCE] Outboxes is the only one of the four where the sending IPs and MTA belong to the vendor; placement at Gmail/Outlook depends on the reputation of a small, new IP pool rather than on Google/Microsoft's shared outbound reputation.

### Gaps
- Whether Icemail is itself an authorized Google/Microsoft reseller, or buys through an upstream reseller/EDU/nonprofit/trial channel, is not stated on any page I could read. Unverified reviewer speculation only.
- Exact technical nature of Icemail "M365 Azure" (single tenant per customer? shared tenant? SMTP AUTH vs OAuth?) not found.
- F60Host's full acceptable-use policy and "Daily Sending Limits for Prewarmed Email Accounts" article exist but their text was not retrievable.
- Outboxes' terms of service / acceptable-use page was not surfaced by search.

## 2. Price per mailbox, tiers, minimums, discounts, setup fees, domain cost, billing, refund/replacement

### Takeaway
List prices (observed 23 Dec 2026 via search extracts): Outboxes ≈ $0.90/mailbox at 25–99 and $0.70 at 250–500, no setup fee, domains extra (~€13/yr); Icemail Google and Microsoft $2.50/mailbox (a "limited deal" against a stated regular $3.50), 5-mailbox minimum on the first order per provider, domains listed at $18; F60Host standard Google seats $1.90/mo (promo-code price; other pages show $1.5 and $2.2) and prewarmed accounts $5/mo (one store listing says $2.5). Refund terms are strict at all three; Icemail and F60Host pages contradict themselves on several numbers.

### Cited Findings
**Outboxes**
- [VENDOR] Tiers: €1.70 (US$2) per inbox/month at 3 inboxes; €0.78 (US$0.90) at 25–99 inboxes; €0.67 (US$0.70) at 250–500; above 500 = quote. Minimum 3 inboxes (€5.10 / US$6 a month). Prices exclude VAT; no setup or platform fee. — [Outboxes home](https://outboxes.io/); [Outboxes About](https://outboxes.io/about/)
- [VENDOR] Starting bundle on the comparison page: 25 private accounts on 5 domains from €19.50 / $22.50 per month; domains and VAT extra (table labelled "checked 17 December 2026"). — [Outboxes vs InboxKit](https://outboxes.io/compare/inboxkit/)
- [VENDOR] Domains registered through Outboxes are extra; the price of each new domain is shown before payment; homepage example "5 new domains, first year: from €66.85" (≈ €13.37 per domain per year by my arithmetic). — [Outboxes home](https://outboxes.io/)
- [VENDOR] Warm-up: 5 active days of managed warm-up included; ongoing warm-up is a paid add-on at €0.99 / $0.99 per inbox per month before tax, with volume discounts. — [Outboxes home](https://outboxes.io/)
- [VENDOR] Refund: 14-day money-back on the first month of the mailbox plan; domain registrations excluded; refused orders refunded in full. — [Outboxes home](https://outboxes.io/)
- [VENDOR] Burned domain: mailboxes are rebuilt on a new domain for free; customer pays only for the new domain. — [Outboxes About](https://outboxes.io/about/)
- [3P] Toolradar lists "From $0.90/mo per seat", up to 5 mailboxes per domain, checked 14 Dec 2026. — [Toolradar: Outboxes](https://toolradar.com/tools/outboxes)

**Icemail (Google and Microsoft)**
- [VENDOR] Google Workspace and Microsoft 365: $2.5 per mailbox per month, described in Icemail's own blog as a limited deal against a regular $3.5 ("thirty Google mailboxes cost $75 per month at the limited $2.5 rate and $105 at the regular $3.5 rate"). Older Icemail blog posts list Microsoft 365 at $3.00. — [Icemail pricing](https://icemail.ai/pricing); [Icemail "review 2026" blog](https://icemail.ai/blog/icemail-review-2026-features-pricing-and-honest-pros-and-cons); [Icemail vs Mailforge vs Mailscale](https://icemail.ai/blog/icemail-vs-mailforge-vs-mailscale-which-is-the-best)
- [VENDOR] M365 Azure: $29/domain/month (pricing page) vs $30/domain/month (help center); 50 vs 100 mailboxes per domain depending on the page. — [Icemail pricing](https://icemail.ai/pricing); [Icemail FAQs: Subscription and Plans](https://icemail.ai/help/articles/55-%F0%9F%93%A6faqs-subscription-and-plans-at-icemailai)
- [VENDOR] Pre-warmed Google/Microsoft mailboxes: $5 (some pages) or $6 (FAQ); non-refundable once provisioned; non-renewable 12-month lifespan. — [Icemail FAQs](https://icemail.ai/faqs); [Icemail KB: Pre-warmed mailboxes guide](https://icemail.ai/help/articles/74-%F0%9F%94%A5-pre-warmed-mailboxes-in-icemail-complete-guide)
- [VENDOR] Domains "listed at $18 each on the pricing page, so confirm the billing period when you order" (Icemail's own blog wording). — [Icemail "review 2026" blog](https://icemail.ai/blog/icemail-review-2026-features-pricing-and-honest-pros-and-cons)
- [VENDOR] Minimum: 5 mailboxes on the first order of each provider (Google and Microsoft counted separately); afterwards single mailboxes can be added. An older comparison blog says "no minimum purchase requirement". — [Icemail pricing](https://icemail.ai/pricing); [Icemail vs Mailforge vs Mailscale](https://icemail.ai/blog/icemail-vs-mailforge-vs-mailscale-which-is-the-best)
- [VENDOR] Billing: recurring monthly; monthly or yearly billing selectable; "purchased licenses are billed even if unallocated or unused"; site also says "no subscription and no lock-in" (conflict). Wallet balance cannot be refunded to the original payment source. — [Icemail KB: Buy additional mailboxes](https://icemail.ai/help/articles/30-%F0%9F%9B%92how-to-buy-additional-mailboxes-in-icemail); [Icemail Billing FAQ](https://icemail.ai/help/articles/101-billing-faq-renewals-auto-renew-auto-top-up-and-payment-issues); [Icemail refund policy](https://icemail.ai/refund-policy)
- [VENDOR] Refunds only for undelivered mailboxes, unresolved provisioning defects, or duplicate/erroneous charges. Once a mailbox is provisioned and used (accessed, configured, connected to a sending tool or sent from) it is not refundable; "deliverability-based refund requests will not be accepted". Domain blacklisting must be reported within 24 hours of delivery and does not automatically entitle to refund or replacement. — [Icemail refund policy](https://icemail.ai/refund-policy); [Icemail KB: Refund & Cancellation Policy](https://icemail.ai/help/articles/48-%F0%9F%93%84refund-and-cancellation-policy-icemailai)
- [VENDOR, conflicting with the above] A marketing page says flagged or underperforming mailboxes are replaced for free. — [Icemail Mailreef-alternative page](https://icemail.ai/mailreef-alternative)
- [VENDOR] Black Friday 2026 purchases are non-refundable; M365 Azure and IMAP/SMTP were excluded from the sale. — [Icemail Black Friday 2026](https://icemail.ai/black-friday-sale)
- [3P, competitor] LiteMail also reports $2.50 as a limited deal vs regular $3.50 and calls the model pay-as-you-go. — [LiteMail: Icemail review](https://litemail.ai/blog/icemail-review)

**F60Host**
- [VENDOR] Standard Google Workspace: homepage "$1.90 / month" mailbox with free setup and "$10 / year" domain; other F60 pages show "$1.5 USD" with a "Bulk Order?" prompt and a Business Starter offer at "$2.2". — [F60Host home](https://f60host.com/); [F60Host reseller page (USA)](https://f60host.com/google-workspace-reseller-usa.php); [F60Host reseller page (Chicago)](https://www.f60host.com/google-workspace-reseller-chicago.php)
- [VENDOR] Prewarmed accounts: "$5 per email" per month plus domain "$15 per domain (purchased annually)"; an older version of the same guide says $12 per domain; the store listing describes five prewarmed emails at "$2.5 per user", ".co" domain, "(No Admin)", "NO Refunds | Auto Renews". — [F60Host KB: Pricing Guide for Prewarmed Email Accounts](https://f60host.com/members/knowledgebase/7/2.-Pricing-Guide-for-Prewarmed-Email-Accounts.html); [F60Host store: prewarmed-email](https://f60host.com/members/store/prewarmed-email)
- [VENDOR] One FAQ version states a minimum order of 30 email accounts, "which may vary by plan". — [F60Host KB: Terms & Refund Policies](https://f60host.com/members/knowledgebase/11/Terms-and-Refund-Policies.html?language=swedish)
- [VENDOR, self-contradictory] Refunds: the refund-policy page gives 30 days for annual plans and 48 hours for monthly plans but lists Google Workspace Email among non-refundable products; the terms page says no refunds, no exceptions (including Google Workspace and Microsoft 365 email); the cancellation article says all prewarmed plans are non-refundable. — [F60Host refund policy](https://f60host.com/members/refund-policy.php); [F60Host Terms and Conditions](https://www.f60host.com/terms-condition.php); [F60Host KB: Cancellation Policy](https://f60host.com/members/knowledgebase/10/5.-Cancellation-Policy.html)
- [VENDOR] Replacement for a suspended address: one language version of the terms page says F60 "can offer a replacement by removing the old email and create a new one", no refund; the clause was not visible in another language version. — [F60Host KB: Terms & Refund Policies (Farsi version)](https://f60host.com/members/knowledgebase/11/Terms-and-Refund-Policies.html?language=farsi)
- [3P, competitor] Prewarmed billing is monthly or quarterly with the domain billed yearly; five inboxes on one domain is the practical minimum pack. — [LiteMail: F60 Host review](https://litemail.ai/blog/f60-host-review)
- [3P, competitor] One reviewer reports the seat price rising from $3.54 to $4.50 per mailbox after 12 months. — [Maildoso ranking (competitor)](https://maildoso.ai/ultimate-ranking)

### Inferences
- [INFERENCE] Outboxes' tier for 100–249 inboxes was not visible; it must lie between $0.70 and $0.90. Tier for 4–24 inboxes also not visible (between $0.90 and $2.00).
- [INFERENCE] Icemail's $18 per domain is most likely a yearly registration price (that is what .com registration costs elsewhere), but Icemail's own blog tells buyers to "confirm the billing period", so treat it as unverified.
- [INFERENCE] F60Host's $1.90 is a promotional/first-term reseller price for Business Starter; the 3P report of a jump to ~$4.50 after 12 months is plausible because Google list price for Business Starter is far higher than $1.90. Budget for a renewal increase or for re-provisioning new seats annually.
- [INFERENCE] None of the three offers a real "burned mailbox" money-back guarantee. Outboxes rebuilds on a new domain free (you pay the domain); Icemail's written policy refuses deliverability refunds; F60Host may swap a suspended address but charges a reconnect fee.

### Gaps
- Outboxes: price for the 100–249 tier, exact per-domain price by TLD, whether non-EU customers pay VAT (prices are quoted ex-VAT; company is Luxembourg-based).
- Icemail: whether $2.50 is still a "limited" rate or permanent; whether BYO domains are accepted and at what fee; yearly discount size; wallet minimum top-up.
- F60Host: the actual checkout price per seat for a 50–150 seat order, renewal price, whether the 30-account minimum applies to the $1.90 plan, and whether BYO domains carry a fee.

## 3. Setup automation and bulk connection to Instantly / Smartlead / EmailBison / PlusVibe

### Takeaway
Icemail is the most automated (auto DNS incl. MX, minutes-level provisioning by its own claim, one-click OAuth export to Instantly/Smartlead/ReachInbox, an API/MCP that can push to Instantly/Smartlead/Bison). Outboxes sets up SPF/DKIM/DMARC plus a tracking domain and hands over a ready CSV for Instantly and Smartlead (generic SMTP/IMAP CSV for anything else), delivering next working day. F60Host is the least automated: standard seats are DIY, and for prewarmed accounts F60 staff connect them by OAuth into your Instantly/Smartlead account.

### Cited Findings
**Outboxes**
- [VENDOR] Sets up and tests the domain records: SPF, DKIM, DMARC and a tracking domain. — [Outboxes home](https://outboxes.io/)
- [VENDOR] Provides a prepared CSV — "one file that adds all your accounts to Instantly or Smartlead at once"; for other tools supplies SMTP/IMAP details and a generic CSV (named: Saleshandy, ReachInbox, Snov.io, lemlist, Smartreach, Mailshake, Reply.io). — [Outboxes home](https://outboxes.io/)
- [VENDOR] Delivery: mailboxes arrive next working day for orders before 14:00 CET, once setup details and DNS are ready. — [Outboxes home](https://outboxes.io/)
- [VENDOR] When migrating, "sending reputation and warm-up history do not move", so keep the current setup until new accounts are connected and warmed. — [Outboxes vs InboxKit](https://outboxes.io/compare/inboxkit/)

**Icemail (Google and Microsoft)**
- [VENDOR] Automatically configures SPF, DKIM, DMARC and MX for every mailbox; comparison table claims setup in "minutes" vs 24–48 hours elsewhere; blog claims about 10 minutes. — [Icemail KB: Introducing Icemail](https://icemail.ai/help/articles/66-%F0%9F%9A%80-introducing-icemail-cold-email-infrastructure-simplified); [Icemail home](https://icemail.ai/)
- [VENDOR] Export flow: select mailboxes → "Export Mailboxes" → choose platform → log in; exports run automatically. Only platforms offering OAuth-based connection are fully supported by one-click export; Instantly, Smartlead and ReachInbox are in that group. Unlimited exports on paid plans; exports to trial accounts of the receiving platform are not supported. — [Icemail KB: Export to other platforms](https://icemail.ai/help/articles/40-%F0%9F%8C%90export-icemail-mailboxes-to-other-platforms); [Icemail KB: Supported third-party platforms](https://icemail.ai/help/articles/43-%F0%9F%94%97third-party-platforms-supported-by-icemail-for-mailbox-exports); [Icemail KB: Connect to Smartlead](https://icemail.ai/help/articles/35-%F0%9F%94%97connect-your-icemail-mailboxes-to-smartlead)
- [VENDOR] API & MCP page: provision mailboxes programmatically and push them to "Instantly / Smartlead / Bison". — [Icemail API & MCP](https://icemail.ai/icemail-api)
- [VENDOR] Icemail does not perform manual verification steps (2FA, phone verification) on the customer's behalf for app-password style connections. — [Icemail KB: Supported third-party platforms](https://icemail.ai/help/articles/43-%F0%9F%94%97third-party-platforms-supported-by-icemail-for-mailbox-exports)
- [3P] Reviewers report DNS and mailboxes active within ~30 minutes / "ready in minutes". — [Nerdy Joe review](https://nerdyjoe.com/blog/icemail-review/); [Aerosend review](https://www.aerosend.io/review/icemail/)

**F60Host**
- [VENDOR] Prewarmed accounts: after purchase the buyer sends Instantly/Smartlead account details and F60 connects the mailboxes via OAuth. — [F60Host KB: How to purchase Prewarmed Email accounts](https://f60host.com/members/knowledgebase/6/3.-How-to-purchase-Prewarmed-Email-accounts.html)
- [VENDOR, self-contradictory] Admin access: homepage FAQ says clients get full admin control; the knowledgebase says prewarmed clients get the email accounts "but not the domain or admin settings (Admin Console)"; store listing says "(No Admin)". — [F60Host home](https://f60host.com/); [F60Host KB: Introduction to Prewarmed Email Accounts](https://f60host.com/members/knowledgebase/1/1.-Introduction-to-Prewarmed-Email-Accounts.html); [F60Host store: prewarmed-email](https://f60host.com/members/store/prewarmed-email)
- [VENDOR] Offers both a "regular Google Workspace subscription without DFY domain setup" and, by implication, a done-for-you domain-setup option. — [F60Host reseller page](https://www.f60host.com/google-workspace-reseller-new-york.php)
- [3P, competitor blogs, conflicting] Puzzle Inbox and Primeforge list manual SPF/DKIM/DMARC as a drawback; Maildoso says F60 sets up DNS for free; Puzzle Inbox says standard Workspace accounts come with admin access. — [Puzzle Inbox: cheapest Google Workspace](https://puzzleinbox.com/blog/cheapest-google-workspace-for-cold-email/); [Primeforge alternatives](https://www.primeforge.ai/blog/f60-host-alternatives); [Maildoso ranking](https://maildoso.ai/ultimate-ranking); [Puzzle Inbox review](https://puzzleinbox.com/blog/f60-host-review/)

### Inferences
- [INFERENCE] EmailBison and PlusVibe: Outboxes does not name either, but both accept SMTP/IMAP accounts by CSV, so the generic CSV should work (unverified). Icemail names "Bison" in its API push list; PlusVibe was not found in the extracts — check the "supported platforms" article. F60Host standard seats would have to be connected by you via Google OAuth, one mailbox at a time or with a third-party OAuth automation tool; F60 offers nothing for EmailBison/PlusVibe.
- [INFERENCE] For 50–150 Google mailboxes, F60Host standard seats imply meaningful manual work (domain purchase, DNS, user creation, profile photos, OAuth into the sequencer) unless you own admin access and script it; Icemail removes that work.
- [INFERENCE] Profile names/photos, domain forwarding and custom tracking domain for Icemail are very likely supported (standard in this product class) but were not visible in the extracts; treat as unverified.

### Gaps
- Icemail: domain forwarding, profile photo handling, custom tracking domain, PlusVibe support — not confirmed.
- Outboxes: domain forwarding, profile names/photos, any API; whether BYO domains require delegating nameservers.
- F60Host: what the paid DFY domain setup includes and costs; the "Email Connect" fee amount.

## 4. Recommended or enforced limits (mailboxes per domain, emails per mailbox per day, warm-up)

### Takeaway
Outboxes: 3–5 mailboxes per domain, up to 30 sends/day per mailbox after warm-up, vendor-enforced daily caps on new domains. Icemail: recommends 2–3 mailboxes per domain and gives two conflicting daily figures (15 cold + 15 warm-up vs 30–50 cold after warm-up); standard mailboxes need ~14 days of warm-up. F60Host prewarmed: starts at 5/day per mailbox rising to 20/day; five mailboxes per domain per pack.

### Cited Findings
- [VENDOR] Outboxes: 3 / 4 / 5 mailboxes per domain; up to 30 sends a day per mailbox after warm-up; daily sending limits applied on each mailbox to protect new domains; delivery to Gmail and Outlook is re-checked when warm-up ends; "check inbox placement before increasing volume". — [Outboxes About](https://outboxes.io/about/); [Outboxes home](https://outboxes.io/)
- [VENDOR] Outboxes: warm-up not included in the base price beyond 5 active days; otherwise runs in your sequencer. — [Outboxes vs InboxKit](https://outboxes.io/compare/inboxkit/); [Outboxes home](https://outboxes.io/)
- [VENDOR] Icemail: recommended 15 emails/day cold + 15 emails/day warm-up for Google and Microsoft; warns against more than 2–3 mailboxes per domain. — [Icemail KB: FAQs, Mailbox Management](https://icemail.ai/help/articles/54-%F0%9F%93%AC-faqs-mailbox-management-in-icemailai)
- [VENDOR, conflicting] Icemail FAQ: after warm-up a safe ceiling is 30–50 cold emails per mailbox per day. — [Icemail FAQs](https://icemail.ai/faqs)
- [3P] Standard Icemail mailboxes need about 14 days of warm-up despite "pre-warmed" wording on one page. — [Nerdy Joe review](https://nerdyjoe.com/blog/icemail-review/); [Aerosend review](https://www.aerosend.io/review/icemail/)
- [VENDOR] Icemail M365 Azure: 50 (pricing page) or 100 (other pages) mailboxes per domain. — [Icemail pricing](https://icemail.ai/pricing); [Icemail FAQs: Subscription and Plans](https://icemail.ai/help/articles/55-%F0%9F%93%A6faqs-subscription-and-plans-at-icemailai)
- [VENDOR] F60Host prewarmed: accounts start with 5 emails per day per email ID, gradually increasing to 20 per day; marketed as "start sending without waiting for 2 weeks". — [F60Host store: prewarmed-email](https://f60host.com/members/store/prewarmed-email); [F60Host pre-warmed page](https://f60host.com/pre-warmed-google-workspace-email-accounts.php)
- [3P] General practitioner guidance in vendor blogs ranges from 15 to 50 cold emails per mailbox per day; one guide gives 18–22/day for Google Workspace and 11–14/day for private SMTP. — [Leadyra comparison](https://leadyra.com/google-workspace-vs-microsoft-365-vs-smtp-which-delivers-better); [Genflows comparison](https://www.genflows.com/blog/google-workspace-vs-microsoft-365-cold-email-2026); [sbl.so comparison](https://sbl.so/email/smtp-vs-google-workspace-cold-email-2/)

### Inferences
- [INFERENCE] Capacity planning at conservative real-world rates (15 cold/day on Google/Microsoft seats, 15–20/day on Outboxes SMTP, 20/day ceiling on F60 prewarmed): 50 mailboxes ≈ 750–1,000 cold/day; 100 ≈ 1,500–2,000; 150 ≈ 2,250–3,000. The 500–2,000/day target therefore needs roughly 35–135 mailboxes, matching the 50–150 plan.
- [INFERENCE] Icemail's "2–3 mailboxes per domain" means 17–50 domains for 50–150 mailboxes, which matches the planned 20–50 domains; Outboxes at 5 per domain needs only 10–30 domains.
- [INFERENCE] Per-mailbox volume on Icemail M365 Azure (50–100 mailboxes on one domain) must be very low per mailbox for the domain to survive; no vendor figure was found, so do not plan capacity on it without a test.

### Gaps
- F60Host: no published limits for standard (non-prewarmed) seats; the "Daily Sending Limits" article text was not retrievable.
- Icemail: no stated daily limit for M365 Azure mailboxes; conflict between 15/day and 30–50/day guidance unresolved.

## 5. Deliverability evidence and complaints (independent tests, Reddit, Trustpilot/G2, suspensions, blacklisting, support/billing)

### Takeaway
There is no independent inbox-placement test for any of the four. Outboxes has zero independent reviews (brand appears to be weeks old); Icemail has a small Trustpilot base (about 4.0–4.2 from 10–16 reviews) with good support feedback but specific reports of Spamhaus listings during warm-up, repeated disconnects and lost DNS records; F60Host has 9 Trustpilot reviews (~4.0–4.2) and its harshest criticism comes from competitor blogs. Published SMTP-vs-Google/Microsoft comparisons are all vendor-authored and contradict each other.

### Cited Findings
**Outboxes**
- [VENDOR] No inbox-placement guarantee; no published placement rates; vendor says it re-checks delivery to Gmail and Outlook when warm-up ends. — [Outboxes About](https://outboxes.io/about/)
- [3P] Searches for independent reviews (Trustpilot, G2, blogs) returned nothing about outboxes.io; the only third-party mention found is an aggregator listing. — [Toolradar: Outboxes](https://toolradar.com/tools/outboxes)

**SMTP vs Google/Microsoft in general (all vendor-authored, biased, mutually inconsistent)**
- [3P] One vendor blog cites "Winnr testing across 500+ accounts": overall inbox placement 87–92% Google Workspace, 84–89% Microsoft 365, 82–88% premium SMTP. Another cites a test where Google Workspace landed ~89% at Gmail but ~71% at Outlook, and Microsoft 365 ~84% at Outlook but ~76% at Gmail. (Which of the listed pages carries which figure was not individually confirmed.) — [Leadyra](https://leadyra.com/google-workspace-vs-microsoft-365-vs-smtp-which-delivers-better); [Genflows](https://www.genflows.com/blog/google-workspace-vs-microsoft-365-cold-email-2026); [Maildeck](https://maildeck.co/blog/cold-email-inbox-provider-how-to-choose)
- [3P] One source claims SMTP deliverability runs 35–50% below Google Workspace on equivalent lists because new SMTP IPs start with zero reputation; another concludes premium SMTP "does not consistently outperform" Google/Microsoft. — [sbl.so](https://sbl.so/email/smtp-vs-google-workspace-cold-email-2/); [Primeforge (sells Google/Microsoft seats — biased)](https://www.primeforge.ai/blog/google-workspace-vs-private-smtp); [Leadyra](https://leadyra.com/google-workspace-vs-microsoft-365-vs-smtp-which-delivers-better)
- [3P] TrulyInbox (warm-up vendor) dataset of 32,500+ domains: custom SMTP/other 44.3%, Google Workspace 40.7%, Microsoft 365 10.4% of accounts — i.e. SMTP mailboxes are widely used. — [TrulyInbox](https://www.trulyinbox.com/blog/email-providers-for-cold-email-deliverability/)
- [3P] A reviewer relays Reddit feedback that SMTP mailboxes may give only 1–3 months of reliable deliverability before degradation (second-hand; original threads not accessible). — [Nerdy Joe review](https://nerdyjoe.com/blog/icemail-review/); [Aerosend review](https://www.aerosend.io/review/icemail/)

**Icemail**
- [3P] Trustpilot: one snapshot 4.0/5 from 16 reviews (13 Nov 2026); earlier snapshot 4.2/5 from 10 reviews; frequent praise for responsive support. — [Trustpilot: icemail.ai](https://www.trustpilot.com/review/icemail.ai); [Nerdy Joe review](https://nerdyjoe.com/blog/icemail-review/)
- [3P] Negative reports: a reviewer whose domains were listed on Spamhaus during warm-up says Icemail declined to help and they lost about $500 on unusable mailboxes and domains; another says mailboxes disconnected every 2 days due to an ESP error and DNS records were later lost, cutting campaigns. — [Trustpilot: icemail.ai](https://www.trustpilot.com/review/icemail.ai); [Maildoso review (competitor)](https://maildoso.ai/blog/tools/icemail); [Primeforge review (competitor)](https://www.primeforge.ai/blog/icemail-review)
- [3P] Positive reports: support restored accidentally deleted mailboxes within 15 minutes; "the pre-warming actually works". — [Trustpilot: icemail.ai](https://www.trustpilot.com/review/icemail.ai)
- [3P] Icemail's terms allow suspension or termination "with or without notice" when a third-party provider requires it. — [Nerdy Joe review](https://nerdyjoe.com/blog/icemail-review/); [Aerosend review](https://www.aerosend.io/review/icemail/)
- [3P] Reviewers' verdicts: cheap and fast to set up, no deliverability guarantee, strict and internally conflicting refund rules; test a small batch before scaling. — [Nerdy Joe review](https://nerdyjoe.com/blog/icemail-review/); [Nodeplunge review](https://www.nodeplunge.com/blog/icemail-ai-review-cold-email-infrastructure)

**F60Host**
- [3P] Trustpilot "F60HOST LLP": TrustScore 4.2 from 9 reviews in one snapshot (4/5 from 9 in another); most praise price and support speed; one 1-star review about slow replies; Trustpilot notes the company hasn't recently invited reviews. — [Trustpilot: f60host.com](https://www.trustpilot.com/review/f60host.com)
- [3P, competitor — strongest negative claim] Maildoso cites an anonymous user whose inboxes "were shut down randomly", rates F60 risky for serious outreach and "strongly advises against" it. — [Maildoso: F60host](https://blog.maildoso.ai/tools/f60host); [Maildoso ranking](https://maildoso.ai/page141722863.html)
- [3P, competitor] LiteMail calls F60 a legitimate, long-running reseller with genuinely cheap seats but "harder to recommend" for cold email (no admin on prewarmed, non-refundable auto-renewal). — [LiteMail: F60 Host review](https://litemail.ai/blog/f60-host-review)
- [3P] Glassdoor: 4 employee reviews, rating 3.1, two mention late salaries (weak signal about operations, not the product). — [Glassdoor: F60 Host Mumbai](https://www.glassdoor.com/Reviews/F60-Host-Mumbai-Reviews-EI_IE7659182.0,8_IL.9,15_IM1070.htm)

### Inferences
- [INFERENCE] For Outboxes there is no evidence at all on Gmail/Outlook placement — neither good nor bad. The general pattern in (biased) sources is that private SMTP is weakest at Microsoft/Outlook recipients and that small new IP pools are the main risk; the honest position is "must be tested with your own seed tests before volume".
- [INFERENCE] Icemail's negative reports (Spamhaus listing during warm-up, disconnects) are individual cases on a small review base; they indicate real operational risk but not a proven systemic failure. Its refund policy means that risk sits with the buyer.
- [INFERENCE] Nearly every review found for Icemail and F60Host is written by a competing mailbox vendor (Maildoso, Primeforge/Salesforge, LiteMail, Puzzle Inbox, Saleshandy); rankings in those posts should be ignored and only concrete, checkable facts used.

### Gaps
- Reddit r/coldemail threads could not be searched (reddit.com is not accessible to the search tool). No first-hand practitioner threads were read for any of the four vendors.
- No G2 listings found for Outboxes, Icemail or F60Host; no YouTube comparisons from 2025–2026 were surfaced.
- No evidence found (either way) of mass tenant shutdowns at Icemail or F60Host, or of IP blacklisting at Outboxes.

## 6. Company background

### Takeaway
Outboxes is operated by Exige SARL (Mamer, Luxembourg) with servers in Germany, and the brand looks only weeks old with no named founder; Icemail was founded in 2025 by Timothy Vadde, described by one source as a Zapmail co-founder; F60Host is F60HOST LLP, a Mumbai-based Google Workspace reseller that reviewers describe as long-running.

### Cited Findings
- [VENDOR] Outboxes is operated by Exige SARL, 8 Rue Op Bierg, L-8217 Mamer, Luxembourg, RCS B132120, VAT LU22093537; invoices carry an EU VAT number; servers in Germany. — [Outboxes About](https://outboxes.io/about/); [Outboxes vs InboxKit](https://outboxes.io/compare/inboxkit/)
- [VENDOR/metadata] The About page was shown by the search index as about 5 days old and the comparison table as "checked 17 December 2026"; Toolradar's check is dated 14 Dec 2026. — [Outboxes About](https://outboxes.io/about/); [Outboxes vs InboxKit](https://outboxes.io/compare/inboxkit/); [Toolradar: Outboxes](https://toolradar.com/tools/outboxes)
- [3P] A registry search for "Exige SARL" + RCS B132120 returned no public record confirming the entity (only unrelated directory and French registry hits). — [editus.lu Mamer directory (no match)](https://www.editus.lu/en/mamer-498v/holding-27r)
- [3P] Name-collision warning: "Outbox Labs" (company behind ReachInbox, said by one source to own Zapmail) and coldemailinboxes.io are different companies, not Outboxes. — [Coldemailinboxes.io](https://coldemailinboxes.io/); [Saleshandy: infrastructure providers](https://www.saleshandy.com/blog/cold-email-infrastructure-providers)
- [3P] Icemail.ai: Timothy Vadde is listed as founder/at Icemail.ai; sources say he founded it in 2025; one describes him as a co-founder of Zapmail; another places the company in the xquare.vc portfolio. — [LinkedIn: Timothy Vadde](https://www.linkedin.com/in/timvadde/); [Maildoso review (competitor)](https://maildoso.ai/blog/tools/icemail); [Nodeplunge review](https://www.nodeplunge.com/blog/icemail-ai-review-cold-email-infrastructure)
- [VENDOR] F60Host: F60HOST LLP, authorized Google Workspace distributor in India with offices in Mumbai, "Google Cloud Partner certified". — [F60Host reseller page](https://f60host.com/google-workspace-reseller-usa.php)
- [3P] F60Host described as "India-based certified Google Workspace reseller", support timezone may not suit US operations; "legitimate, long-running reseller". — [Puzzle Inbox review](https://puzzleinbox.com/blog/f60-host-review/); [LiteMail review](https://litemail.ai/blog/f60-host-review)

### Inferences
- [INFERENCE] Outboxes as a brand has essentially no track record (pages dated mid-December 2026, no reviews). The legal entity may be older than the brand, but that was not verified. Treat it as an unproven supplier: small first order, 14-day refund window used as the test period.
- [INFERENCE] Icemail is roughly 1–1.5 years old; the founder's Zapmail background suggests it uses the same kind of reseller-channel Google/Microsoft supply as Zapmail. No affiliation with a sending platform was found.
- [INFERENCE] F60Host is a general IT reseller that added a cold-email side product; it has no affiliation with a sending platform or agency.

### Gaps
- Outboxes: founder, incorporation date of Exige SARL, team size, size of IP pool — not found.
- Icemail: legal entity name and jurisdiction, headquarters — not found.
- F60Host: year founded and Google partner tier — not verified on a primary source.

## 7. Monthly cost for 50 / 100 / 150 mailboxes and role in a mixed setup

### Takeaway
At list prices seen on 23 Dec 2026, monthly cost for 50 / 100 / 150 mailboxes is roughly $58 / $96–116 / $143–173 on Outboxes, $150 / $301 / $450 on Icemail Google or Microsoft per-seat (deal rate; $200 / $401 / $600 at the stated regular rate), and $109 / $218 / $327 on F60Host standard seats ($263 / $525 / $788 for F60 prewarmed). Best fit: Icemail Google as the main Google layer, Icemail Microsoft as the Outlook-recipient layer, Outboxes as a cheap, unproven SMTP diversification layer to be tested small first, and F60Host only as a budget Google-seat source for a team willing to do setup itself.

### Cited Findings
Price inputs (all from sections above):
- Outboxes: $0.90/mailbox at 25–99, $0.70 at 250–500, no setup fee, 5 new domains from €66.85 first year, optional warm-up $0.99/inbox/month, 3–5 mailboxes per domain. — [Outboxes home](https://outboxes.io/); [Outboxes About](https://outboxes.io/about/)
- Icemail: Google and Microsoft $2.50/mailbox (regular $3.50), domains $18 each, M365 Azure $29–30/domain/month with 50–100 mailboxes per domain, 2–3 mailboxes per domain recommended. — [Icemail pricing](https://icemail.ai/pricing); [Icemail "review 2026" blog](https://icemail.ai/blog/icemail-review-2026-features-pricing-and-honest-pros-and-cons); [Icemail KB: FAQs, Mailbox Management](https://icemail.ai/help/articles/54-%F0%9F%93%AC-faqs-mailbox-management-in-icemailai)
- F60Host: standard seat $1.90/month, domain $10/year; prewarmed $5/mailbox/month plus $15/year domain per 5-mailbox pack. — [F60Host home](https://f60host.com/); [F60Host KB: Pricing Guide for Prewarmed Email Accounts](https://f60host.com/members/knowledgebase/7/2.-Pricing-Guide-for-Prewarmed-Email-Accounts.html)

### Inferences
All figures below are my arithmetic from the cited list prices; excluding VAT/taxes, sequencer cost and warm-up tools unless stated.

| Vendor / product | Assumptions | 50 mailboxes | 100 mailboxes | 150 mailboxes |
|---|---|---|---|---|
| Outboxes SMTP | 5 mailboxes/domain (10/20/30 domains); $0.90 at 50; 100–249 tier unknown so range $0.70–0.90; domains ≈ €13.37/yr ≈ $15/yr amortized ≈ $1.28/mo | ≈ $58/mo ($45 + $13) | ≈ $96–116/mo | ≈ $143–173/mo |
| Outboxes SMTP + paid warm-up add-on | add $0.99/mailbox/mo (optional; alternative is sequencer warm-up) | ≈ $107 | ≈ $195–215 | ≈ $292–322 |
| Icemail Google (or M365 per-seat) at deal rate | $2.50/mailbox; 3 mailboxes/domain (17/34/50 domains); $18/domain assumed per year | ≈ $150/mo ($125 + $25.5) | ≈ $301/mo ($250 + $51) | ≈ $450/mo ($375 + $75) |
| Icemail Google (or M365 per-seat) at regular rate | $3.50/mailbox, same domains | ≈ $200 | ≈ $401 | ≈ $600 |
| Icemail M365 Azure | $29–30/domain/mo, 50 mailboxes/domain (1/2/3 domains) + $18/yr domain | ≈ $31 | ≈ $61–63 | ≈ $92–95 |
| F60Host standard Google seats | $1.90/seat (promo; renewal may be higher), 3 mailboxes/domain, $10/yr domain; DIY setup | ≈ $109/mo ($95 + $14) | ≈ $218/mo ($190 + $28) | ≈ $327/mo ($285 + $42) |
| F60Host prewarmed | $5/mailbox, packs of 5 on one domain (10/20/30 domains at $15/yr) | ≈ $263 | ≈ $525 | ≈ $788 |

- One-off first-year domain cash outlay (not amortized): Outboxes ≈ €134 / €267 / €401 for 10 / 20 / 30 domains; Icemail $306 / $612 / $900 for 17 / 34 / 50 domains; F60Host standard $170 / $340 / $500.
- Role verdicts:
  - **Outboxes SMTP** — cheapest by far (about one third of a Google seat), EU-hosted, clean CSV import to Instantly/Smartlead, dedicated IP once you hold 20 domains. But: weeks-old brand, no reviews, no placement data, shared IPs below 20 domains. Suitable as the SMTP share of a mixed setup (suggest no more than 20–30% of volume) and only after a small paid test (e.g. 25 mailboxes on 5 domains ≈ $22.50/month + domains) with seed tests to Gmail and Outlook inside the 14-day refund window.
  - **Icemail Google** — strongest candidate of the four for the main Google layer: low price, minutes-level automated DNS, one-click OAuth export to Instantly/Smartlead, API. Risks: 1–1.5-year-old vendor, credentials/2FA controlled by vendor, strict no-deliverability-refund policy, isolated reports of Spamhaus listings and disconnects, price may revert to $3.50. Start with one batch, do not prepay yearly.
  - **Icemail Microsoft** — same tooling and price for per-seat M365; useful as the share aimed at Outlook/Microsoft 365 recipients. The per-domain Azure product is extremely cheap per mailbox but its per-mailbox volume, tenant model and durability are undocumented; treat as an experiment, not as planned capacity.
  - **F60Host** — a genuine Google Workspace reseller, not a cold-email infrastructure tool and not a hosting/SMTP provider. Standard seats at $1.90 are the cheapest real Google seats here but require DIY domains, DNS and sequencer connection, a possible 30-seat minimum and non-refundable terms; prewarmed accounts at $5 are the most expensive option here, cap at 20 emails/day and may come without admin/domain control. Suitable only as a budget or backup Google-seat source for a team that can automate setup itself; not recommended as the primary supplier.
- For outreach to website owners worldwide (small publishers), recipients are likely weighted toward Gmail/Google Workspace and generic hosting mailboxes rather than corporate Microsoft 365, which argues for Google seats as the largest share and SMTP/Microsoft as secondary shares. This is an assumption, not a measured recipient-MX split; measure the MX distribution of the actual lead list before fixing the ratio.

### Gaps
- Outboxes 100–249 tier price; Icemail domain billing period; F60Host real checkout and renewal price — all needed to turn the ranges above into firm numbers.
- No comparison was made here against Zapmail, Premium Inboxes, Mailscale, Hypertide, Mailforge, Infraforge, Maildoso, Mailreef or Instantly DFY (covered by other researchers).
- To verify primary pages directly, `outboxes.io`, `icemail.ai`, `f60host.com` and `toolradar.com` must be added to this session's allowed network domains; Reddit threads need to be checked manually.
