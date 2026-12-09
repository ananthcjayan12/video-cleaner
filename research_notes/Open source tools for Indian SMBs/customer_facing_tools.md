# Free open-source / free-to-self-host CUSTOMER-FACING business software for Kerala small shops & clinics (as of 9 Dec 2026)

Method note: GitHub stars, licence SPDX IDs, last-push dates and latest-release dates below were pulled live from the GitHub API on 2026-12-09 (`gh api repos/<owner>/<repo>` and `/releases/latest`). Each repo link is the source for those numbers. Licence wording was read directly from each repo's LICENSE file. Pricing/paywall facts come from vendor pricing pages and docs. Items not verified this session are in Inferences or Gaps.

---

## Q1. What are the strongest tools per category, and how mature/active are they in 2026?

### Takeaway
Every core category has at least one actively maintained (release in Nov–Dec 2026) self-hostable option. The best "reel-able" picks are Chatwoot (WhatsApp/Instagram inbox), Twenty or EspoCRM or Krayin (CRM), Zammad or FreeScout (helpdesk), Listmonk (newsletters), Postiz (social scheduling), Formbricks/HeyForm/OpnForm (forms), and Easy!Appointments or Cal.diy (booking). Loyalty/rewards is genuinely thin: no mature open-source option exists.

### Cited Findings

**Maturity snapshot (GitHub API, 2026-12-09)**

| Category | Tool | Stars | Licence (GitHub SPDX / actual) | Latest release | Active 2026? |
|---|---|---|---|---|---|
| CRM | Twenty | 62,042 | NOASSERTION; actually AGPL-3.0 + commercial `@license Enterprise` files | v2.70.0, 7 Dec 2026 | Yes, very |
| CRM | Krayin (laravel-crm) | 24,301 | MIT | v2.2.8, 6 Nov 2026 | Yes |
| CRM | EspoCRM | 3,712 | AGPL-3.0 | 10.1.5, 30 Nov 2026 | Yes |
| CRM | SuiteCRM 8 (SuiteCRM-Core) | 290 (Core repo only) | AGPL-3.0 | v8.10.2, 31 Jul 2026 | Yes, slower |
| Inbox | Chatwoot | 41,187 | NOASSERTION; actually MIT + proprietary `enterprise/` dir | v4.20.3, 2 Dec 2026 | Yes, very |
| Inbox/bot | Tiledesk | 333 (installer repo) | MIT | pushed 4 Dec 2026 | Yes |
| Inbox | Papercups | 6,122 | MIT | last push Feb 2024 | No – dormant, drop |
| Helpdesk | Zammad | 6,187 | AGPL-3.0 | 7.3.1, 7 Dec 2026 | Yes |
| Helpdesk | FreeScout | 4,699 | AGPL-3.0 | 1.8.254, 5 Dec 2026 | Yes |
| Helpdesk | osTicket | 4,028 | GPL-2.0 | v1.18.5, 2 Dec 2026 | Yes (maintenance) |
| Helpdesk | Frappe Helpdesk | 3,536 | AGPL-3.0 | v16.3.0, 4 Dec 2026 | Yes |
| Helpdesk | Helpy | 2,465 | MIT | last push Mar 2023 | No – dormant, drop |
| Email | Listmonk | 24,623 | AGPL-3.0 | v7.0.0-beta.3, 28 Nov 2026 | Yes |
| Email | Mautic | 11,188 | GPL-3.0 (LICENSE.txt) | 7.2.3, 25 Nov 2026 | Yes |
| Email | Keila | 2,279 | AGPL-3.0 | 0.40.2, 4 Nov 2026 | Yes (small) |
| Social | Postiz | 43,358 | AGPL-3.0 | v2.26.2, 7 Dec 2026 | Yes, very |
| Social | Mixpost (Lite) | 4,000 | MIT | 2.6.0, 16 Mar 2026 (no push since) | Slowing (Lite) |
| Forms | Formbricks | 13,347 | NOASSERTION; actually AGPL-3.0 + `ee/` commercial dir | 6.2.7, 7 Dec 2026 | Yes |
| Forms | HeyForm | 9,106 | AGPL-3.0 | v3.0.8, 23 Nov 2026 | Yes |
| Forms | OpnForm | 4,058 | NOASSERTION; actually AGPL-3.0 + `api/app/Enterprise` commercial dir | v2.8.8, 8 Dec 2026 | Yes |
| Forms | LimeSurvey | 3,813 | GPL (LICENSE header "free & open-source"; GPL-2.0+ per project) | no GitHub "release" objects; pushed 9 Dec 2026 | Yes |
| Booking | Cal.diy (ex-Cal.com repo) | 50,690 | MIT | v6.2.0, 1 Mar 2026 | Pushes to Nov 2026, releases stalled |
| Booking | Easy!Appointments | 4,535 | GPL-3.0 | 1.6.1, 19 Oct 2026 | Yes |
| Booking | LibreBooking (resource booking) | 864 | GPL-3.0 | pushed 9 Dec 2026 | Yes |
| Referral | RefRef | 253 | AGPL-3.0 | pushed Mar 2026 | Early-stage |
| Loyalty | Stampee (stamp cards) | 37 | MIT | pushed Mar 2026 | Hobby-scale |
| Unofficial WA | Baileys | 11,911 | no SPDX detected | v7.2.0, 9 Dec 2026 | Yes (ToS risk) |
| Unofficial WA | Evolution API | 10,307 | Apache-2.0 + extra conditions | 2.3.8, 23 Nov 2026 | Yes (ToS risk) |
| Unofficial WA | WAHA | 8,047 | Apache-2.0 | 2026.11.1, 2 Dec 2026 | Yes (ToS risk) |

