# Back-office and team software (free / self-hostable) for Kerala small businesses — state as of 9 December 2026

Method note: GitHub stars, SPDX licence, last push and latest release were pulled live from the GitHub REST API on 2026-12-09 (authenticated `gh api repos/<owner>/<repo>` and `/releases/latest`); LICENSE files were read directly from each repo. Where GitHub reports "NOASSERTION" the repo has a mixed/custom licence, and the actual text is summarised below. Pricing/paywall facts come from vendor pricing pages and docs fetched the same day. Star counts are rounded to the nearest hundred.

## Q0. Cross-cutting snapshot: licence class and maturity (all categories)

### Takeaway
Most of the well-known "open source alternatives" are actually open core (OSI licence for the core + a proprietary `ee/` folder), and a growing group are not open source at all (n8n, NocoDB, Planka = "fair-code"/Sustainable Use; Outline = BSL 1.1). Nearly every candidate is actively released in Nov–Dec 2026; the clear exceptions are Focalboard (unmaintained), Evidence (last release Feb 2026) and Superset (last release May 2026 but still committing).

### Cited Findings
Licence class key: OSI = pure OSI licence; OPEN CORE = OSI core + proprietary enterprise code in the repo/binary; SOURCE-AVAILABLE = not OSI.

| Tool | Stars (9 Dec 2026) | Latest release | Licence (exact) | Class |
|---|---|---|---|---|
| n8n | 213.6k | n8n@3.5.4, 2026-12-07 | Sustainable Use License 1.0 + n8n Enterprise License for `.ee.` files | SOURCE-AVAILABLE (fair-code) — [GitHub](https://github.com/n8n-io/n8n) |
| Activepieces | 26.0k | 0.94.0-hotfix.1, 2026-12-01 | MIT except `packages/ee/` and `packages/server/api/src/app/ee` (Activepieces Enterprise licence) | OPEN CORE — [GitHub](https://github.com/activepieces/activepieces) |
| Node-RED | 24.0k | 5.0.10, 2026-11-17 | Apache-2.0 | OSI — [GitHub](https://github.com/node-red/node-red) |
| Windmill | 19.0k | v1.904.1, 2026-12-08 | AGPLv3 source + proprietary "enterprise" code; Apache-2.0 clients | OPEN CORE — [GitHub](https://github.com/windmill-labs/windmill) |
| Huginn | 50.7k | v2026.11.30, 2026-11-29 | MIT | OSI — [GitHub](https://github.com/huginn/huginn) |
| Kestra | 30.5k | v2.1.0, 2026-12-01 | Apache-2.0 (repo) | OSI repo (separate paid EE) — [GitHub](https://github.com/kestra-io/kestra) |
| Metabase | 50.9k | v0.65.9, 2026-12-08 | AGPL outside `enterprise/`; Metabase Commercial License inside | OPEN CORE — [GitHub](https://github.com/metabase/metabase) |
| Apache Superset | 75.8k | 6.1.0, 2026-05-13 | Apache-2.0 | OSI — [GitHub](https://github.com/apache/superset) |
| Grafana | 78.6k | v13.4.0, 2026-12-08 | AGPL-3.0 | OSI — [GitHub](https://github.com/grafana/grafana) |
| Lightdash | 6.3k | 3.552.3, 2026-12-09 | MIT except `packages/backend/src/ee` | OPEN CORE — [GitHub](https://github.com/lightdash/lightdash) |
| Evidence | 7.2k | 40.1.8, 2026-02-06 | MIT | OSI (release cadence slowed) — [GitHub](https://github.com/evidence-dev/evidence) |
| Umami | 40.7k | v3.5.1, 2026-12-02 | MIT | OSI — [GitHub](https://github.com/umami-software/umami) |
| Plausible CE | 30.1k | v3.2.2, 2026-11-23 | AGPL-3.0 (premium features withheld from CE) | OSI core — [GitHub](https://github.com/plausible/analytics) |
| Matomo | 22.1k | 6.0.0, 2026-11-23 | GPL-3.0 (paid plugins sold separately) | OSI core — [GitHub](https://github.com/matomo-org/matomo) |
| PostHog | 41.5k | (monorepo; desktop-v0.61.x 2026-12-03) | MIT except `ee/` | OPEN CORE — [GitHub](https://github.com/PostHog/posthog) |
| Plane | 64.0k | v1.5.1, 2026-11-25 | AGPL-3.0 (Community Edition); Commercial Edition closed | OPEN CORE — [GitHub](https://github.com/makeplane/plane) |
| Vikunja | 6.3k | v2.8.0, 2026-11-05 | AGPL-3.0 | OSI — [GitHub](https://github.com/go-vikunja/vikunja) |
| Planka | 12.7k | v2.3.1, 2026-11-05 | PLANKA Community ("Fair Use") License v1.1 + PLANKA Pro/Enterprise License | SOURCE-AVAILABLE (fair-code) — [GitHub](https://github.com/plankanban/planka) |
| OpenProject | 18.1k | v18.0.1, 2026-12-03 | GPL-3.0 | OSI core (Enterprise add-ons paid) — [GitHub](https://github.com/opf/openproject) |
| Kanboard | 10.0k | v1.2.58, 2026-11-21 | MIT | OSI — [GitHub](https://github.com/kanboard/kanboard) |
| Leantime | 12.2k | v3.17.0, 2026-11-23 | AGPL-3.0 | OSI — [GitHub](https://github.com/Leantime/leantime) |
| Focalboard | 26.6k | v8.0.0, 2024-06-13 | Mattermost dual (AGPL source/MIT compiled) | UNMAINTAINED — [GitHub](https://github.com/mattermost-community/focalboard) |
| Outline | 41.5k | v1.13.0, 2026-11-15 | Business Source License 1.1, Change Date 2030-11-15 → Apache-2.0 | SOURCE-AVAILABLE — [GitHub](https://github.com/outline/outline) |
| BookStack | 19.2k | v26.12, 2026-12-08 | MIT | OSI — [GitHub](https://github.com/BookStackApp/BookStack) |
| Docmost | 22.6k | v0.98.1, 2026-12-02 | AGPL-3.0 core + Docmost Enterprise licence for `ee` dirs | OPEN CORE — [GitHub](https://github.com/docmost/docmost) |
| Wiki.js | 29.5k | 3.9.0, 2026-12-08 | AGPL-3.0 | OSI — [GitHub](https://github.com/requarks/wiki) |
| AFFiNE | 82.6k | v0.27.4, 2026-08-18 | MIT (most) + AFFiNE EE licence for backend parts not in CE (CE parts MPL-2.0) | OPEN CORE — [GitHub](https://github.com/toeverything/AFFiNE) |
| Nextcloud Server | 37.8k | v35.0.3, 2026-11-12 | AGPL-3.0 | OSI — [GitHub](https://github.com/nextcloud/server) |
| ONLYOFFICE Docs | 7.2k | v10.0.0, 2026-10-12 | AGPL-3.0 (Community) | OSI core, features withheld — [GitHub](https://github.com/ONLYOFFICE/DocumentServer) |
| Collabora Online | 3.4k (dev on Gerrit) | mirror | MPL-2.0 | OSI — [GitHub](https://github.com/CollaboraOnline/online) |
| Seafile server | 0.55k (core) | — | AGPLv3 (+OpenSSL exception); Python parts Apache-2.0 | OSI core (Pro edition paid) — [GitHub](https://github.com/haiwen/seafile-server) |
| ownCloud Infinite Scale | 2.2k | v8.2.4, 2026-11-26 | Apache-2.0 | OSI — [GitHub](https://github.com/owncloud/ocis) |
| Immich | 121.1k | v3.4.2, 2026-11-18 | AGPL-3.0 | OSI — [GitHub](https://github.com/immich-app/immich) |
| Jitsi Meet | 30.4k | stable_11509, 2026-11-16 | Apache-2.0 | OSI — [GitHub](https://github.com/jitsi/jitsi-meet) |
| BigBlueButton | 9.3k | v4.0.6, 2026-12-07 | LGPL-3.0 | OSI — [GitHub](https://github.com/bigbluebutton/bigbluebutton) |
| LiveKit Meet | 1.0k | no releases (example app) | Apache-2.0 | OSI — [GitHub](https://github.com/livekit-examples/meet) |
| Bitwarden server | 20.8k | v2026.11.3, 2026-12-09 | AGPL-3.0 + Bitwarden License v1.0 (`/bitwarden_license`) | OPEN CORE — [GitHub](https://github.com/bitwarden/server) |
| Vaultwarden | 72.3k | 1.37.5, 2026-11-01 | AGPL-3.0 | OSI — [GitHub](https://github.com/dani-garcia/vaultwarden) |
| Passbolt CE | 6.3k | v5.18.0, 2026-11-12 | AGPL-3.0 | OSI core (Pro paid) — [GitHub](https://github.com/passbolt/passbolt_api) |
| Psono | 0.1k (GitHub mirror) | — | not determined | — [GitHub](https://github.com/psono/psono-server) |
| Documenso | 16.0k | v2.22.0, 2026-11-13 | AGPL-3.0 (+ licence-key-gated enterprise features) | OPEN CORE — [GitHub](https://github.com/documenso/documenso) |
| DocuSeal | 19.3k | 3.4.2, 2026-12-07 | AGPL-3.0 (Pro is separate paid build) | OPEN CORE — [GitHub](https://github.com/docusealco/docuseal) |
| OpenSign | 7.4k | v3.3.1, 2026-12-07 | AGPL-3.0 except `apps/OpenSignServer/cloud/customRoute` | OPEN CORE — [GitHub](https://github.com/OpenSignLabs/OpenSign) |
| LibreSign (Nextcloud app) | 0.8k | v15.0.12, 2026-11-04 | AGPL-3.0 | OSI — [GitHub](https://github.com/LibreSign/libresign) |
| WooCommerce | 10.6k | 11.3.1, 2026-11-19 | GPL-2.0 | OSI — [GitHub](https://github.com/woocommerce/woocommerce) |
| Medusa | 37.7k | v2.23.2, 2026-12-03 | MIT except "Enterprise Edition materials" (proprietary, ENTERPRISE-LICENSE.md) | OPEN CORE — [GitHub](https://github.com/medusajs/medusa) |
| Saleor | 23.6k | 3.23.53, 2026-12-07 | BSD-3-Clause | OSI — [GitHub](https://github.com/saleor/saleor) |
| Bagisto | 28.5k | v2.5.2, 2026-11-18 | MIT | OSI — [GitHub](https://github.com/bagisto/bagisto) |
| PrestaShop | 9.3k | 9.2.1, 2026-11-09 | OSL-3.0 core, AFL-3.0 modules | OSI — [GitHub](https://github.com/PrestaShop/PrestaShop) |
| Ghost | 56.0k | v6.82.0, 2026-12-08 | MIT | OSI — [GitHub](https://github.com/TryGhost/Ghost) |
| EverShop | 10.6k | v2.4.0, 2026-11-09 | GPL-3.0 | OSI — [GitHub](https://github.com/evershopcommerce/evershop) |
| Mattermost | 39.8k | v12.1.1, 2026-12-01 | AGPL-3.0 source / MIT for Mattermost-compiled Team Edition; Entry & paid = commercial | OPEN CORE — [GitHub](https://github.com/mattermost/mattermost) |
| Rocket.Chat | 46.6k | 9.1.0, 2026-12-03 | MIT except `apps/meteor/ee/` and `ee/` | OPEN CORE — [GitHub](https://github.com/RocketChat/Rocket.Chat) |
| Zulip | 26.4k | 13.4, 2026-12-08 | Apache-2.0 | OSI — [GitHub](https://github.com/zulip/zulip) |

Extra candidates worth knowing (not in original list):
- NocoDB (Airtable alternative, 65.7k stars, 2026.11.0 released 2026-11-26) — LICENSE "Updated on: January 29, 2026" puts master and develop branches under the **Sustainable Use License** (same fair-code family as n8n), so it is no longer OSI open source — [GitHub](https://github.com/nocodb/nocodb)
- Baserow (Airtable alternative, 6.5k stars, 3.0.0 on 2026-12-02) — core plus `premium/` and `enterprise/` directories under separate licences (open core) — [GitHub](https://github.com/baserow/baserow)
- Twenty CRM (62.0k stars, v2.70.0 2026-12-07) — AGPLv3 with files marked `@license Enterprise` under commercial licence — [GitHub](https://github.com/twentyhq/twenty)
- Budibase (internal apps/forms, 28.5k stars, v4.4.0 2026-12-07) — "You can consider Budibase to be GPLv3 licensed overall", with paid-feature packages licensed separately — [GitHub](https://github.com/Budibase/budibase)
- FreeScout (shared inbox/helpdesk, Help Scout/Freshdesk alternative, 4.7k stars, 1.8.254 on 2026-12-05) — AGPL-3.0 — [GitHub](https://github.com/freescout-help-desk/freescout)
- ERPNext (41.9k stars, GPL-3.0) — [GitHub](https://github.com/frappe/erpnext) (likely covered by the accounting/ERP researcher)

### Inferences
- For reels, a simple, honest labelling scheme: "100% open source" (Node-RED, Huginn, Kestra, Superset, Grafana, Umami, Vikunja, Kanboard, Leantime, BookStack, Wiki.js, Nextcloud, Immich, Jitsi, Vaultwarden, Zulip, Saleor, Bagisto, WooCommerce, PrestaShop, Ghost); "open source with paid extras" (Activepieces, Metabase, Plane, Docmost, Documenso, DocuSeal, Mattermost, Rocket.Chat, Medusa, Bitwarden, Passbolt, Plausible, PostHog); "free to self-host but NOT open source" (n8n, NocoDB, Planka, Outline).
- Medusa adding proprietary "Enterprise Edition materials" to an MIT repo (the notice says it "applies prospectively") is a 2026 drift toward open core worth flagging; earlier MIT versions remain MIT.

### Gaps
- Psono licence/release could not be confirmed from the GitHub mirror (main development is on GitLab).
- Kestra's Enterprise Edition feature list was not fetched.
- Collabora and Seafile release tags on GitHub are not representative (development elsewhere / Pro tags), so "latest release" for those is unreliable.

## Q1. Automation (Zapier/Make alternatives): Activepieces, n8n, Node-RED, Windmill, Huginn, Kestra

### Takeaway
Activepieces is the cleanest pick for a consultant: the Community Edition is MIT, and its MCP server code sits outside the `ee` folder. n8n is the most popular and powerful, but its Sustainable Use License is fair-code, not OSI. It allows paid consulting and client setups, but forbids letting clients build their own workflows in an n8n you host for them, and forbids white-labelling.

### Cited Findings
**Activepieces** (replaces Zapier, Make, Power Automate)
- LICENSE: everything outside `packages/ee/` and `packages/server/api/src/app/ee` is MIT. The EE licence allows production use only with a valid Activepieces subscription — [LICENSE](https://github.com/activepieces/activepieces/blob/main/LICENSE)
- Docs say the Community edition "is free and open source. It has all the pieces and features to build and run flows without any limitations". Enterprise features are under a commercial licence, and vendor material lists them as SSO, SCIM, custom roles, audit logs, release management and secret manager — [Activepieces docs/blog via search](https://www.activepieces.com/blog/activepieces-community-edition-vs-enterprise-2026-pricing); self-hosted enterprise is sales-quoted
- A forum post (user-reported) says collaboration features need a licence key on self-host — [community forum](https://community.activepieces.com/t/differences-between-cloud-and-self-hosted-features/2623)
- MCP: the repo has a full MCP module at `packages/server/api/src/app/mcp/` (mcp-server-builder.ts, mcp-server-controller.ts, etc.), which is outside the `ee` paths and therefore MIT — [GitHub path](https://github.com/activepieces/activepieces/tree/main/packages/server/api/src/app/mcp). Third-party sources say every integration "piece" ships as an MCP server — [search summary](https://www.activepieces.com/blog/activepieces-limitations-in-2026-what-to-know)
- Install: `curl -fsSL https://get.activepieces.com | sh` (Docker Compose v2), health check at `/api/v1/health` — [Activepieces install docs](https://www.activepieces.com/docs/install/overview)

**n8n** (replaces Zapier, Make; strongest AI-agent builder)
- LICENSE: Sustainable Use License 1.0. "You may use or modify the software only for your own internal business purposes or for non-commercial or personal use. You may distribute the software or provide it to others only if you do so free of charge for non-commercial purposes." `.ee.` files need an n8n Enterprise License — [LICENSE.md](https://github.com/n8n-io/n8n/blob/master/LICENSE.md)
- Official licence FAQ, consultant view:
  - Allowed: "Consulting and automation services are explicitly permitted"
  - Allowed: "Building, running, and maintaining workflows on your own n8n instance on behalf of clients is permitted", with no limit on the number of clients
  - Allowed: charging clients to install, configure and maintain n8n on their own infrastructure
  - Allowed: "Charge your customers for workflow creation, setup, and maintenance services"
  - Allowed: using n8n behind the scenes in your own product, as long as end users only trigger automations you built
  - Not allowed: "Host n8n as a service and allow your clients to build workflows"; letting external end users build or configure workflows "whether via a custom UI"; "White-label n8n by removing our branding"
  - Source: [n8n licence FAQ](https://docs.n8n.io/n8n-community-license/community-license/license-faq.md)
- n8n docs describe Community edition as "Self-hosting with almost the complete feature set". "Registered Community" (free licence key) adds folders, debug in editor and custom execution data. Paid plans gate features such as environments, SSO and projects — [n8n docs](https://docs.n8n.io/llms-full.txt)
- MCP: n8n ships McpClient, McpClientTool, McpRegistryClientTool and McpTrigger (MCP Server Trigger) nodes in `packages/@n8n/nodes-langchain/nodes/mcp` — [GitHub path](https://github.com/n8n-io/n8n/tree/master/packages/%40n8n/nodes-langchain/nodes/mcp)
- Maturity: 213.6k stars; the release line is now 3.x (n8n@3.5.4 on 2026-12-07, 3.6.0 pre-release) — [GitHub](https://github.com/n8n-io/n8n)

**Windmill** (developer-oriented scripts, flows and internal apps; replaces Retool/Zapier for coders)
- README: "Using the Community Edition as is, internally or through its APIs, is free and needs no commercial license, within the limits and quotas set in the software. Selling, reselling or serving the Community Edition as a managed service, modifying or wrapping it, or re-exposing it to your users … requires a commercial license" — [README](https://github.com/windmill-labs/windmill)
- LICENSE: the official CE Docker images "contain … proprietary and non-public code". Only a binary built without the `enterprise` flag is pure AGPLv3 — [LICENSE](https://github.com/windmill-labs/windmill/blob/main/LICENSE)

**Node-RED** — Apache-2.0, 5.0.10 released 2026-11-17, 24.0k stars; fully OSI with no paid tier in the repo — [GitHub](https://github.com/node-red/node-red)

**Huginn** — MIT, 50.7k stars, release v2026.11.30, so still alive in 2026 — [GitHub](https://github.com/huginn/huginn)

**Kestra** — Apache-2.0 repo, v2.1.0 on 2026-12-01; a data and orchestration engine more than an SMB Zapier replacement — [GitHub](https://github.com/kestra-io/kestra)

### Inferences
- What n8n's licence means for a consultant like the creator: they can legally set up n8n on a client's VPS and bill for the setup, workflows and maintenance. They can also run workflows for many clients on their own server. They cannot sell "your own n8n login where you build automations" as a hosted product, and cannot rebrand it. Activepieces (MIT) has no such limits on the community core.
- Owner-language pain: "Every enquiry from Instagram/WhatsApp/website form has to be copied into Excel and someone has to call back — I want it to happen automatically."
- For Kerala SMBs, Node-RED and Huginn are too technical. Windmill and Kestra are developer tools. Reels should lead with Activepieces, with n8n as the "power user" option.

### Gaps
- RAM figures for Activepieces and n8n self-hosting were not retrieved from official docs. Prior knowledge, unverified: about 2 GB minimum for n8n and about 4 GB recommended for Activepieces.
- Not verified: whether Activepieces' MCP server UI is fully usable on self-hosted CE without a licence key.
- Malayalam UI: none of these tools were confirmed to ship a Malayalam interface.
- One-click Coolify/CapRover templates exist for n8n and Activepieces (prior knowledge), but no source was fetched to confirm this.

## Q2. Dashboards/BI (Power BI, Tableau, Zoho Analytics alternatives): Metabase, Superset, Grafana, Lightdash, Evidence

### Takeaway
Metabase is the best SMB pick. The free AGPL edition includes email and Slack dashboard subscriptions and alerts (Metabase-branded, needs your own SMTP), unlimited users, BYOK AI (Metabot) and a built-in MCP endpoint. Row-level permissions, SAML SSO, full-app embedding and white-labelling are paid.

### Cited Findings
- Metabase Open Source is free, AGPL, unlimited users. It includes email and Slack dashboard subscriptions and alerts ("needs your own SMTP server; Metabase-branded"), guest embeds with a "Powered by Metabase" badge, Google Auth and basic LDAP. Metabot AI is "Bring your own key (free)" — [Metabase pricing](https://www.metabase.com/pricing/)
- Metabase paid-only features: scheduled delivery with custom filters; modular/full-app embedding and the React SDK; row- and column-level permissions (sandboxing); SAML/JWT/OIDC/SCIM SSO; white-labelling — [Metabase pricing](https://www.metabase.com/pricing/)
- Metabase prices: Starter $100/mo with 5 users included, +$6/user/mo, cloud only. Pro $575/mo with 10 users included, +$12/user/mo, cloud or self-hosted. Enterprise minimum $20,000/yr — [Metabase pricing](https://www.metabase.com/pricing/)
- Licence split: AGPL outside top-level `enterprise/`. The Docker image `metabase/metabase` is AGPL; `metabase/metabase-enterprise` is commercial — [LICENSE](https://github.com/metabase/metabase/blob/master/LICENSE.txt)
- MCP: the Metabase source contains `src/metabase/mcp/` (transport, permissions, session, etc.) — [GitHub path](https://github.com/metabase/metabase/tree/master/src/metabase/mcp). Directory listings describe it as the official MCP endpoint at `https://{your-metabase}/api/metabase-mcp` (Streamable HTTP) that respects the connecting user's permissions — [mcpservers.org](https://mcpservers.org/servers/github-com-metabase-metabase-blob-master-src-metabase-mcp-readme-md). A third-party review calls the Metabase MCP "Community", which conflicts with the vendor listing; the in-repo code supports "official" — [dev.to](https://dev.to/grove_chatforest/bi-reporting-mcp-servers-grafana-power-bi-tableau-metabase-looker-and-superset-1064)
- Grafana: AGPL-3.0, v13.4.0 on 2026-12-08. Official MCP server `grafana/mcp-grafana` has 3.7k stars and is active — [Grafana](https://github.com/grafana/grafana), [mcp-grafana](https://github.com/grafana/mcp-grafana)
- Apache Superset: Apache-2.0, 75.8k stars. Last tagged release was 6.1.0 on 2026-05-13, but commits continue — [GitHub](https://github.com/apache/superset)
- Lightdash: MIT except `packages/backend/src/ee`. It is built around dbt projects — [GitHub](https://github.com/lightdash/lightdash)
- Evidence: MIT, but the last release was 40.1.8 on 2026-02-06 (about 10 months before this note), so releases have slowed — [GitHub](https://github.com/evidence-dev/evidence)

### Inferences
- Owner pain line: "I only know today's sales when the accountant sends the Excel at month end — I want a phone dashboard of daily sales, top items and pending payments, emailed every morning." Metabase's free email subscription covers the morning email.
- Superset is strong but heavier and less SMB-friendly. Grafana suits ops and IoT metrics, not sales reporting. Lightdash and Evidence need dbt or SQL-as-code skills, so they don't fit Kerala SMB owners.

### Gaps
- Metabase RAM needs and Malayalam UI translation status were not verified. Metabase's UI is translated via Crowdin, but Malayalam coverage is unknown.
- None of these have dedicated mobile apps confirmed in this research. They are used via mobile browser.

## Q3. Website analytics (Google Analytics alternatives): Umami, Plausible CE, Matomo, PostHog

### Takeaway
Umami (MIT, v3.5.1) is the simplest and fully open source. Plausible CE is AGPL but deliberately withholds funnels, ecommerce revenue goals, SSO and the Sites API, and ships only twice a year. Matomo is the most GA-like (GPL-3.0, v6.0.0 Nov 2026). PostHog is MIT outside `ee/` but heavy for an SMB.

### Cited Findings
- Plausible CE vs Cloud: "Premium features (marketing funnels, ecommerce revenue goals, SSO and sites API) are not available" in CE. CE is "a long term release published twice per year". CE has only basic bot filtering and no Looker Studio connector. With CE you can query raw data in ClickHouse directly — [Plausible README](https://github.com/plausible/analytics)
- Umami: MIT, 40.7k stars, v3.5.1 on 2026-12-02 — [GitHub](https://github.com/umami-software/umami)
- Matomo: GPL-3.0, 6.0.0 on 2026-11-23 — [GitHub](https://github.com/matomo-org/matomo)
- PostHog: "All content that resides under the 'ee/' directory … is licensed under the license defined in 'ee/LICENSE'"; the rest is MIT Expat — [LICENSE](https://github.com/PostHog/posthog/blob/master/LICENSE)

### Inferences
- Owner pain: "I paid someone to make a website but I don't know if anyone visits it or which Instagram post brought them." Umami answers this on one small VPS.
- Matomo is the only one of the four with a long-standing paid plugin marketplace. Heatmaps and funnels in Matomo are, from prior knowledge, paid premium plugins; this is unverified in this session.

### Gaps
- Matomo's exact paid-plugin list, PostHog self-host hardware minimums and its "hobby deploy" support status were not fetched.
- Malayalam UI availability is not confirmed for any of the four.

## Q4. Project/task management (Trello/Asana/Monday/ClickUp alternatives): Plane, Vikunja, Planka, OpenProject, Kanboard, Leantime, Focalboard

### Takeaway
Plane Community Edition (AGPL) is the most polished Jira/ClickUp-style option, with no user limits and an official MCP server. Its wiki, time tracking and SSO are in the closed Commercial Edition, and its old mobile app repo is archived. Planka switched to a fair-code licence in 2025 and is no longer OSI open source. Focalboard is officially unmaintained and should be dropped. Vikunja (AGPL) is the best simple to-do and Kanban option.

### Cited Findings
- Plane Community Edition "is published under AGPL-3.0 … with no user, project, or work-item limits". Its feature set matches the Free cloud tier. The closed-source Commercial Edition adds wiki, time tracking, SSO and an air-gapped edition — [Plane open-source page](https://plane.so/open-source), [Plane editions blog](https://plane.so/blog/plane-and-its-editions)
- Plane cloud pricing: Free $0 (12 users); Pro $6/user/mo annual ($8 monthly); Business $13/user/mo annual ($15 monthly). The wiki starts at Pro. AI is "Cloud only". SAML/OIDC starts at Pro — [Plane pricing](https://plane.so/pricing)
- A Plane forum post says orgs under 12 users can run the free Commercial Edition. A later forum announcement sets a 10-seat minimum for new self-hosted Commercial purchases, so the 12-user claim may be outdated — [forum](https://forum.plane.so/t/new-seat-minimums-on-self-hosted-commercial-and-air-gapped-starting-april-24/96)
- Plane's official MCP server `makeplane/plane-mcp-server` (380 stars) is active (pushed 2026-12-08). The `makeplane/plane-mobile` repo has been archived since 2024-07 — [plane-mcp-server](https://github.com/makeplane/plane-mcp-server), [plane-mobile](https://github.com/makeplane/plane-mobile)
- Planka licence: "PLANKA Community License, Version 1.1 – Last updated: May 20, 2025". It is "based on and extends the 'Sustainable Use License' introduced by n8n", and files with `.pe.` are under the PLANKA Pro/Enterprise License — [Planka License Guide](https://github.com/plankanban/planka/blob/master/LICENSES/PLANKA%20License%20Guide%20EN.md)
- Planka allows internal business use and commercial consulting or setup, e.g. "Supporting PLANKA, for example, by setting it up or maintaining it on an internal company server". It prohibits "Hosting PLANKA and charging people money to access it" and "Use of PLANKA to connect your own legal entity with legal entities or persons outside your organization in the context of a commercial relationship" — [Planka License Guide](https://github.com/plankanban/planka/blob/master/LICENSES/PLANKA%20License%20Guide%20EN.md)
- Focalboard README: "This repository is currently not maintained". Its last release was v8.0.0 on 2024-06-13 — [GitHub](https://github.com/mattermost-community/focalboard)
- Vikunja: AGPL-3.0, v2.8.0 on 2026-11-05. A `go-vikunja/app` repo exists and is active (pushed 2026-12-08) but small (12 stars) — [vikunja](https://github.com/go-vikunja/vikunja), [app](https://github.com/go-vikunja/app)
- OpenProject GPL-3.0 v18.0.1 (2026-12-03); Kanboard MIT v1.2.58 (2026-11-21); Leantime AGPL-3.0 v3.17.0 (2026-11-23) — [OpenProject](https://github.com/opf/openproject), [Kanboard](https://github.com/kanboard/kanboard), [Leantime](https://github.com/Leantime/leantime)

### Inferences
- Owner pain: "Tasks are given on WhatsApp and get lost — I don't know who is doing what, and deadlines slip." For a clinic or tuition centre, Vikunja or Kanboard are enough. For a distributor or real-estate team, Plane.
- Under Planka's licence, using it to collaborate with a client company (e.g. a real-estate agent sharing a board with a builder) appears to need a paid licence. That makes it a weaker recommendation for reels.

### Gaps
- Not verified: whether Plane currently has an official mobile app (the old repo is archived; a newer closed app may exist).
- Leantime and OpenProject mobile apps and RAM requirements were not verified.
- Malayalam translations not verified for any tool.

## Q5. Knowledge base / wiki / SOPs (Notion/Confluence alternatives): Outline, BookStack, Docmost, Wiki.js, AFFiNE

### Takeaway
BookStack (MIT, monthly releases, v26.12 on 8 Dec 2026) is the safest fully open-source SOP manual. Docmost (AGPL core) is the most Notion/Confluence-like, but its MCP and AI settings sit in the enterprise folder. Outline is excellent and has a built-in MCP server, but it is source-available (BSL 1.1), not open source. AFFiNE is open core, with backend parts under an EE licence.

### Cited Findings
- Outline: Business Source License 1.1, Licensed Work Outline 1.13.0, Change Date 2030-11-15, Change License Apache-2.0. Additional Use Grant: you may use it, "provided that you may not use the Licensed Work for a Document Service", defined as a commercial offering letting third parties create their own teams and documents. The licence text itself says "The Business Source License … is not an Open Source license" — [LICENSE](https://github.com/outline/outline/blob/main/LICENSE)
- Outline has built-in MCP code (`server/mcp/README.md`, `server/routes/mcp/index.ts`, and a 2026-07-14 migration adding MCP as a search source) — [GitHub code search](https://github.com/outline/outline/tree/main/server/mcp)
- No evidence was found of a 2025 Outline licence change; it has been BSL for years. Third-party sources say the community edition "limits features … but doesn't limit users" — [search summary/ossalt](https://ossalt.com/guides/how-to-self-host-outline-notion-alternative-team-wiki-2026)
- Docmost: "Docmost core is licensed under the open-source AGPL 3.0 license. Enterprise features are available under an enterprise license", covering `apps/server/src/ee`, `apps/client/src/ee` and `packages/ee` — [README](https://github.com/docmost/docmost)
- Docmost's MCP settings UI lives at `apps/client/src/ee/ai/components/mcp-settings.tsx`, i.e. in the enterprise folder — [GitHub](https://github.com/docmost/docmost/tree/main/apps/client/src/ee)
- BookStack: MIT, v26.12 released 2026-12-08 — [GitHub](https://github.com/BookStackApp/BookStack)
- Wiki.js: AGPL-3.0, 3.9.0 released 2026-12-08 (repo `requarks/wiki`) — [GitHub](https://github.com/requarks/wiki)
- AFFiNE: MIT for most code. Code under `packages/backend` and `packages/common/native` is under the AFFiNE EE licence, which "applies only to the part … not distributed as part of AFFiNE Community Edition (CE)". CE parts are MPL-2.0. Last release was v0.27.4 on 2026-08-18 — [LICENSE](https://github.com/toeverything/AFFiNE/blob/canary/LICENSE), [backend LICENSE](https://github.com/toeverything/AFFiNE/blob/canary/packages/backend/server/LICENSE)
- AppFlowy (AGPL-3.0, 80.2k stars, 0.15.2 on 2026-12-07) and SiYuan (AGPL-3.0, 47.6k stars) are additional Notion-style options — [AppFlowy](https://github.com/AppFlowy-IO/AppFlowy), [SiYuan](https://github.com/siyuan-note/siyuan)

### Inferences
- Owner pain: "Every new staff member asks the same questions — how to bill, how to open the shop, how to sterilise instruments — and I repeat it every time." BookStack, structured as books, chapters and pages, maps naturally onto SOP manuals.
- Outline's MCP server makes it the most "AI-ready" wiki. For the creator's "open source" framing, it must be presented as "free to self-host, source-available".

### Gaps
- Not verified: whether Docmost MCP/AI is actually licence-gated at runtime (the folder location suggests yes).
- Mobile apps: none of these wikis were confirmed to have native mobile apps; mobile web is assumed.
- Malayalam UI not verified.

## Q6. File storage, office suite, photo backup (Google Workspace / Microsoft 365 / Dropbox / Google Photos alternatives): Nextcloud, ONLYOFFICE, Collabora, Seafile, oCIS, Immich

### Takeaway
Nextcloud (AGPL, v35) remains the all-in-one Google Drive/Workspace replacement with official Android/iOS apps. Its free push notifications stop at roughly 500 users, which won't matter for SMBs. ONLYOFFICE Docs Community is AGPL but recommended for up to 20 users, and from v10.0 lacks mobile web editors and AI tools. Collabora Online is MPL-2.0. Immich (AGPL, 121k stars) is the standout Google Photos replacement.

### Cited Findings
- Nextcloud Server: AGPL-3.0, v35.0.3 on 2026-11-12. Official Android (GPL-2.0, 35.1.0 on 2026-11-18) and iOS apps are active — [server](https://github.com/nextcloud/server), [android](https://github.com/nextcloud/android), [ios](https://github.com/nextcloud/ios)
- Nextcloud fair-use policy: free push components "are limited and will not work for more than 500 users". Nextcloud recommends Enterprise above 500 users. Forum reports conflict on 500 vs 1000 — [Nextcloud push page](https://nextcloud.com/de/pushnotifications/), [forum](https://help.nextcloud.com/t/this-is-the-unsupported-community-build-of-nextcloud-with-push-for-500-users/154477)
- ONLYOFFICE Docs editions table (v10.0): Community is GNU AGPL v3, "Recommended number of users: Up to 20". Community has none of these: mobile web editors, signing certificate for PDF forms, "AI tools in the editors", central AI settings, local/offline AI models, cluster. It uses a single-process architecture. The README calls Community "free and open source for non-critical use" — [ONLYOFFICE README](https://github.com/ONLYOFFICE/DocumentServer)
- Collabora Online: MPL-2.0; development happens on Gerrit, and GitHub is a mirror — [GitHub](https://github.com/CollaboraOnline/online)
- Seafile server core: AGPLv3 with an OpenSSL exception; Python parts Apache-2.0 — [LICENSE](https://github.com/haiwen/seafile-server)
- ownCloud Infinite Scale: Apache-2.0, v8.2.4 on 2026-11-26 — [GitHub](https://github.com/owncloud/ocis)
- Immich: AGPL-3.0, 121.1k stars (most-starred project in this list after n8n), v3.4.2 on 2026-11-18; mobile app in the monorepo — [GitHub](https://github.com/immich-app/immich)

### Inferences
- Owner pain (Nextcloud): "Bills, prescriptions, property documents are on 5 staff phones and WhatsApp — when someone leaves, the files leave too."
- Owner pain (Immich): "Our product/site photos fill every phone and Google is asking for ₹130/month per person for storage."
- ONLYOFFICE's 20-user recommendation and missing mobile editing in Community are real limits for field staff. For mobile editing, Collabora may be the better free pairing with Nextcloud. This was not verified in this session.

### Gaps
- Nextcloud AIO RAM minimum and Immich RAM (with machine learning) were not fetched. Prior knowledge, unverified: about 2 GB for Nextcloud and 4–6 GB for Immich with ML.
- Collabora CODE's connection/document limits and its "unsupported" banner were not verified for 2026.
- Not verified: Nextcloud's Malayalam translation coverage (Nextcloud uses Transifex; ml likely partial).

## Q7. Video meetings (Zoom/Google Meet alternatives): Jitsi Meet, BigBlueButton, LiveKit Meet

### Takeaway
Jitsi Meet (Apache-2.0, actively released) is the practical self-hosted Zoom/Meet replacement for SMBs and needs about 8 GB RAM for a comfortable basic server. BigBlueButton (LGPL, v4.0.6) suits tuition centres for virtual classrooms but is heavier. LiveKit Meet is only an example app, with no releases.

### Cited Findings
- Jitsi Meet: Apache-2.0, 30.4k stars, release stable/jitsi-meet_11509 on 2026-11-16 — [GitHub](https://github.com/jitsi/jitsi-meet)
- BigBlueButton: LGPL-3.0, v4.0.6 on 2026-12-07 — [GitHub](https://github.com/bigbluebutton/bigbluebutton)
- LiveKit Meet: Apache-2.0, an "example" repo under `livekit-examples` with no releases — [GitHub](https://github.com/livekit-examples/meet)
- Jitsi hardware (third-party summary of Jitsi's guide): basic server 8 GB RAM, 4 cores, ~20 GB disk; small meetings can run on 4 GB; recording (Jibri) about 12 GB RAM per instance and should be on a separate server — [ZimaSpace guide](https://shop.zimaspace.com/pages/jitsi-meet-hardware-requirements)
- A hosting vendor estimate on 4 vCPU / 8 GB: Jitsi handles about 30–40 participants (10–15 cameras), BigBlueButton about 10–15 participants (3–5 cameras), because BBB mixes streams server-side — [Valebyte, Mar 2026](https://valebyte.com/en/blog/video-conferencing-server-jitsi-bigbluebutton)

### Inferences
- Owner pain (tuition centre): "Zoom free cuts my class at 40 minutes and Google Meet wants a paid Workspace for recording." BigBlueButton has whiteboard, polls and recording built in for classes. Jitsi works for staff meetings and doctor consults.
- For most Kerala SMBs, the free tiers of hosted Meet/Jitsi (meet.jit.si) may beat self-hosting on cost. Self-hosting video is the least "SMB-friendly" category in this list.

### Gaps
- Official BigBlueButton 4.0 minimum specs were not fetched (historically 16 GB RAM / 8 cores per BBB docs, unverified for v4).
- Jitsi mobile apps exist (prior knowledge; not verified in this session).

## Q8. Password management (1Password/LastPass alternatives): Bitwarden, Vaultwarden, Passbolt, Psono

### Takeaway
For SMBs, Vaultwarden (AGPL, 72k stars, unofficial Bitwarden-compatible server, works with the official Bitwarden apps) is the go-to free self-hosted team vault. Official Bitwarden's free 2-person organisation is, per most sources, cloud-only, and self-hosting org features needs a paid plan. Passbolt CE is AGPL with unlimited users; SSO, LDAP sync and tags are Pro-only.

### Cited Findings
- Bitwarden server: AGPL-3.0 by default, with Bitwarden License v1.0 code in `/bitwarden_license` — [LICENSE](https://github.com/bitwarden/server/blob/main/LICENSE.txt)
- Bitwarden business pricing: Teams $4/user/mo, Enterprise $6/user/mo (annual). The self-host option is listed under Enterprise. The free plan is "basic password management… Always free" with sharing with one other user — [Bitwarden pricing](https://bitwarden.com/pricing/business/)
- Bitwarden community staff say the free 2-person org is only available on Bitwarden's cloud, not on self-hosted instances. One forum post claims otherwise, which is unverified — [Bitwarden community](https://community.bitwarden.com/t/self-hosting-free-organization/40365/4), [Password Manager Plans](https://bitwarden.com/help/password-manager-plans/)
- Bitwarden official mobile apps: `bitwarden/android` (9.8k stars) and `bitwarden/ios`, both active — [android](https://github.com/bitwarden/android), [ios](https://github.com/bitwarden/ios)
- Vaultwarden: AGPL-3.0, 72.3k stars, 1.37.5 on 2026-11-01 — [GitHub](https://github.com/dani-garcia/vaultwarden)
- Passbolt Community: free, unlimited users. It includes folders, TOTP, mobile apps and password expiry. SSO (Microsoft/Google/OpenID), LDAP sync, tags, account recovery, activity log, MFA policies and SCIM are Pro. Pro costs $4.9/user/mo (min 10 users) — [Passbolt pricing](https://www.passbolt.com/pricing)
- Passbolt API: AGPL-3.0, v5.18.0 on 2026-11-12 — [GitHub](https://github.com/passbolt/passbolt_api)

### Inferences
- Owner pain: "The GST portal, bank, Swiggy/Zomato partner, Instagram and supplier logins are in one notebook and on the cashier's WhatsApp — when staff leave I have to change everything."
- Vaultwarden is a community reimplementation, not affiliated with Bitwarden Inc. Using the official Bitwarden apps against it is common practice, but there is no vendor support. Note this in reels.
- Psono is a weak candidate: its GitHub mirror has about 115 stars, and its licence could not be verified. Drop it.

### Gaps
- Vaultwarden RAM is not sourced (prior knowledge: runs in under 100 MB, unverified).
- Psono licence and activity not determined.

## Q9. E-sign / documents (DocuSign/Zoho Sign/Adobe Sign alternatives) and Indian legal validity

### Takeaway
DocuSeal (AGPL) is the best free self-hosted e-sign: the free edition includes API, webhooks and automated emails, while reminders, SMS/ID verification, bulk send, SSO and embedding are Pro at $240/user/yr. Documenso (AGPL) is a close second. Legally in India, none of these open-source tools provides Aadhaar eSign or DSC (the "reliable"/presumed-valid signatures of the IT Act Second Schedule). They produce simple electronic signatures with audit trails. These are fine evidence of consent for ordinary business agreements, but not for the First Schedule exclusions (property sale, POA, wills, trusts, promissory notes), and they carry a weaker evidentiary presumption.

### Cited Findings
**Tools**
- DocuSeal free self-hosted edition is "Free Forever without any limitations". It includes a PDF form builder (10 field types), API and webhooks, automated emails, mobile-optimised signing, user management, and storage on local disk/S3/GCS/Azure — [DocuSeal on-premises](https://www.docuseal.com/on-premises)
- DocuSeal Pro (self-hosted) costs $240/year per user, or $0.20 per document signed via API/embedding. It adds logo/white-label, user roles, SMS invitations and identity verification, automated reminders, conditional fields and formulas, bulk send via CSV/XLSX, SSO/SAML, HTML API, PDF/DOCX templates with field-tag API, and an embedded signing form and builder — [DocuSeal on-premises](https://www.docuseal.com/on-premises)
- Third-party sources disagree on whether DocuSeal's API is paywalled; the official page lists API/webhooks as core (free) — [dev.co](https://dev.co/devops/open-source/docuseal)
- Documenso Community Edition is AGPL-3.0 and includes core signing, templates and API access. Enterprise features "such as SSO, embed editor white label, or 21 CFR Part 11 compliance are activated with a license key". The docs say internal use with private modifications needs Enterprise — [Documenso CE docs](https://docs.documenso.com/users/licenses/community-edition), [Enterprise docs](https://docs.documenso.com/users/licenses/enterprise-edition)
- Documenso launched a self-hosted "Business Edition" in January 2026 with all enterprise features except CSC Signing. A 2025 post cited self-hosted Enterprise from $30,000/yr — [Documenso blog](https://documenso.com/blog/introducing-the-documenso-business-edition-self-hosted)
- OpenSign: AGPL-3.0 except `apps/OpenSignServer/cloud/customRoute` (separate licence), v3.3.1 on 2026-12-07 — [LICENSE](https://github.com/OpenSignLabs/OpenSign)
- LibreSign: AGPL-3.0 Nextcloud app, v15.0.12 on 2026-11-04 (fits shops already on Nextcloud) — [GitHub](https://github.com/LibreSign/libresign)
- No evidence found that OpenSign, Documenso or DocuSeal integrate Aadhaar eSign natively. Commercial vendors that do include Zoho Sign (via eMudhra, a licensed CA; paid plans, India DC) and Adobe Acrobat Sign — [Zoho Sign Aadhaar](https://help.zoho.com/portal/en/kb/zoho-sign/general/articles/aadhaar-esign), [search results](https://www.zoho.com/sign/sign-documents-with-aadhaar-esign.html)

**Indian law**
- Contracts cannot be denied enforceability merely for being electronic if Indian Contract Act s.10 essentials are met. Most commercial agreements can be e-signed — [DocuSign India legality](https://www.docusign.com/products/electronic-signature/legality/india)
- To be "reliable" under the IT Act, a signature must use a Second Schedule technique: Aadhaar e-KYC-based eSign, or a licensed-CA trusted-third-party service. It must be tied to the signatory and under their sole control, with tamper detection and an audit trail. Digital signatures need a licensed Certifying Authority certificate — [DocuSign India](https://www.docusign.com/products/electronic-signature/legality/india)
- ITA-compliant e-signatures are "deemed valid", so the challenger must prove otherwise. For non-ITA e-signatures (e.g. click/draw-to-sign), the party relying on them may need to prove all contract essentials — [DocuSign India](https://www.docusign.com/products/electronic-signature/legality/india)
- First Schedule exclusions (cannot be e-signed): negotiable instruments other than cheques; powers of attorney; trust deeds; wills; contracts for sale or conveyance of immovable property — [DocuSign India](https://www.docusign.com/products/electronic-signature/legality/india)
- Stamp duty: several states (Maharashtra, Gujarat, Karnataka, Delhi, UP, Rajasthan) treat electronic records as "instruments", which can trigger stamping — [DocuSign India](https://www.docusign.com/products/electronic-signature/legality/india)
- IT Act s.10A (electronic contract validity) is also cited, and a legal blog says basic click-to-accept "has weaker legal standing than a DSC or Aadhaar eSign" — [Legistify](https://legistify.com/blogs/e-signatures-legally-binding/), [eMudhra](https://emudhra.com/en/emsigner/esignature-legality-india)
- Caveat: these legal summaries come from vendors (DocuSign, Adobe, eMudhra, Legistify). The statute text and case law were not fetched.

### Inferences
- What's legally solid for a Kerala SMB with free open-source e-sign: quotations and acceptance, staff offer letters and NDAs, vendor/distributor agreements, patient consent forms, tuition enrolment forms, rental-agent service agreements. Keep the audit certificate (IP, timestamp, email) that DocuSeal/Documenso generate. Do not use it for property sale agreements, POAs or anything needing stamp duty without legal advice; use Aadhaar eSign (paid, via eMudhra/Zoho Sign etc.) or physical signing there.
- Real-estate businesses are the audience most likely to misuse e-sign for excluded documents (sale agreements), so a reel should warn them explicitly.
- Kerala's stamp-act position on electronic instruments was not found. Treat it as unknown.

### Gaps
- No primary statute text (IT Act s.3A, Second Schedule, First Schedule) or Bharatiya Sakshya Adhiniyam 2023 provisions were fetched; Indian evidence law details are a gap.
- Kerala Stamp Act treatment of e-documents is unknown.
- Malayalam signing UI for DocuSeal/Documenso is not verified.

## Q10. Website / ecommerce (Shopify/Wix/Dukaan alternatives): WooCommerce, Medusa, Saleor, Bagisto, PrestaShop, Ghost, EverShop

### Takeaway
WordPress + WooCommerce (GPL) remains the most India-ready option. It has Razorpay's own plugin and many GST-invoice plugins, and PhonePe/UPI is available via third-party plugins. Bagisto (MIT, Laravel) is the best "app-like" store with Razorpay built in. PrestaShop also has an official Razorpay plugin. Medusa and Saleor are developer frameworks with only community or no Razorpay plugins, and Medusa added proprietary Enterprise materials in 2026.

### Cited Findings
- Razorpay's official pre-built ecommerce plugins cover Shopify, Magento, WooCommerce, OpenCart and PrestaShop — [Razorpay blog](https://razorpay.com/blog/payment-gateway-plugins-india/), [Razorpay plugin docs](https://razorpay.com/docs/payments/payment-gateway/ecommerce-plugins.md)
- Bagisto: Razorpay "comes with Bagisto, so there is nothing extra to install"; enable it in admin. Caveat: refunds made from the Razorpay Dashboard don't update Bagisto orders — [Razorpay Bagisto docs](https://razorpay.com/docs/payments/payment-gateway/ecommerce-plugins/bagisto/integration-steps)
- Medusa v2: Razorpay is available only via community plugins (e.g. SGFGOV `medusa-payment-plugins`, @devx-commerce/razorpay); none are official — [SGFGOV](https://github.com/SGFGOV/medusa-payment-plugins), [Medusa plugin listing](https://medusajs.com/plugins/@sgftechpayment-razorpay/)
- Saleor: no Razorpay integration found in search — [search, no result]
- WooCommerce GST invoice plugins on wordpress.org include "WebPlanex: GST Invoice India" and "GST Invoice for WooCommerce" (CGST/SGST/IGST/UTGST slabs) — [WebPlanex](https://wordpress.org/plugins/webplanex-gst-invoice-india/), [woo-gst](https://wordpress.org/plugins/woo-gst/)
- PhonePe/UPI on WooCommerce: only third-party UPI plugins were found, e.g. "UPI Payments for WooCommerce – GPay, PhonePe, Paytm & QR Code"; no official PhonePe plugin in results — [wordpress.org search](https://wordpress.org/plugins/search/india+shipping/)
- wordpress.org serves a Malayalam locale site (ml.wordpress.org), showing WordPress has a Malayalam community/locale — [ml.wordpress.org plugin page](https://ml.wordpress.org/plugins/webplanex-gst-invoice-india/)
- Medusa: MIT except "Enterprise Edition materials identified in ENTERPRISE-LICENSE.md", which are proprietary and need a commercial agreement. The notice "applies prospectively" and earlier MIT versions stay MIT — [ENTERPRISE-LICENSE.md](https://github.com/medusajs/medusa/blob/develop/ENTERPRISE-LICENSE.md)
- Versions: WooCommerce 11.3.1 (2026-11-19), Bagisto v2.5.2 (2026-11-18), Saleor 3.23.53 (2026-12-07), PrestaShop 9.2.1 (2026-11-09), Ghost v6.82.0 (2026-12-08), EverShop v2.4.0 (2026-11-09) — GitHub repos listed in Q0

### Inferences
- Owner pain: "Dukaan/Shopify charges monthly in dollars plus commission. I want my own website where customers pay by UPI and get a GST bill automatically."
- Recommended reel order: WooCommerce (largest ecosystem, Razorpay official, GST plugins, Malayalam WordPress locale), then Bagisto (Razorpay built in, MIT). Medusa and Saleor only suit developers building custom headless stores.
- Ghost is a newsletter/blog/membership platform, not a product store. It fits a creator, tuition centre or doctor selling paid content, not a shop. Its paid-membership payments rely on Stripe (prior knowledge, unverified), which is a weak fit for Indian UPI.

### Gaps
- Official PhonePe PG plugin availability for WooCommerce was not confirmed (PhonePe developer docs not fetched).
- No official GST e-invoicing (IRN) plugin verified. Small shops under the e-invoicing turnover threshold may not need IRN; threshold not verified here.
- Bagisto/PrestaShop GST invoice support not verified.
- EverShop's Indian payment support not found.

## Q11. Team chat (Slack/Teams/WhatsApp-groups alternatives): Mattermost, Rocket.Chat, Zulip

### Takeaway
All three are now constrained for free use. Mattermost v11 split the free offering: MIT-compiled Team Edition targets under 250 users and lost SSO, while the free commercial "Entry" edition shows only the last 10,000 messages. Rocket.Chat's default free self-hosted "Starter" plan caps at 50 users. Zulip is fully Apache-2.0, but free mobile push notifications on self-hosted servers cover only up to 10 users. For a small Kerala team, Zulip under 10 users or Mattermost Team Edition are the cleanest free options.

### Cited Findings
- Mattermost licensing: source code is AGPL v3 (or commercial). Compiled versions produced by Mattermost Inc. are under MIT — [LICENSE](https://github.com/mattermost/mattermost/blob/master/LICENSE.txt)
- Mattermost editions:
  - Team Edition is "Open source, MIT", intended for "small teams, hobbyists, or personal use under 250 activated users"; SSO is being removed and it is "not recommended for government or sensitive commercial workloads"
  - Entry is a commercial-licence binary with "10,000 Channel messages history across all channels" (older messages hidden but retained), 1,000 board cards, 5 playbook runs/month, 250 agent queries/month, 40-minute calls and 10,000 push notifications/month (future release), with community support only
  - Professional targets up to 250 users
  - Source: [Mattermost editions docs](https://docs.mattermost.com/product-overview/editions-and-offerings.html)
- The 10k-message cap drew community backlash in late 2025 — [Gigazine](https://gigazine.net/gsc_news/en/20251226-mattermost-message-limit), [Mattermost forum](https://forum.mattermost.com/t/a-critical-response-to-mattermost-s-recent-changes/25407)
- Mattermost paid prices are not published (sales-quoted) — [Mattermost pricing](https://mattermost.com/pricing/)
- Rocket.Chat: MIT except `apps/meteor/ee/` and `ee/` — [LICENSE](https://github.com/RocketChat/Rocket.Chat/blob/develop/LICENSE)
- Rocket.Chat Starter is free self-managed and "limited to 50 users". Over the cap, the workspace can't add users. New self-managed workspaces are provisioned as Starter and registered to Rocket.Chat Cloud — [Rocket.Chat pricing](https://www.rocket.chat/pricing), [Rocket.Chat docs](https://docs.rocket.chat/docs/seats-faq)
- Rocket.Chat Community: official docs list a concurrent-user limit (one page says up to 100 concurrent users); older tables say unlimited. Rocket.Chat says Community is "not intended for production use" — [Rocket.Chat plans](https://docs.rocket.chat/our-plans), [pricing](https://www.rocket.chat/pricing)
- Zulip: Apache-2.0, 13.4 released 2026-12-08; Flutter mobile app active — [zulip](https://github.com/zulip/zulip), [zulip-flutter](https://github.com/zulip/zulip-flutter)
- Self-hosted Zulip's Free plan includes the Mobile Push Notification Service for up to 10 users. Larger organisations need a paid plan or the free Community plan if eligible (open-source, research and some non-commercial groups) — [Zulip self-hosted billing](https://zulip.aalto.fi/help/self-hosted-billing), [Zulip blog Dec 2023](https://blog.zulip.com/2023/12/15/new-plans-for-self-hosted-customers/)
- Zulip offers discounts for organisations in the developing world. The Cloud Standard price was reported inconsistently ($6.67 annual vs $8 monthly vs $3.50) — [Zulip plans](https://zulip.com/plans/)
- Official mobile apps: Mattermost (`mattermost-mobile`) and Rocket.Chat (`Rocket.Chat.ReactNative`), both active Dec 2026 — [Mattermost mobile](https://github.com/mattermost/mattermost-mobile), [Rocket.Chat RN](https://github.com/RocketChat/Rocket.Chat.ReactNative)

### Inferences
- Owner pain: "Business orders, staff leave requests and family forwards are all mixed in WhatsApp groups. When an employee leaves, the customer chats go with them."
- Realistically, Kerala SMB staff live on WhatsApp. Team chat is the hardest category to sell, and a reel should pitch it for teams of 10+ (distributors, multi-branch clinics) rather than tiny shops.
- Mattermost and Rocket.Chat both phone home or need registration for their free commercial tiers. Zulip is the only one with no seat cap in the software itself; the push-notification limit applies only to the hosted push relay.

### Gaps
- Not verified: whether Mattermost Team Edition push notifications (via Mattermost's hosted push proxy) are limited.
- Zulip's current Standard price and INR pricing not confirmed.
- Malayalam UI translation coverage not verified for any chat tool.
- RAM requirements not sourced.

## Q12. India fit, AI connectability, and ease of self-hosting — cross-category summary

### Takeaway
On AI connectability, MCP servers are now built in or official for n8n (MCP nodes), Activepieces (MCP module in the MIT core), Metabase (built in), Grafana (official repo), Plane (official repo) and Outline (built in). Docmost's MCP sits in its enterprise folder. Indian payment and GST readiness is concentrated in WooCommerce, Bagisto and PrestaShop. Malayalam UI support could not be verified for almost any tool, which is a key gap.

### Cited Findings
- MCP evidence:
  - n8n McpTrigger/McpClient nodes — [GitHub](https://github.com/n8n-io/n8n/tree/master/packages/%40n8n/nodes-langchain/nodes/mcp)
  - Activepieces `app/mcp` module — [GitHub](https://github.com/activepieces/activepieces/tree/main/packages/server/api/src/app/mcp)
  - Metabase `src/metabase/mcp` — [GitHub](https://github.com/metabase/metabase/tree/master/src/metabase/mcp)
  - grafana/mcp-grafana (3.7k stars) — [GitHub](https://github.com/grafana/mcp-grafana)
  - makeplane/plane-mcp-server — [GitHub](https://github.com/makeplane/plane-mcp-server)
  - Outline `server/mcp` — [GitHub](https://github.com/outline/outline/tree/main/server/mcp)
  - Docmost `apps/client/src/ee/ai/components/mcp-settings.tsx` — [GitHub](https://github.com/docmost/docmost)
- AI features gated in "free" editions:
  - Metabase Metabot is BYOK-only in OSS — [Metabase pricing](https://www.metabase.com/pricing/)
  - Plane AI is "Cloud only" — [Plane pricing](https://plane.so/pricing)
  - ONLYOFFICE AI tools and local AI models are Enterprise/Developer only — [ONLYOFFICE README](https://github.com/ONLYOFFICE/DocumentServer)
  - Mattermost Entry allows 250 agent queries/month — [Mattermost editions](https://docs.mattermost.com/product-overview/editions-and-offerings.html)
- Indian payments: Razorpay official plugins for WooCommerce/PrestaShop (and Shopify/Magento/OpenCart); Razorpay built into Bagisto — [Razorpay](https://razorpay.com/blog/payment-gateway-plugins-india/), [Razorpay Bagisto](https://razorpay.com/docs/payments/payment-gateway/ecommerce-plugins/bagisto/integration-steps)

### Inferences
- "One tool per reel series" shortlist (simplest wins, honest licence labels):
  1. Activepieces (automation)
  2. Metabase (dashboards)
  3. Umami (website visitors)
  4. Vikunja or Plane (tasks)
  5. BookStack (SOPs)
  6. Nextcloud (files/office)
  7. Immich (photos)
  8. Vaultwarden (passwords)
  9. DocuSeal (e-sign, with legal caveat)
  10. WooCommerce + Razorpay + GST plugin (store)
  11. Jitsi (meetings)
  12. Zulip or Mattermost Team Edition (team chat)
- A single 4–8 GB VPS can host most of the light tools (Umami, Vaultwarden, BookStack, Vikunja, Activepieces, DocuSeal) together. Jitsi, BigBlueButton, Immich with ML, and PostHog need their own server. This is an inference from the Jitsi/BBB sizing above plus general knowledge; per-tool RAM was largely not verified.

### Gaps
- Malayalam UI: verified only that WordPress has a Malayalam locale site (ml.wordpress.org). No other tool's Malayalam translation status was checked; this needs per-project Weblate/Crowdin/Transifex lookups.
- One-click availability on Coolify/CapRover/Cloudron was not verified per tool. Cloudron packages Outline per [Cloudron forum](https://forum.cloudron.io/topic/10356/outline-is-now-available).
- r/selfhosted and Hacker News sentiment for 2026 was not gathered within the tool-call budget.
- India-specific pricing (INR) of the paid tools being replaced is out of scope here (see `india_paid_software_prices.md`).
