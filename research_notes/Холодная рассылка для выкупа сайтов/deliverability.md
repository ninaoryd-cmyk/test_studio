# Cold email deliverability: rules and operating practices for 500–2,000 new cold emails/day (state as of 23 Dec 2026)

> **Method caveat (read first).** In this session every direct page fetch failed: `support.google.com`, `senders.yahooinc.com`, `techcommunity.microsoft.com` and `learn.microsoft.com` are outside the session's network allowlist. Everything below comes from **web-search result extracts** (26 tool calls, 20 of them searches), not from pages opened and read in full. Where a search extract quoted an official page verbatim, I mark it **[OFFICIAL-extract]**. Where the claim comes from a deliverability vendor/consultant blog, I mark it **[VENDOR]** (commercial bias: most of them sell mailboxes, warmup or verification). **[INDUSTRY]** = independent deliverability press (Spam Resource, The Register, BleepingComputer, Office365 IT Pros, Practical365). For vendor findings, the search tool did not always say which page a quote came from, so a link next to a vendor claim means "one of the pages this came from", not a verified quote location. Before publishing any number as a rule, re-open the linked official page.

---

## 1. What do Google, Yahoo and Microsoft officially require, and how does it apply to a cold sender spreading volume across many secondary domains?

### Takeaway
All three providers require authentication (SPF, DKIM, DMARC with alignment) and a complaint rate under 0.3%; the extra "bulk" duties (DMARC, one-click unsubscribe) formally start at ~5,000 messages/day **per primary domain** to consumer mailboxes at Google and at >5,000/day per domain at Outlook.com, while Yahoo names no number. A cold sender doing ~75 emails/day per domain is far below the formal bulk line, but the 0.3% spam-rate ceiling and basic authentication apply to every sender, and since November 2025 Gmail rejects non-compliant mail instead of only delaying it.

### Cited Findings