Sources (stars/licence/release per row): [Twenty](https://github.com/twentyhq/twenty), [Krayin](https://github.com/krayin/laravel-crm), [EspoCRM](https://github.com/espocrm/espocrm), [SuiteCRM-Core](https://github.com/SuiteCRM/SuiteCRM-Core), [Chatwoot](https://github.com/chatwoot/chatwoot), [Tiledesk](https://github.com/Tiledesk/tiledesk), [Papercups](https://github.com/papercups-io/papercups), [Zammad](https://github.com/zammad/zammad), [FreeScout](https://github.com/freescout-help-desk/freescout), [osTicket](https://github.com/osTicket/osTicket), [Frappe Helpdesk](https://github.com/frappe/helpdesk), [Helpy](https://github.com/helpyio/helpy), [Listmonk](https://github.com/knadh/listmonk), [Mautic](https://github.com/mautic/mautic), [Keila](https://github.com/pentacent/keila), [Postiz](https://github.com/gitroomhq/postiz-app), [Mixpost](https://github.com/inovector/mixpost), [Formbricks](https://github.com/formbricks/formbricks), [HeyForm](https://github.com/heyform/heyform), [OpnForm](https://github.com/OpnForm/OpnForm), [LimeSurvey](https://github.com/LimeSurvey/LimeSurvey), [Cal.diy](https://github.com/calcom/cal.diy), [Easy!Appointments](https://github.com/alextselegidis/easyappointments), [LibreBooking](https://github.com/LibreBooking/librebooking), [RefRef](https://github.com/amicalhq/refref), [Stampee](https://github.com/danlim26/stampee), [Baileys](https://github.com/WhiskeySockets/Baileys), [Evolution API](https://github.com/evolution-foundation/evolution-api), [WAHA](https://github.com/devlikeapro/waha)

- The `calcom/cal.com` GitHub URL now redirects to `calcom/cal.diy` (API lookup of calcom/cal.com returned calcom/cal.diy) — [GitHub calcom/cal.diy](https://github.com/calcom/cal.diy)
- Evolution API's repo has moved from the EvolutionAPI org to `evolution-foundation/evolution-api` (API redirect) — [GitHub](https://github.com/evolution-foundation/evolution-api)
- Loyalty category: a 2026 review says most GitHub loyalty repos have <200 stars and no recent activity; Open Loyalty's open-source edition was capped at 200 customers and the company pivoted to commercial-only — [joy.so "Open Source Loyalty Platform: The Honest Guide (2026)"](https://joy.so/blog/loyalty-platform-open-source/); [OpenLoyalty mirror](https://github.com/apoorvanand/OpenLoyalty) (note: joy.so is a competing vendor)
- Stampee is a self-hostable digital stamp-card loyalty system for cafés, salons, spas, local shops (MIT, React/TypeScript) — [GitHub danlim26/stampee](https://github.com/danlim26/stampee); [dev.to author post](https://dev.to/digital90210/i-built-a-free-open-source-digital-loyalty-platform-for-small-businesses-285n)
- "Reward Loyalty" is self-hosted but proprietary (sold on CodeCanyon) — not open source — [CodeCanyon](https://codecanyon.net/item/reward-loyalty/46120964)
- RefRef: "Open Source Referral and Affiliate Marketing Platform" (AGPL-3.0) — [GitHub amicalhq/refref](https://github.com/amicalhq/refref)

### Inferences
- Drop Helpy and Papercups (no commits since 2023/early 2024). Mixpost Lite has had no push since March 2026, so present it as a "slowing" option behind Postiz.
- SuiteCRM's star count is low only because SuiteCRM 8 lives in a separate "Core" repo; it is older and heavier than EspoCRM/Krayin, so not ideal for a reel aimed at non-technical shop owners.
- For loyalty, the honest message for a reel is "there's no good free loyalty app yet; use a CRM tag/points field (Twenty/EspoCRM/Krayin custom field) + WhatsApp message." Stampee is a demo-grade option only.

### Gaps
- LimeSurvey does not publish GitHub "release" objects, so the latest release date was not captured (repo pushed 9 Dec 2026).
- Twenty, Chatwoot, Formbricks, OpnForm, Mautic show "NOASSERTION" on GitHub because of mixed/custom licence files; actual terms are described in Q2.
- No reliable Reddit/HN reliability reports were gathered in this session (tool-call budget); community reliability claims are absent.

---

## Q2. Licences: which are genuinely OSI open source, and exactly what is paywalled?

### Takeaway
Fully OSI open source with no enterprise paywall in the code: Krayin (MIT), EspoCRM (AGPL), SuiteCRM (AGPL), Zammad (AGPL), FreeScout (AGPL core, paid add-on modules), osTicket (GPL-2.0), Frappe Helpdesk (AGPL), Listmonk (AGPL), Mautic (GPL-3.0), Keila (AGPL), Postiz (AGPL, no self-host feature gap), HeyForm (AGPL), Easy!Appointments (GPL-3.0), Cal.diy (MIT). "Open core" with commercial code in the repo: Chatwoot (Captain AI, roles, branding, SLA, audit logs, SSO paywalled), Twenty (SSO, row-level permissions behind self-host Organization key), Formbricks (SSO/roles/audit/AI analysis/workflows paywalled), OpnForm (Enterprise dir: OIDC SSO). Mixpost Lite is MIT but Instagram etc. require paid Pro. Cal.com itself went closed-source in April 2026.

### Cited Findings
**Chatwoot**
- LICENSE: everything outside `enterprise/` is MIT ("MIT Expat"); `enterprise/` is under a separate proprietary licence — [Chatwoot LICENSE](https://github.com/chatwoot/chatwoot/blob/develop/LICENSE)
- `enterprise/app/models` contains Captain, Copilot, SLA policy, custom role, SAML settings, agent capacity, call (voice), campaign recipient, audit models — [GitHub enterprise dir](https://github.com/chatwoot/chatwoot/tree/develop/enterprise/app/models)
- Self-hosted plans: Community $0; Premium Support $19/agent/month; Enterprise $99/agent/month. Community lacks Captain AI, voice calls, custom branding, agent capacity, roles & permissions, priority support; SSO/SAML, SLA policies, audit logs are Enterprise-only — [Chatwoot self-hosted pricing](https://www.chatwoot.com/pricing/self-hosted-plans/)
- Captain is described as "Chatwoot's AI agent" that automates responses and handles common queries — [Chatwoot README](https://github.com/chatwoot/chatwoot)

**Twenty CRM**
- Mostly AGPL-3.0, but files marked `/* @license Enterprise */` are under the "Twenty.com Commercial License", usable in production only with a valid Twenty Enterprise Edition subscription; SDK/CLI/UI packages are MIT; an AGPL section-7 "Twenty Application Exception" is added — [Twenty LICENSE](https://github.com/twentyhq/twenty/blob/main/LICENSE)
- Billing FAQ: self-hosters needing Premium features (SSO, row-level permissions "and more") must buy the Organization (Self-Hosted) licence; Twenty docs pages conflict on whether row-level permissions are in free self-host — [Twenty billing FAQ](https://docs.twenty.com/user-guide/billing/how-tos/billing-faq); [Twenty pricing plans doc](https://docs.twenty.com/user-guide/billing/capabilities/pricing-plans)
- Cloud Pro $9/user/month; Organization $39/user/month (yearly); "self-hosting the open source core is free" — [Twenty pricing](https://www.twenty.com/pricing) (via search summary; self-hosted Organization price not confirmed)

**Formbricks**
- LICENSE: `apps/web/modules/ee` is commercial; SDK packages MIT; rest AGPLv3 — [Formbricks LICENSE](https://github.com/formbricks/formbricks/blob/main/LICENSE)
- The `ee/` directory includes: ai-translation, analysis, audit-logs, sso, role-management, teams, two-factor-auth, whitelabel, workflows, quotas, contacts, data-retention, billing — [GitHub ee dir](https://github.com/formbricks/formbricks/tree/main/apps/web/modules/ee)
- Pricing page: Community Edition "free to use, forever" with surveys on every channel, API and webhooks; paid "Experience Suite" (self-hosted annual licence, price on quote, priced by yearly responses) adds AI analysis/dashboards, workflows & alerts, SSO, roles, audit logs; no response cap listed for Community — [Formbricks pricing](https://formbricks.com/pricing)

**OpnForm**
- LICENSE: AGPLv3 except `api/app/Enterprise` (separate licence); that directory currently contains `Oidc` (SSO) — [OpnForm LICENSE](https://github.com/OpnForm/OpnForm/blob/main/LICENSE); [Enterprise dir](https://github.com/OpnForm/OpnForm/tree/main/api/app/Enterprise)

**HeyForm** — AGPL-3.0 — [HeyForm README](https://github.com/heyform/heyform)

**Postiz**
- Self-hosted edition "Free forever (AGPL-3.0)"; README says no difference between hosted and self-hosted versions — [Postiz README](https://github.com/gitroomhq/postiz-app)

**Mixpost**
- Lite = MIT and free, but covers only Facebook Pages, Mastodon, X; Pro ($299 one-time) adds the other networks (incl. Instagram), API, MCP server, AI assistant, approval workflows; Enterprise $1,199 one-time (SaaS/billing); 1 year of updates — [Mixpost repo](https://github.com/inovector/mixpost); [Mixpost pricing (mirror)](https://siteproxy.ruqli.workers.dev/https/mixpost.app/pricing); [Blotato comparison](https://www.blotato.com/blog/mixpost-vs-postiz). One third-party page wrongly lists these as monthly — conflicting, official page says one-time.

**Cal.com → Cal.diy (licence change in 2026)**
- 14 Apr 2026: Cal.com announced its production codebase is going closed source, citing AI-driven security threats; it released Cal.diy under MIT (previously AGPL-3.0) — [Cal.com blog](https://cal.com/blog/cal-diy-open-source-to-closed-source); [It's FOSS](https://itsfoss.com/news/cal-com-goes-proprietary/); [AlternativeTo](https://alternativeto.net/news/2026/4/cal-com-is-going-closed-source-with-a-major-shift-in-its-license-strategy/)
- Cal.diy README: "100% MIT-licensed", "a fork of Cal.com with all enterprise/commercial code removed"; Teams, Organizations, Insights, Workflows (e.g., reminder workflows), SSO/SAML removed; no hosted version; "strictly recommended for personal, non-production use"; commercial users pointed to Cal.com — [Cal.diy README](https://github.com/calcom/cal.diy)
- Cal.diy is maintained by former Cal.com interns — [search summary of Cal.com blog/It's FOSS](https://itsfoss.com/news/cal-com-goes-proprietary/)

**Evolution API** — Apache-2.0 plus extra conditions: must not remove logo/copyright from its frontend, and must display a notice that Evolution API is used (else commercial licence may be required) — so it is NOT plain OSI Apache — [Evolution API LICENSE](https://github.com/evolution-foundation/evolution-api/blob/main/LICENSE)

**Mautic** — LICENSE.txt: "Mautic – Open source marketing automation software" (GPL-3.0 per project) — [Mautic repo](https://github.com/mautic/mautic)

**Krayin** — MIT, but WhatsApp lead capture is a separate (paid) "Krayin CRM WhatsApp Extension" — [Krayin README](https://github.com/krayin/laravel-crm); [Krayin WhatsApp extension](https://krayincrm.com/extensions/krayin-crm-whatsapp-extension/)

### Inferences
- In reels, call Chatwoot, Twenty, Formbricks, OpnForm "open-core" (free community edition, some paid features) — not "fully open source". Cal.com should now be described as "closed source; its free community fork is Cal.diy".
- Cal.diy's removal of Workflows means no built-in SMS/WhatsApp/email reminder workflows — a big minus for clinics; Easy!Appointments is the safer booking recommendation for production use.
- Chatwoot's free Community edition still covers the core shared-inbox use (multiple staff answering WhatsApp/Instagram/website chat); the AI bot (Captain) and staff role restrictions are paid.

### Gaps
- Exact Twenty self-hosted Organization price not confirmed (third-party sources say $19/user/month; conflicting).
- Formbricks Experience Suite price not public.
- Whether Krayin's WhatsApp extension is paid and its price was not verified.
- FreeScout's paid modules (e.g., WhatsApp, Telegram, satisfaction ratings modules) were not verified this session.
- EspoCRM's paid "Advanced Pack"/extensions (workflows/BPM) were not verified this session.

---

## Q3. India fit: WhatsApp (official vs unofficial), Instagram DM, Malayalam/Indian languages

### Takeaway
Only official WhatsApp Business Cloud API integrations are safe for a shop's main number: Chatwoot (Cloud API with Meta embedded signup, or Twilio) and Zammad (built-in WhatsApp channel since 6.3, Cloud API mandatory) qualify. Baileys/whatsapp-web.js/Evolution API/WAHA use the WhatsApp Web protocol and violate WhatsApp terms — risk of temporary/permanent number bans. Malayalam UI exists in Chatwoot and Listmonk; Hindi in Zammad, Easy!Appointments (also Marathi), Listmonk, Chatwoot (plus Tamil, Bengali, Urdu).

### Cited Findings
**WhatsApp – official route**
- Chatwoot WhatsApp options: Quick setup with Meta (embedded signup), manual Cloud API setup, and Twilio; some features only work with Cloud API. On self-hosted, Quick setup requires the admin to configure their own Meta app (App ID, Configuration ID, App Secret) — [Chatwoot self-hosted embedded signup docs](https://developers.chatwoot.com/self-hosted/configuration/features/integrations/whatsapp-embedded-signup); [Chatwoot help: embedded signup](https://www.chatwoot.com/hc/user-guide/articles/1752129193-how-to-use-whatsapp-embedded-signup); [manual flow](https://www.chatwoot.com/hc/user-guide/articles/1756799850-how-to-setup-a-whats_app-channel-manual-flow)
- Chatwoot README lists channels: website live chat, email, Facebook, Instagram, Twitter, WhatsApp, Telegram, Line, SMS — [Chatwoot README](https://github.com/chatwoot/chatwoot)
- Chatwoot Instagram on self-hosted needs your own Instagram app; Instagram via Facebook Login being phased out from v4.1, replaced by Instagram Business Login — [Chatwoot Instagram channel setup](https://developers.chatwoot.com/self-hosted/configuration/features/integrations/instagram-channel-setup)
- Zammad: built-in WhatsApp channel since 6.3; WhatsApp Cloud API mandatory; regular WhatsApp Business app will not work; number cannot already be used in the WhatsApp/WA Business app; Zammad must be reachable from the internet for webhooks — [Zammad admin docs: WhatsApp](https://admin-docs.zammad.org/en/latest/channels/whatsapp/index.html); [setup](https://admin-docs.zammad.org/en/latest/channels/whatsapp/setup.html)

**WhatsApp – unofficial route (ban risk)**
- WhatsApp's help centre says using or linking accounts to unofficial versions of WhatsApp violates its Terms and can lead to temporary or permanent bans; Baileys/whatsapp-web.js READMEs state they are not affiliated with WhatsApp and cannot guarantee you won't be blocked — [summary of WhatsApp help + library READMEs via search](https://whatsapp.checkleaked.cc/fa/blog/whatsapp-cloud-api-vs-unofficial); [Chatfuel warning on self-hosted wrapper](https://chatfuel.com/blog/self-hosted-whatsapp-api-warning)
- Evolution API is a REST wrapper around Baileys/whatsmeow and inherits its detection profile; WAHA uses the unofficial WhatsApp Web protocol — [Prateeksha blog](https://prateeksha.com/blog/whatsapp-automation-ban-risk-official-vs-unofficial-api); [Spoki](https://spoki.com/en/blog/official-whatsapp-business-api-vs-unofficial-tools-the-risk)
- Triggers cited: new numbers, high volume, cold outreach, identical bulk messages; a banned number can lose chat history/contacts. Note these sources are mostly vendors selling official API access; no authoritative ban-rate data exists — [Spoki](https://spoki.com/en/blog/official-whatsapp-business-api-vs-unofficial-tools-the-risk); [asksuite](https://asksuite.com/blog/unofficial-whatsapp-api-hotels-risks/)

**Languages (UI translation files in repos, checked 2026-12-09)**
- Chatwoot dashboard locales include `ml` (Malayalam), `hi`, `ta`, `bn`, `ne`, `ur`, `ur_IN` — [Chatwoot locale dir](https://github.com/chatwoot/chatwoot/tree/develop/app/javascript/dashboard/i18n/locale)
- Listmonk i18n includes `ml.json` (Malayalam) and `hi.json` — [Listmonk i18n](https://github.com/knadh/listmonk/tree/master/i18n)
- Zammad i18n includes Hindi (`zammad.hi-in.po`), no Malayalam file — [Zammad i18n](https://github.com/zammad/zammad/tree/develop/i18n)
- Easy!Appointments languages include Hindi and Marathi, no Malayalam — [Easy!Appointments language dir](https://github.com/alextselegidis/easyappointments/tree/master/application/language)
- FreeScout: no Indian-language translation files — [FreeScout lang dir](https://github.com/freescout-help-desk/freescout/tree/dist/resources/lang)

### Inferences
- Even without a Malayalam UI, all these tools store and send Malayalam (Unicode) message content; the UI-language matters only to staff.
- Meta charges per-conversation/template fees on the Cloud API, so "free software" ≠ free WhatsApp messaging; reels should say the software is free but WhatsApp marketing templates cost per message (pricing not verified this session).
- Recommended framing for a reel: "Use Chatwoot + official WhatsApp Cloud API; never connect your main shop number to QR-code-scan 'free WhatsApp API' tools."

### Gaps
- UPI/INR: none of the tools verified to have native UPI payment links; INR currency support in CRMs (EspoCRM/Twenty/Krayin) not verified this session.
- Malayalam UI coverage for Twenty, EspoCRM, Krayin, Postiz, Formbricks, HeyForm, OpnForm was not checked (Twenty locales file existed but contents not read).
- Current Meta WhatsApp per-message pricing for India not verified.

---

## Q4. AI features and AI connectability (API, webhooks, MCP)

### Takeaway
Twenty has a built-in MCP server and AI agents; Postiz ships an MCP endpoint inside its backend; Mixpost's MCP server is Pro-only; Chatwoot's AI (Captain/Copilot) is paid but it has a REST API and community MCP servers; Listmonk and Twenty also have community MCP servers. Formbricks Community includes API and webhooks; its AI analysis is paid.

### Cited Findings
- Twenty docs include an MCP capability page (`user-guide/ai/capabilities/mcp`) and README advertises "AI agents and chats" — [Twenty MCP docs source](https://github.com/twentyhq/twenty/tree/main/packages/twenty-docs/user-guide/ai/capabilities); [Twenty AI docs](https://docs.twenty.com/user-guide/ai/overview)
- Community Twenty MCP server: mhenry3164/twenty-crm-mcp-server (110 stars, MIT, CRUD on people/companies/tasks/notes) — [GitHub](https://github.com/mhenry3164/twenty-crm-mcp-server)
- Postiz: MCP server built into the backend at `/mcp`, `/mcp/:apiKey`, `/mcp-oauth`; self-hosters point MCP at their own instance — [Postiz README](https://github.com/gitroomhq/postiz-app); [mcpservers.org Postiz MCP](https://mcpservers.org/servers/postiz-mcp)
- Postiz channels: X, LinkedIn, Instagram, Facebook, TikTok, YouTube, Threads, Pinterest, Reddit, Bluesky, Mastodon (no WhatsApp) — [Postiz README](https://github.com/gitroomhq/postiz-app)
- Mixpost: MCP server, API and AI assistant are Pro features — [Blotato comparison](https://www.blotato.com/blog/mixpost-vs-postiz)
- Chatwoot: Captain AI agent and Copilot are in the proprietary `enterprise/` dir and paid on self-host — [Chatwoot enterprise models](https://github.com/chatwoot/chatwoot/tree/develop/enterprise/app/models); [pricing](https://www.chatwoot.com/pricing/self-hosted-plans/)
- Community Chatwoot MCP servers exist but are tiny (fazer-ai/mcp-chatwoot 14 stars; hugoblanc/chatwoot-mcp 12) — [GitHub fazer-ai/mcp-chatwoot](https://github.com/fazer-ai/mcp-chatwoot)
- Community Listmonk MCP server: rhnvrm/listmonk-mcp (45 stars, MIT, updated 1 Dec 2026) — [GitHub](https://github.com/rhnvrm/listmonk-mcp)
- Formbricks Community: API and webhooks included; AI analysis paid — [Formbricks pricing](https://formbricks.com/pricing)
- Tiledesk: open-source (MIT) LLM chatbot builder with human handoff, Docker Compose/Helm install — [GitHub Tiledesk](https://github.com/Tiledesk/tiledesk)

### Inferences
- The cheapest "AI receptionist" stack for a shop without paying Chatwoot Enterprise: Chatwoot Community + Agent Bot webhook → n8n or a small LLM script (Chatwoot supports agent bots via API; not re-verified this session).
- For a Claude/ChatGPT-connected demo reel, Twenty (native MCP) and Postiz (native MCP) are the easiest showcases.

### Gaps
- Official MCP status for Chatwoot, Zammad, EspoCRM, Krayin, Easy!Appointments, Cal.diy not verified (none found in quick GitHub search for Chatwoot).
- Krayin's "Magic AI" / OpenAI features not verified.

---

## Q5. Ease of self-hosting and mobile access

### Takeaway
Not verified in depth this session. Key verified points: Cal.diy itself warns self-hosting requires advanced server knowledge; Zammad and Chatwoot need a publicly reachable server for WhatsApp webhooks; Chatwoot self-host Instagram needs your own Meta app review. All listed tools ship Docker images per their repos.

### Cited Findings
- Cal.diy: "Self-hosting requires advanced knowledge of server administration, database management, and securing sensitive data"; needs Node ≥18, PostgreSQL ≥13; Docker image `calcom/cal.diy` — [Cal.diy README](https://github.com/calcom/cal.diy)
- Zammad WhatsApp requires internet-reachable system and correct FQDN — [Zammad docs](https://admin-docs.zammad.org/en/latest/channels/whatsapp/index.html)
- Chatwoot self-host Quick setup needs own Meta app; Instagram needs own Instagram app — [Chatwoot docs](https://developers.chatwoot.com/self-hosted/configuration/features/integrations/whatsapp-embedded-signup)
- Tiledesk: Docker Compose and Helm installs — [Tiledesk](https://github.com/Tiledesk/tiledesk)
- Twenty ships a `twenty-docker` package in its monorepo — [Twenty packages](https://github.com/twentyhq/twenty/tree/main/packages)

### Inferences (prior knowledge, NOT verified this session — report writer should treat as indicative)
- Listmonk is a single Go binary + PostgreSQL, very light (runs on <1 GB RAM); FreeScout/osTicket/EspoCRM/Easy!Appointments are PHP+MySQL and run on cheap shared hosting or 1–2 GB VPS; Zammad (Elasticsearch) and Chatwoot (Rails+Sidekiq+Postgres+Redis) typically need ~4 GB RAM; Twenty and Postiz need ~2–4 GB.
- Chatwoot has official iOS/Android agent apps; Zammad, FreeScout (paid mobile app), and most others are mobile-web/PWA. Not verified this session.
- Coolify/Elestio/Railway one-click templates exist for most popular ones (Chatwoot, Listmonk, Twenty, Postiz, Formbricks, Cal.com/diy) — not verified this session.

### Gaps
- Official minimum RAM figures, one-click installer availability, and mobile apps were not fetched (tool budget). Needs a follow-up pass on each project's install docs.

---

## Q6. Shop pain each tool solves (owner's words) and paid tools replaced

### Takeaway
Mapping below combines verified features (from sources above) with suggested owner-language hooks (the hooks are editorial suggestions, not sourced facts).

### Cited Findings (feature basis) + suggested hook
| Tool | Replaces (paid) | Owner pain (suggested hook) | Verified feature basis |
|---|---|---|---|
| Chatwoot | WATI, Interakt, AiSensy, Zoho Desk/Intercom/Freshchat | "3 staff, one WhatsApp + Insta, who replied to whom?" | Shared inbox for website chat, WhatsApp, Instagram, FB, email, Telegram — [README](https://github.com/chatwoot/chatwoot) |
| Zammad | Freshdesk, Zoho Desk | "Complaints get lost between WhatsApp and email" | WhatsApp Cloud API channel → tickets into groups — [Zammad docs](https://admin-docs.zammad.org/en/latest/channels/whatsapp/index.html) |
| FreeScout | Help Scout | "One shared support@ email for all staff" | Help Scout-style mailbox, AGPL — [repo](https://github.com/freescout-help-desk/freescout) |
| Twenty | HubSpot, Salesforce, Pipedrive | "Customer details are in 5 notebooks" | Modern CRM with AI agents and MCP — [repo](https://github.com/twentyhq/twenty) |
| Krayin | Pipedrive/Zoho CRM | "Leads from Insta/WhatsApp, no follow-up" | MIT Laravel CRM; WhatsApp lead extension — [repo](https://github.com/krayin/laravel-crm) |
| Listmonk | Mailchimp, Zoho Campaigns | "Send offers to 5,000 customers without paying per contact" | AGPL newsletter manager, Malayalam UI — [repo](https://github.com/knadh/listmonk) |
| Postiz | Buffer, Hootsuite, Later | "Post Onam offer on Insta, FB, YouTube at once, scheduled" | All channels free self-host, MCP — [README](https://github.com/gitroomhq/postiz-app) |
| Formbricks / HeyForm / OpnForm | Typeform, Google Forms (paid add-ons), SurveyMonkey | "How was your visit? feedback after billing" | AGPL forms/surveys, API+webhooks — [Formbricks pricing](https://formbricks.com/pricing) |
| Easy!Appointments | Calendly, Practo-style booking, Setmore | "Patients call 20 times a day for appointments" | GPL-3.0, Hindi/Marathi UI — [repo](https://github.com/alextselegidis/easyappointments) |
| Cal.diy | Calendly, Cal.com | "Share one link; customer picks a slot" | MIT, no Workflows/Teams — [README](https://github.com/calcom/cal.diy) |
| RefRef / Stampee | Referral/loyalty SaaS | "Reward customers who bring friends / 10th visit free" | Early-stage — [RefRef](https://github.com/amicalhq/refref), [Stampee](https://github.com/danlim26/stampee) |

### Inferences
- Indian paid tools named in "Replaces" (WATI, Interakt, AiSensy, Zoho) are from general market knowledge, not sourced this session.

### Gaps
- No Kerala/India-specific case studies of SMBs using these tools were found/searched.
- Website/live-chat widgets beyond Chatwoot and reviews-collection tools (e.g., open-source Google review requesters) were not researched.