**Google (Gmail)**
- **[OFFICIAL-extract]** Bulk sender definition: "A bulk sender is any email sender that sends close to 5,000 messages or more to personal Gmail accounts within a 24-hour period. Messages sent from the same primary domain count towards the 5,000-message limit." — [Google, Email sender guidelines FAQ](https://support.google.com/mail/answer/14229414?hl=en)
- **[SECONDARY quoting the FAQ]** Status is permanent: "Senders who meet the above criteria at least once are permanently considered bulk senders." I did not see this sentence in the official extract itself. — [Bird](https://bird.com/blog/google-email-sender-guidelines-what-senders-see); same statement in [MailReach](https://www.mailreach.co/blog/gmail-sender-guidelines)
- **[OFFICIAL-extract]** Scope: the requirements govern mail sent to personal Gmail accounts and do not apply to Google Workspace inbound and intra-domain messages. — [Google FAQ](https://support.google.com/mail/answer/14229414?hl=en). Vendor reading: only @gmail.com / @googlemail.com recipients count toward the 5,000. — [MailReach](https://www.mailreach.co/blog/gmail-sender-guidelines)
- **[OFFICIAL-extract]** Spam rate: "Keep spam rates reported in Postmaster Tools below 0.30%." — [Google, Email sender guidelines](https://support.google.com/mail/answer/81126?hl=en)
- **[OFFICIAL-extract, via search summary]** The FAQ also says rates above 0.1% already hurt inbox delivery for bulk senders, so 0.1% is the working target and 0.3% the hard line. — [Google FAQ](https://support.google.com/mail/answer/14229414?hl=en). One 2026 vendor headline presents 0.10% as "the" rule; that conflicts with Google's published 0.30% threshold and should be read as a target. — [FirstSales](https://firstsales.io/blog/google-bulk-sender-rules-2026/)
- **[OFFICIAL-extract]** One-click unsubscribe: "If you send more than 5,000 message per day, your marketing and subscribed messages must support one-click unsubscribe." — [Google, Email sender guidelines](https://support.google.com/mail/answer/81126?hl=en)
- **[VENDOR summary of Google's guidelines]** Requirements for all senders to Gmail accounts: SPF or DKIM, TLS, valid forward and reverse DNS, spam rate below 0.3%. Bulk senders additionally: SPF and DKIM, DMARC (at least p=none), one-click unsubscribe. — [Suped](https://www.suped.com/learn/email-deliverability/what-are-the-updated-google-bulk-sender-guidelines-and-tls-requirements-for-email-senders); [Reachly](https://www.reachly.co/blogs/gmail-bulk-sender-requirements-2026)
- **[OFFICIAL-extract]** Enforcement change, November 2025: Gmail is ramping up enforcement on non-compliant traffic; "Messages that fail to meet the email sender requirements will experience disruptions, including temporary and permanent rejections." Temporary failure messages carry error codes that say which requirement failed. Enforcement for bulk senders is described as gradual and progressive. — [Google FAQ](https://support.google.com/mail/answer/14229414?hl=en)
- **[INDUSTRY]** The warning was added to Google's FAQ page on 3 November 2025. — [Spam Resource](https://www.spamresource.com/2025/11/google-warns-sender-requirements.html)
- **[VENDOR]** Readings of the mechanics differ: 4xx deferrals, slower delivery and possibly 5xx rejections ([Valimail](https://www.valimail.com/?p=11424)) versus temporary rate limiting or permanent rejection ([Red Sift](https://redsift.com/blog/gmails-enforcement-ramps-up-what-bulk-senders-need-to-know)). One vendor claims Google replaced 421 deferrals with permanent 550 rejections in late 2025; I could not confirm that on a Google page.
- **[OFFICIAL-extract]** Postmaster Tools has a Compliance status dashboard for checking adherence to the sender guidelines. — [Google FAQ](https://support.google.com/mail/answer/14229414?hl=en)
- **Conflict.** One vendor says the 5,000 figure "is counted cumulatively across all your domains and subdomains" ([search result set including outreach2day](https://outreach2day.com/blog/cold-email-deliverability-2026)); Google's own wording is "the same primary domain" ([Google FAQ](https://support.google.com/mail/answer/14229414?hl=en)). Subdomains of one primary domain are counted together; I found no Google statement that separate registered domains are summed.

**Yahoo**
- **[OFFICIAL-extract]** Yahoo defines a bulk sender as "an email sender sending a significant volume of mail" and will not specify a volume threshold. — [Yahoo Sender Hub FAQ](https://senders.yahooinc.com/faqs)
- **[VENDOR, quoting Yahoo's Marcel Becker]** Any organization sending mass messages on a regular basis should consider itself a bulk sender. — [Mailgun](https://mailgun.com/blog/deliverability/yahoo-requirement-insights-with-marcel-becker). Some secondary guides state "5,000/day to Yahoo addresses"; that number is not Yahoo's. — [Sendmarc](https://sendmarc.com/dmarc/yahoo-dmarc-requirements/)
- **[OFFICIAL-extract]** "Keep your spam rate below 0.3%"; one-click unsubscribe via the POST (RFC 8058) method is "highly recommended"/required for marketing and subscribed mail; "Process unsubscribe requests within 2 days". — [Yahoo Sender Hub, Best practices](https://senders.yahooinc.com/best-practices)
- **[VENDOR]** Yahoo recommends a maximum complaint rate of 0.1% and enforces at 0.3%. — [Twilio](https://www.twilio.com/en-us/blog/insights/yahoo-insights). The 0.3% applies to all senders, not only bulk senders, and there is no fixed measurement window. — [Resend](https://resend.com/docs/knowledge-base/how-do-i-avoid-yahoos-spam-folder)
- **[VENDOR]** Yahoo calculates complaint rate only on mail delivered to the inbox, so a self-calculated rate looks lower than Yahoo's when part of the mail is already going to spam. — [Mailgun](https://www.mailgun.com/state-of-email-deliverability/chapter/yahoogle-bulk-senders/); [Resend](https://resend.com/docs/knowledge-base/how-do-i-avoid-yahoos-spam-folder)
- **[OFFICIAL-extract]** Evaluation is continuous: "we may defer mail from domains with a high complaint rate." Complaints can be monitored through the Complaint Feedback Loop. — [Yahoo Sender Hub FAQ](https://senders.yahooinc.com/faqs)
- **[VENDOR]** Bulk senders must publish valid SPF, DKIM and DMARC, with DMARC aligned to SPF or DKIM; enforcement began February 2024, one-click unsubscribe from June 2024; transactional mail is exempt from one-click unsubscribe. — [PowerDMARC](https://powerdmarc.com/google-and-yahoo-email-authentication-requirements/); [AWS Messaging Blog](https://aws.amazon.com/blogs/messaging-and-targeting/an-overview-of-bulk-sender-changes-at-yahoo-gmail/)

**Microsoft (Outlook.com / Hotmail / Live — consumer mailboxes)**
- **[OFFICIAL-extract]** "For domains sending over 5,000 emails per day, Outlook will soon require compliance with SPF, DKIM, DMARC." Applies to the consumer domains hotmail.com, live.com, outlook.com. Passing SPF or DKIM alone is not enough: the From domain must align with the SPF (Return-Path) or DKIM (d=) domain for DMARC to pass. — [Microsoft Tech Community announcement](https://techcommunity.microsoft.com/blog/microsoftdefenderforoffice365blog/strengthening-email-ecosystem-outlook%E2%80%99s-new-requirements-for-high%E2%80%90volume-senders/4399730)
- **[VENDOR / conflict resolved in favour of rejection]** Enforcement date 5 May 2025. The original post said non-compliant mail would go to Junk first; an update dated 29 April 2025 changed the action to rejection. — [Mailgun](https://www.mailgun.com/blog/deliverability/microsoft-sender-requirements/); [Red Sift](https://blog.redsift.com/?p=49059); [Mailtrap](https://mailtrap.io/blog/outlook-new-email-sender-requirements/)
- **Error code conflict.** A Microsoft Q&A thread shows `550 5.7.515` ([Microsoft Q&A](https://learn.microsoft.com/en-us/answers/questions/4748398/outlook-s-new-requirements-for-high-volume-senders)); EasyDMARC prints "550 5.7.15 Access denied, sending domain [SendingDomain] does not meet the required authentication level" ([EasyDMARC](https://easydmarc.com/blog/outlook-new-email-sender-policy-update/)). I could not check the official text.
- No 2026 change to these Outlook.com rules surfaced in search; a page dated August 2026 repeats the 2025 rules. — [EasyDMARC](https://easydmarc.com/blog/outlook-new-email-sender-policy-update/)

### Inferences
- **Formal bulk status is avoidable; the spam-rate rule is not.** At 2–3 mailboxes × 20–30 emails per domain (60–90/day), each sending domain is ~50–80× below Google's 5,000/day line, and only a part of those go to personal Gmail. So DMARC and one-click unsubscribe are not formally mandatory per domain. But (a) SPF/DKIM, TLS and the <0.3% spam rate are all-sender rules, (b) Yahoo has no numeric safe harbour, and (c) Microsoft, Google and Yahoo all filter on reputation regardless of bulk status. Set up SPF + DKIM + DMARC on every domain anyway: it costs nothing and removes the main rejection reason.
- **Personal Gmail matters a lot for this campaign.** Owners of small sites (200–10k visits) very often list an @gmail.com address. Those recipients are exactly the population Google's consumer rules and Postmaster spam rate cover, unlike typical B2B lists that land on Workspace/M365 corporate domains.
- **Complaint arithmetic is harsh at low volume.** At 75 emails/day per domain, 0.3% is one complaint per ~333 emails, i.e. roughly one "report spam" click every 4–5 days per domain is already at the limit; 0.1% is one per ~13 days. This is why targeting and copy matter more than infrastructure.
- **Spreading volume across domains to stay under thresholds is what filters call snowshoeing.** Google's "same primary domain" wording does not mean Google cannot link domains that share templates, links, tracking hosts and sending infrastructure. Treat the per-domain threshold as a legal-formal fact, not as protection.
- **Reverse DNS/PTR** is the mailbox provider's job when sending from Google Workspace or Microsoft 365 mailboxes. It becomes the sender's job only with self-hosted/private SMTP infrastructure (dedicated IPs), where PTR must match the HELO hostname.

### Gaps
- I could not open the official Google, Yahoo or Microsoft pages (network allowlist). The exact current wording of DMARC, alignment, PTR, TLS and ARC requirements, and any 2026 edits to Google's guideline page, are unverified on a primary source. Hosts to allow: `support.google.com`, `senders.yahooinc.com`, `techcommunity.microsoft.com`, `learn.microsoft.com`.
- Whether Google sums volume across *different registered domains* of one operator for bulk classification: no primary statement found; one vendor asserts it.
- No independent expert source (Word to the Wise, Al Iverson) was found in search on how the 2024–2026 rules treat multi-domain cold senders specifically.
- From memory, not verified this session: Google's one-click-unsubscribe enforcement date was 1 June 2024, and Postmaster Tools shows no data for domains with very low daily volume to Gmail (which would leave most 75/day domains blind).

---

## 2. What are the official sending limits of Google Workspace and Microsoft 365, and how do they compare with the practitioner 15–30/day per mailbox?

### Takeaway
Official quotas are 40–100× above what practitioners send: 2,000 messages/day per Workspace user (500 in trial) and 10,000 recipients/day per Exchange Online mailbox. The planned Exchange 2,000-external-recipients/day mailbox limit was cancelled on 6 January 2026; the tenant-level limit (TERRL) is live and is the one that can bite on new or trial Microsoft 365 tenants.

### Cited Findings

**Google Workspace**
- **[OFFICIAL-extract]** Daily sending limit per user account: 2,000 messages; 500 for trial accounts. Limits are not increased during the free trial. — [Google Workspace, Gmail sending limits](https://knowledge.workspace.google.com/admin/gmail/gmail-sending-limits-in-google-workspace) (same content at [support.google.com/a/answer/166852](https://support.google.com/a/answer/166852))
- **[OFFICIAL-extract]** Recipients per message: 2,000 total, maximum 500 external. — [Google Workspace, Gmail sending limits](https://knowledge.workspace.google.com/admin/gmail/gmail-sending-limits-in-google-workspace)
- **[OFFICIAL-extract, localized versions only]** Unique recipients per day: 3,000 total / 2,000 external / 500 external for trial accounts. The English page extract did not show this row. — [Romanian version](https://support.google.com/a/answer/166852?hl=ro); [Danish version](https://knowledge.workspace.google.com/admin/gmail/gmail-sending-limits-in-google-workspace?hl=da)
- **[OFFICIAL-extract]** Limits apply over a rolling 24-hour period and can change without notice. — [Google Workspace, Gmail sending limits](https://knowledge.workspace.google.com/admin/gmail/gmail-sending-limits-in-google-workspace)

**Microsoft 365 / Exchange Online**
- **[INDUSTRY]** The Mailbox External Recipient Rate Limit (2,000 external recipients per mailbox per 24h) was cancelled indefinitely; Microsoft announced it on 6 January 2026. The 10,000 recipients/day per-mailbox Recipient Rate Limit and the Tenant External Recipient Rate Limit remain unchanged. — [Office365 IT Pros](https://office365itpros.com/2026/01/08/mailbox-external-recipient-rate/); [The Register](https://www.theregister.com/security/2026/01/07/exchange-online-ditches-mailbox-recipient-rate-limit/5042244); [BleepingComputer](https://www.bleepingcomputer.com/news/microsoft/microsoft-cancels-plans-to-rate-limit-exchange-online-bulk-emails/)
- **Stale information still online.** Message Center item MC787382 gave April 2026 (new tenants) and October 2026 (existing tenants); a University of Toronto page still says "Effective Oct. 1, 2026". Both predate the cancellation. — [MC787382](https://mc.merill.net/message/MC787382); [U of T](https://easi.its.utoronto.ca/exchange-online-introduce-external-recipient-rate-limit-effective-oct-1-2026/)
- **[OFFICIAL-extract]** TERRL formula: 500 × (number of non-trial email licenses ^ 0.7) + 9,500 external recipients per day. Examples: 1 license = 10,000; 10 licenses = 12,006. Measured over a 24-hour sliding window across all users, shared mailboxes, apps and automated flows; mail to accepted domains, automatic replies and journaling do not count. — [Microsoft Tech Community, Tenant outbound email limits](https://techcommunity.microsoft.com/blog/exchange/introducing-exchange-online-tenant-outbound-email-limits/4372797)
- **[INDUSTRY]** TERRL metering of external recipients has been in force since 1 May 2025. — [Practical365](https://practical365.com/tenant-wide-external-recipient-rate-limit/)
- **[OFFICIAL-extract]** Blocked mail returns `550 5.7.232` for trial tenants and `550 5.7.233` for non-trial tenants. — [Microsoft Learn, outbound limits troubleshooting](https://learn.microsoft.com/en-us/defender-office-365/outbound-spam-sending-limits-troubleshoot)
- **[OFFICIAL-extract, 2026]** MC1454397, "Updates to TERRL Quotas for New, Trial, and Education Tenants": the daily quota is cut from 5,000 to 500 external recipients, rolling out mid-September to November 2026. — [MC1454397](https://mc.merill.net/message/MC1454397?from=1&to=2). BleepingComputer's January 2026 article still cites the older 5,000 figure. — [BleepingComputer](https://www.bleepingcomputer.com/news/microsoft/microsoft-cancels-plans-to-rate-limit-exchange-online-bulk-emails/)

**Practitioner per-mailbox caps (all [VENDOR])**
- 20–30 cold emails/day per mailbox, 2–3 mailboxes per secondary domain. — [Modern Inbound](https://moderninbound.com/blog/how-many-cold-emails-per-day-2026)
- 30–50/day per warmed inbox. — [Inboxlogy](https://www.inboxlogy.com/blog/how-to-warm-up-cold-email-inboxes)
- One source calls 100/day per mailbox the ceiling, well above the others. — [High Ticket AI Systems](https://highticketaisystems.com/blog/cold-email-sending-volume-how-many)

### Inferences
- **Capacity plan (my arithmetic).** Total daily sends in steady state ≈ new contacts/day × emails per contact. With a 3-email sequence: 500–2,000 new/day → 1,500–6,000 sends/day. At 25 cold sends per mailbox per day that is 60–240 mailboxes; at 3 mailboxes per domain, 20–80 domains; with 25% spare capacity, 25–100 domains and 75–300 mailboxes. With a 4-email sequence: 2,000–8,000 sends/day → 80–320 mailboxes → 27–107 domains (34–134 with 25% spare). At 2 mailboxes per domain, multiply domain counts by 1.5.
- **The total operation (1,500–6,000+/day) is above 5,000/day in aggregate at the top of the range.** Per-domain it is not. If a provider ever linked the domains, the operation would look like a bulk sender without one-click unsubscribe.
- **The binding constraint is reputation, not quota.** Nobody recommends approaching 2,000 or 10,000 per mailbox for cold mail; official limits only matter as a hard stop for misconfigured tools.
- **TERRL matters for how Microsoft mailboxes are bought.** If MC1454397's 500/day quota applies to "new" tenants as its title says, a freshly created tenant can carry only ~20 mailboxes at 25/day until the restriction lifts. A regular 50-license tenant computes to roughly 17,200 external recipients/day (500 × 50^0.7 + 9,500), which is ample. Ask any Microsoft mailbox reseller how many mailboxes sit in each tenant and how old the tenants are.
- **Google Workspace trial accounts (500/day, no increases) are still 15–25× above the practitioner cap,** so trial status is not a volume problem; payment/abuse review is the real risk there.

### Gaps
- English-language confirmation of the "3,000 total / 2,000 external unique recipients per day" Workspace row; SMTP-relay and Gmail API specific limits were not retrieved.
- Exact definition of "new tenant" and how long the 500/day TERRL quota lasts under MC1454397; I saw only the title and a one-line summary.
- Whether Microsoft's Tech Community TERRL post now states 500 or 5,000 for trial tenants (search extracts disagree).
- Message rate limit (30/minute) and per-message recipient limit for Exchange Online were not confirmed this session.

---

## 3. Warmup: how long, what ramp, keep it on forever, and does Google penalize warmup pools?

### Takeaway
Practitioner consensus is 14–28 days of warmup-only traffic before the first cold send, then a ramp to 20–30 cold emails per mailbox per day with a small warmup stream left running. There is no primary evidence that Google "penalizes" warmup pools; the best-supported reading is that pool engagement is increasingly discounted, so warmup is necessary hygiene for a new mailbox but not a substitute for real replies.

### Cited Findings
- **[VENDOR]** Days 1–14 warmup only; from day 14 a mailbox can send up to 25 cold emails/day. — [Onyxsend](https://onyxsend.com/blog/cold-email-warmup-playbook-domains-mailboxes)
- **[VENDOR]** Start at 2–4 warmup emails/day, add 2–3 per day until 20–40; allow roughly three to four weeks before the first real campaign. — [Mailivery](https://mailivery.io/blog/email-warmup-guide)
- **[VENDOR]** Cold-send ramp: week 1 = 5–10/day, week 2 = 10–15, week 3 = 15–25, week 4 onward = 25–30. — [LeadHaste](https://leadhaste.com/blog/email-warmup-timeline-and-schedule)
- **[VENDOR]** Keep warmup running under live sending at 10–20 emails/day; one source says 10–15/day permanently after day 90. — [StackMail](https://stackmail.io/guides/email-warmup); [Outreach2day](https://outreach2day.com/blog/email-warm-up-schedule)
- **[VENDOR]** 14–21 day warmup, 2–3 mailboxes per secondary domain, cold email never from the main domain. — [Modern Inbound](https://moderninbound.com/blog/how-to-warm-up-cold-email-infrastructure-without-burning-domains)
- **[VENDOR]** No Google policy document names warmup tools; Google's Workspace acceptable use policy prohibits facilitating unsolicited mass email and evading filters, and Google is reported to have enforced against Gmail-API-based warmup features in February 2023. — [MailTester](https://mailtester.com/blog/automated-warm-up-tools-google-terms-of-service/)
- **[VENDOR/CONSULTANT]** Discount, not penalty: "that doesn't mean they penalize you; mostly it means the artificial engagement stops counting toward your positive score"; "the emails still flow, but the reputation credit has shrunk." — [Velox House](https://veloxhouse.co.uk/blog/does-email-warmup-still-work/); [Tomba](https://tomba.io/blog/does-email-warmup-work)
- **[VENDOR, unverified]** Stronger claims: detected warmup networks "can actually hurt your reputation"; Gmail can identify 1,000+ mailboxes replying to each other with similar timing. No evidence was shown for either. — [OneAway](https://oneaway.io/blog/email-warm-up); [senderreputation.org](https://senderreputation.org/blog/email-warmup-services-truth-mailwarm-lemwarm-2026)
- **[CONSULTANT, methodology unseen]** A test of nearly every major warmup tool reportedly found no measurable improvement in open rates and no significant lift in Google Postmaster reputation. — [Sendpoint](https://www.sendpoint.net/p/your-warm-up-tool-is-lying-to-you)
- **[VENDOR]** A 2026 article describes a Google Workspace "crackdown" on cold email accounts. — [SendEmAll](https://www.sendemall.com/blog/google-workspace-cold-email-2026)

### Inferences
- **Recommended schedule (synthesis of the above, not an official rule):** domain registered and DNS set → day 0 mailbox created → days 1–14 (better 21) warmup only, rising from ~3 to ~20–30/day → week 3–4 start cold at 5–10/day per mailbox → +5/day each week → hold at 20–25 cold + 5–10 warmup. Total calendar time from buying domains to full volume: about 5–6 weeks.
- **Keep warmup on, but small.** The only evidence against is that its benefit has shrunk; nobody shows harm from a low stream. Its main practical value in 2026 is as an early-warning signal (warmup mail starts landing in spam) rather than as reputation building.
- **Warmup dashboards are not proof of inboxing.** "100% inbox" in a warmup pool measures pool mailboxes, not real recipients. Use seed tests and reply rate instead (see section 6).
- **Alternatives to pool warmup:** buying pre-warmed mailboxes (vendor-sold, same pool logic, saves calendar time only); manual warmup with real correspondence (does not scale to 75–300 mailboxes); starting cold volume very low on the best-targeted segment so that real replies do the warming. The last one fits this campaign, because an offer to buy a site tends to produce genuine replies.
- **Ramp by domain cohort, not all at once.** Bring domains online in weekly batches so a mistake in copy or list quality burns one cohort instead of all.

### Gaps
- No primary Google statement on warmup tools was retrieved; the February 2023 enforcement claim is from a vendor blog.
- No independent, published-methodology test of warmup effectiveness from 2025–2026 was found; the Sendpoint test could not be read.
- Nothing found on how Microsoft treats warmup traffic.
- The Workspace "crackdown" article was not opened; its specifics (suspension rates, triggers) are unknown.

---

## 4. List quality: bounce thresholds, verification tools and prices, catch-all and role addresses, spam traps

### Takeaway
Keep hard bounces under 2–3% per campaign (platforms auto-pause near 5%) by verifying every address before sending; verification costs roughly $0.4–$13 per 1,000 depending on vendor and pack size. Role addresses (info@, contact@) and catch-all domains are the main risk class for a website-owner list and should be verified, segmented into separate low-volume campaigns and monitored on their own.

### Cited Findings

**Bounce thresholds**
- **[VENDOR]** Target hard bounce below 3% per campaign; most cold email platforms automatically pause sequences when bounces exceed 5%. — [Smartlead](https://www.smartlead.ai/blog/cold-email-bounce-rate); [Unify](https://www.unifygtm.com/explore/cut-cold-email-bounce-rate)
- **[VENDOR]** Top performers keep bounce rates below 2%. — [Coldops](https://coldops.io/blog/cold-email-benchmarks-2026)
- **[VENDOR data]** Typical bounce rate in Smartlead's 2026 dataset: 1.54%; another benchmark puts overall B2B cold email bounce at 1.71% for 2025. — [Smartlead](https://www.smartlead.ai/blog/what-are-good-conversion-metrics-for-cold-emails); [Smartlead bounce article](https://www.smartlead.ai/blog/cold-email-bounce-rate)
- **[VENDOR]** Catch-all-heavy lists can bounce at 8% or more. — [DEV / BounceProof](https://dev.to/bounceproof_05/email-list-hygiene-for-cold-email-the-complete-guide-for-sdrs-and-outbound-teams-51ea)

**Verification prices per 1,000 (secondary price indexes, autumn 2026; not checked on vendor pricing pages)**

| Tool | Price found | Pack size | Source |
|---|---|---|---|
| Reoon | $1.19 per 1k ($11.90 per 10k) | 10k | [SimpleVerifier index](https://simpleverifier.com/blog/email-verification-pricing-index); [Reoon](https://www.reoon.com/blog/email-verification-pricing/) |
| MillionVerifier | ~$0.36–0.45 per 1k | 1M | [ZapBounce index](https://zapbounce.com/reports/verifier-pricing-index-2026); [InboxPolicy](https://inboxpolicy.com/guides/email-verification-api-pricing) |
| MillionVerifier | ~$3.90 per 1k | smallest pack | [Mailsfinder](https://mailsfinder.com/blog/best-email-verification-apis) |
| DeBounce | ~$2 per 1k | entry | [Tomba](https://tomba.io/blog/cheapest-email-verification-service) |
| Bouncer | $6.00 per 1k ($60 per 10k) | 10k | [SimpleVerifier index](https://simpleverifier.com/blog/email-verification-pricing-index) |
| Kickbox | $7.00 per 1k ($70 per 10k) | 10k | [SimpleVerifier index](https://simpleverifier.com/blog/email-verification-pricing-index) |
| ZeroBounce | $12.90 per 1k (most expensive at 10k); ~$9.90 per 1k subscription floor; $6.49 per 1k at 100k | 10k / sub / 100k | [ZapBounce index](https://zapbounce.com/reports/verifier-pricing-index-2026); [GenFlows](https://www.genflows.com/blog/best-email-verification-tools-2026); [GrowthHackSuite](https://growthhacksuite.com/email-verification-pricing-comparison) |
| Emailable | 5,000-credit minimum; no price surfaced | — | [GenFlows](https://www.genflows.com/blog/best-email-verification-tools-2026) |

- **Conflict on ZeroBounce pay-as-you-go:** one index says about $19.50 for 2,000 credits, another says about $19.50 per 1,000. — [GenFlows](https://www.genflows.com/blog/best-email-verification-tools-2026); [InboxPolicy](https://inboxpolicy.com/guides/email-verification-api-pricing)
- **[VENDOR]** The published October 2026 range at the 10k pack is $1.19–$12.90 per 1,000. — [ZapBounce index](https://zapbounce.com/reports/verifier-pricing-index-2026)
- **[VENDOR]** MillionVerifier refunds credits for catch-all and unknown results. — [InboxPolicy](https://inboxpolicy.com/guides/email-verification-api-pricing)

**Role and catch-all addresses, traps**
- **[VENDOR]** Role addresses usually route to shared inboxes, not decision-makers; send to them only after confirming they are valid, actively receiving mail and not on a catch-all domain. — [EmailListValidation](https://emaillistvalidation.com/blog/role-based-emails-cold-outreach-should-you-send/)
- **[VENDOR]** Anti-spam organizations seed role-based addresses into data dumps to catch spammers; addresses like abuse@ and spam@ are used to catch senders with poor hygiene. — [Mailfloss](https://mailfloss.com/role-based-emails-hurt-deliverability/); [ZeroBounce](https://www.zerobounce.net/role-based-emails)
- **[VENDOR]** Catch-all domains accept mail for any address, so a verifier can return "valid" for a non-existent person. Run a separate, lower-volume sequence for catch-all addresses and monitor bounce rate per segment from the first send. — [DEV / BounceProof](https://dev.to/bounceproof_05/email-list-hygiene-for-cold-email-the-complete-guide-for-sdrs-and-outbound-teams-51ea)

### Inferences
- **Verification cost is negligible at this scale.** 500–2,000 new contacts/day = 15k–60k addresses/month. At $0.4–$2 per 1k (MillionVerifier/Reoon/DeBounce class) that is about $6–$120/month; at $6–$13 per 1k (Bouncer/ZeroBounce class) about $90–$780/month. Cheap tools are adequate for a first pass; a second-pass "catch-all resolver" is where extra money pays off.
- **Role addresses cannot simply be dropped in this project.** For small content sites the only public contact is often info@/contact@/hello@ or a personal Gmail. Vendor advice against role addresses assumes B2B sales to a named employee; here the role inbox is often read by the owner. Suggested handling: (1) always prefer a named or personal address when one exists (About/Contact page, author byline, privacy policy, WHOIS where available); (2) hard-exclude system and trap-prone locals: abuse@, postmaster@, spam@, noreply@, no-reply@, hostmaster@, security@, privacy@, legal@, dmca@, billing@; (3) keep info@/contact@/hello@/admin@/webmaster@ in a separate campaign and separate mailbox pool at lower daily volume; (4) send them only if the verifier returns valid and non-catch-all, or accept catch-all only in a small monitored segment.
- **Scraped website contacts carry elevated trap risk.** Addresses harvested from pages are how "pristine" traps are hit. Mitigations: take the address only from visible contact pages (not from hidden markup or mailto links in page source that are invisible to users), skip domains with no MX or parked pages, and skip sites that look abandoned.
- **Bounce control rule:** verify within a few days of sending (addresses decay), pause a campaign automatically at 3% bounces, investigate the source segment before resuming.
- **Contact forms are a deliverability-free channel** for sites that expose only a form; worth a parallel track for the highest-value targets.

### Gaps
- No vendor pricing page was opened; all prices come from third-party indexes, several run by competing verifiers. NeverBounce and Emailable prices did not surface at all. From memory (not verified this session): NeverBounce pay-as-you-go was about $8 per 1,000 up to 10k.
- No independent accuracy comparison of these verifiers (2025–2026) was found; accuracy claims on vendor sites are not comparable.
- No data found on reply or complaint rates from role addresses specifically for site-acquisition outreach; the handling above is inference.
- No primary source (Spamhaus etc.) retrieved on spam-trap seeding; trap claims are vendor statements.

---

## 5. Content: plain text, links and tracking, unsubscribe, length, follow-ups, timing, multi-language

### Takeaway
2026 practitioner guidance is consistent: plain text, no open-tracking pixel, as few links as possible (any tracked link on a custom tracking domain), a visible opt-out line honoured within 2 days, and 2–4 follow-ups over roughly three weeks. The List-Unsubscribe header is not formally mandatory below the bulk threshold, and sources disagree on whether cold senders should add it.

### Cited Findings
- **[VENDOR]** Turn off open tracking: pixels and tracked links add another domain to every message, the pixel forces HTML, and open data is inflated by privacy features. — [InMotion](https://inmotionmktg.com/blog/cold-email-best-practices/); [Inboxlogy](https://www.inboxlogy.com/blog/cold-email-deliverability-best-practices)
- **[VENDOR]** If tracking is kept, use a custom tracking subdomain; on a shared tracking domain "you inherit the reputation of every other sender on it." — [Thunderbit](https://thunderbit.com/blog/cold-email-deliverability)
- **[VENDOR, conflict]** One guide says Google and Yahoo require a List-Unsubscribe header with one-click for commercial/promotional mail. — [Usesalespitch](https://www.usesalespitch.com/en/cold-email-deliverability-sender-requirements-2026). Others say most cold operations never reach 5,000/day to one provider from one domain, so the mandate often does not technically apply. — [Inboxlogy](https://www.inboxlogy.com/blog/cold-email-deliverability-rules-2026); [lemlist](https://www.lemlist.com/blog/email-sender-requirements)
- **[VENDOR]** Agreement across guides: include a visible plain-text opt-out line and honour opt-outs within 48 hours / 2 days. — [YALC](https://www.yalc.ai/blog/cold-email-deliverability/); [Wayneflow](https://wayneflow.com/blog/cold-email-deliverability.html)
- **[OFFICIAL-extract]** Yahoo's own standard is to process unsubscribe requests within 2 days. — [Yahoo Sender Hub, Best practices](https://senders.yahooinc.com/best-practices)
- **[VENDOR]** Reply rate is the most reliable health signal; under 1% on a clean list is a warning. Complaint ceiling 0.3%, recommended 0.1%, read in Postmaster Tools. — [Inboxlogy](https://www.inboxlogy.com/blog/cold-email-deliverability-best-practices)
- **[VENDOR data]** Follow-ups: 4–7 total touchpoints is the common 2026 B2B benchmark; 4–6 follow-ups over 20–21 days as a starting point. — [Unify](https://www.unifygtm.com/explore/how-many-follow-ups-cold-email); [Growth Engineer](https://growthengineer.ai/blog/cold-email-follow-up-sequence)
- **[VENDOR data, conflicting]** Share of replies by step: Instantly reports 58% of replies on step one and 42% from follow-ups; another source says 57% of positive replies came from follow-ups; a third logged 29.7% of 269 human replies on a follow-up. — [SellSuccessfully](https://sellsuccessfully.io/cold-outreach-benchmarks/follow-ups/); [Saleshandy](https://www.saleshandy.com/blog/cold-email-statistics); [Woodpecker](https://woodpecker.co/blog/cold-email-statistics/)
- **[VENDOR data]** Reply timing: half of replies arrive within about two hours and 91% within three days. — [Emailchaser](https://www.emailchaser.com/learn/cold-email-statistics)
- **[VENDOR data]** Best engagement: Wednesday mornings, 7–11 AM in the recipient's local time zone. — [Saleshandy](https://www.saleshandy.com/blog/cold-email-statistics)

### Inferences
- **Recommended message spec for this campaign:** plain text; 50–100 words; no images or attachments; zero links in email 1 (the recipient's own site URL in plain text is fine and personalises the message, but avoid your own links); real-person signature with name and company, no logos; opt-out sentence in the recipient's language ("reply 'no' and I won't write again").
- **List-Unsubscribe header:** add it if the sending tool supports it per mailbox (mailto or one-click POST on your own domain). Reasoning: it gives an annoyed recipient a route other than "report spam", and spam reports are the metric with a 0.3% hard line. The trade-off is a slightly more "bulk-looking" header; no test data was found either way.
- **Sequence:** email 1 + 2 follow-ups (day 3–4, day 8–10), optionally a short third at day 16–21. Longer vendor sequences (4–7 touches) are built for sales pitches; a purchase offer is binary and extra touches mostly add complaint risk. Follow-ups as replies in the same thread.
- **Spintax / variation:** vary greeting, first line and closing so that identical bodies are not sent from hundreds of mailboxes; the strongest variation is real per-site personalisation (site name, niche, a specific page). No source was found measuring spintax effect.
- **Sending window:** weekdays, 8–11 local time of the recipient, sends spread randomly across the window with minutes between emails per mailbox; segment campaigns by time-zone band.
- **Multi-language:** one campaign per language, native-quality copy (no raw machine translation), sender persona plausible for the language, per-language opt-out wording, per-language spintax. Start with English plus 2–3 largest languages on the list rather than all at once, so reply handling keeps up.
- **Do not track opens; measure replies, positive replies, bounces and complaints.**

### Gaps
- No source surfaced on Apple Mail Privacy Protection's effect on cold-email open rates or on optimal word count; both statements above are standard practice from memory, not verified this session.
- No controlled test (2025–2026) found on List-Unsubscribe header impact in cold email, on plain text vs HTML inbox placement, or on spintax.
- Nothing found on multi-language cold sending or time-zone scheduling beyond one vendor statistic; the multi-language guidance is inference.
- Legal requirements by country (CAN-SPAM, GDPR/ePrivacy, CASL and local rules on unsolicited B2B email) were out of scope and not researched; they matter for a worldwide list.

---

## 6. Monitoring, burned-domain signals, rotation and replacement

### Takeaway
Gmail removed domain/IP reputation scores from Postmaster Tools in 2025 (v2 keeps spam rate and adds compliance status), and Microsoft rebuilt SNDS/JMRP in 2026 and removed trap-hit data, so the practical monitoring stack for a multi-domain cold sender is reply rate per mailbox, bounce rate, seed-based inbox placement tests and blocklist checks. When several mailboxes on one domain degrade, most sources advise pausing and replacing the domain instead of a 6–12 week recovery, after fixing the list or copy that caused it.

### Cited Findings
- **[OFFICIAL-extract]** Google is deprecating the old Postmaster Tools interface; all dashboards exist in v2 "with the exception of the Domain and IP Reputation dashboards, which will be retired." v2 adds a compliance dashboard for the sender guidelines. — [Google, Postmaster Tools deprecation](https://support.google.com/mail/answer/16594218); [Google, Postmaster Tools dashboards](https://support.google.com/mail/answer/14668346?hl=en)
- **[VENDOR]** From 30 September 2025 all users are redirected to Postmaster Tools v2; the High/Medium/Low/Bad reputation ratings are gone; spam rate remains. The claim that v1 was fully retired by end of 2025 is third-party only. — [Twilio](https://www.twilio.com/en-us/blog/insights/gmail-postmaster-tools-changes); [Mailgun](https://www.mailgun.com/blog/deliverability/gmail-reputation-data-is-dead-now-what/)
- **[INDUSTRY]** Microsoft moved SNDS to a new portal on 8 June 2026 with an OAuth 2.0 API replacing the old CSV "Automated Data Access" links. — [Postmastery](https://www.postmastery.com/the-first-big-snds-update-in-years-what-changed-and-why-it-matters/); [Spam Resource](https://www.spamresource.com/2026/06/snds-and-jmrp-in-transition.html)
- **[INDUSTRY]** SNDS access keys now expire every 30 days; JMRP reports are ARF-standardised with the sender address redacted and the message body removed; JMRP feeds must be linked to a verified SNDS account; complaint sample downloads are discontinued. — [HetrixTools](https://docs.hetrixtools.com/microsoft-snds-changes-july-2026/); [emailexpert](https://emailexpert.com/microsoft-overhauls-snds-jmrp-postmaster-tools-what-to-fix/)
- **[INDUSTRY]** Microsoft stopped including spam-trap hit counts in the SNDS data report from 22 July 2026. — [emailexpert](https://emailexpert.com/microsoft-microsoft-snds-trap-hit-data-removedremoves-trap-hit-data-as-snds-and-jmrp-changes-disrupt-complaint-workflows/)
- **[VENDOR]** Recovery of a burned domain takes 6–12 weeks of controlled sending with no revenue from it; most teams find a new domain faster and cheaper. (This source sells pre-warmed mailboxes.) — [Puzzle Inbox](https://puzzleinbox.com/blog/when-to-replace-sending-domains)
- **[VENDOR]** Retire when recovery exceeds 6–8 weeks with no upward trend, when complaints stay above 0.1% after two full warmup cycles, or after a second listing on a major blocklist. — [FirstSales](https://firstsales.io/blog/when-to-retire-a-burned-domain)
- **[VENDOR]** First step is to stop sending from the affected domain; if several mailboxes on the same domain are affected, the problem is domain reputation, not one mailbox. — [Salesforge help](https://help.salesforge.ai/en/articles/10333622-how-to-recover-a-burned-domain); [Mailshake](https://mailshake.com/blog/burned-cold-email-mailbox/)
- **[VENDOR]** "A new domain with the same list burns just as fast"; the costly mistake is discarding a good domain when the real cause was a bad list or pushy copy. — [Mailshake](https://mailshake.com/blog/burned-cold-email-mailbox/)
- **[VENDOR]** Spamhaus DBL (domain) and SBL (IP) listings have different recovery processes. — [Folderly](https://lens.folderly.com/blog/recover-domain-after-blacklist)

### Inferences
- **SNDS is of little use for mailboxes on Google Workspace or Microsoft 365**, because SNDS reports on IP ranges the sender controls and those mailboxes send from the provider's shared IPs. It becomes relevant only with private SMTP infrastructure on dedicated IPs.
- **Postmaster Tools is partly blind for this setup:** reputation grades are gone and (from memory, see Gaps in section 1) low-volume domains show little or no data. Still register every sending domain: the compliance dashboard and any spam-rate datapoint are free.
- **Working alert thresholds (synthesis of sections 1, 4, 5 and vendor rules; not official):**

| Signal | Watch | Pause the mailbox/domain |
|---|---|---|
| Hard bounce rate per campaign | >2% | >3% (platforms auto-pause near 5%) |
| Gmail spam rate (Postmaster, if shown) | >0.1% | ≥0.3% |
| Reply rate on a verified, targeted list | <1% | falling week over week alongside placement loss |
| Seed inbox placement at Gmail/Outlook | below ~80% | majority in spam on two consecutive tests |
| Warmup mail landing in spam | any rise | sustained over several days |
| Blocklist | any listing | Spamhaus DBL listing, or second listing |
| SMTP errors | 4xx deferrals rising | 5xx policy rejections (Gmail 550 5.7.x, Outlook 550 5.7.515) |

- **Burn procedure:** (1) stop cold sends on every mailbox of the domain, leave warmup on; (2) find the cause first: which list segment, which copy variant, which language; (3) run a seed test after 7–14 days; (4) if not recovered within 2–4 weeks, retire the domain and redirect it to the main site; (5) never move the same list and copy to a fresh domain unchanged.
- **Spare capacity.** Keep 20–30% extra domains warmed and idle (sending warmup only) so a burned cohort is replaced the same day instead of after a 3–4 week warmup. This figure is a common practitioner rule that I did not find sourced; treat it as my recommendation. At 20–80 working domains (3-email sequence) that means roughly 5–25 spares.
- **Isolation.** Split domains into pools by risk (personal/named addresses vs role addresses vs catch-all; by language) so one bad segment cannot burn the whole fleet; use different registrars/DNS and avoid a shared tracking domain across pools.
- **Inbox placement tools.** GlockApps, MailReach, EmailGuard and the built-in tests in Instantly/Smartlead are the usual options for seed tests; run them weekly per pool and after any copy change.

### Gaps
- Search returned nothing usable on GlockApps, MailReach, EmailGuard or Instantly/Smartlead placement-test pricing, seed-list composition or accuracy; they are named here from general knowledge only.
- No sourced figure for "20–30% spare domains" or for expected domain lifetime/burn rate per month in 2026.
- No primary Microsoft page on the 2026 SNDS/JMRP changes was read; details come from industry blogs, one of which noted the new portal still had bugs.
- No independent data on recovery success rates for burned domains; all recovery-versus-replace guidance comes from vendors who sell replacement mailboxes.

---

## 7. Benchmarks 2025–2026: open rates, reply rates, bounces, emails per positive reply

### Takeaway
Published reply-rate averages range from 0.74% per contact (Smartlead median, H1 2026) to 3.4–4.5% per email (Instantly, Hunter, Saleshandy), because vendors count differently; a realistic planning figure is one reply per 30–135 contacts. Typical bounce rates are 1.5–1.7%, and open rate should not be used as a metric at all.

### Cited Findings
- **[VENDOR data]** Instantly 2026 benchmark report (2025 sends): average reply rate 3.43%; top quartile ≥5.5%; top 10% ≥10.7%. — [Pitchradius](https://www.pitchradius.com/blog/cold-email-reply-rate); [SyncGTM](https://syncgtm.com/blog/cold-email-statistics)
- **[VENDOR data]** Smartlead 2026 report, over 850 million emails in H1 2026: the median sender got one reply per 135 contacts (0.74%); the top 10% one reply per 38 contacts; the top 5% one per 26. Typical bounce rate 1.54%. — [Smartlead](https://www.smartlead.ai/blog/what-are-good-conversion-metrics-for-cold-emails); [Coldops](https://coldops.io/blog/cold-email-benchmarks-2026)
- **[VENDOR data]** Hunter 4.5%, Saleshandy 4.5%, Belkins 0.45% per email sent. — [Artem Smirnov](https://smirnovartem.com/blog/cold-email-reply-rate-benchmarks); [Saleshandy](https://www.saleshandy.com/blog/cold-email-statistics)
- **[VENDOR]** Conversions between datasets: about 135 contacts per reply at 0.74%, about 67 at 1.5%, about 29 at 3.43%. Definitions differ: Instantly counts all replies over emails sent; Smartlead counts replies per person contacted. — [Alienmail](https://alienmail.io/blog/cold-email-benchmarks)
- **[VENDOR]** Top performers hold bounce below 2%. — [Coldops](https://coldops.io/blog/cold-email-benchmarks-2026)
- **[VENDOR]** Open data is inflated by privacy features and not worth the tracking risk. — [InMotion](https://inmotionmktg.com/blog/cold-email-best-practices/)

### Inferences
- **Expected reply volume for this campaign (my arithmetic on vendor benchmarks).** At 500–2,000 new contacts/day: Smartlead-median performance (1 per 135) gives about 4–15 replies/day; top-10% performance (1 per 38) gives about 13–53 replies/day.
- **Positive replies.** No sourced positive-share figure was found. If one third to one half of replies are positive (a common practitioner assumption, unverified), that is roughly 80–400 contacts per positive reply across the median-to-top-decile range, i.e. about 1–25 positive replies per day at the stated volume.
- **A purchase offer is not a sales pitch.** "I'd like to buy your website" asks the recipient for nothing and is relevant to every owner on the list, so reply rates above the general median are plausible; the benchmarks above are dominated by B2B sales outreach. Measure in a 1,000–2,000 contact pilot before sizing the infrastructure.
- **Use replies per 100 contacts and positive replies per 1,000 contacts as the KPIs;** open rate is unusable once tracking is off and unreliable when on.
- **A falling reply rate is the earliest deliverability alarm** available without Postmaster reputation data.

### Gaps
- Neither Instantly's nor Smartlead's primary report was opened; figures come through secondary summaries and the two reports are not comparable (per email vs per contact).
- No sourced figure for the share of replies that are positive, or for emails per positive reply.
- No benchmark exists in the sources for website-acquisition outreach, for role addresses, or by language/GEO.
- No source retrieved on Apple Mail Privacy Protection's share of opens in 2025–2026; the "ignore opens" advice rests on vendor consensus only.
