# Industry-specific free / open-source software for Indian (Kerala) small businesses — Dec 2026

Scope note: researched 2026-12-09 with about 33 web searches and page fetches. Star counts come from GitHub pages fetched on that date unless stated otherwise. Where the research found no figure (stars, release date, MCP server), the Gaps sections say so. Nothing has been filled in from memory. "OSI" means an OSI-approved licence (GPL, AGPL, LGPL, Apache, MIT, MPL). Owner-pain lines are paraphrased (English) for reel scripting; they are framing, not quotes from sources.

A pattern that holds across every vertical: the Frappe/ERPNext stack, which is Indian-built and GPL, together with the **India Compliance** app for GST is the most India-fit open-source base. Most "vertical" options are Frappe apps (URY, Marley Health, Education, LMS, gym apps) or Odoo Community modules. Purpose-built, standalone Indian vertical OSS is rare.

## Clinics / dental / physiotherapy / small hospitals (incl. ABDM/ABHA)

### Takeaway
For a small Kerala clinic, the realistic open-source options are **Marley Health (Frappe Health, GPL-3)** for OP clinics, physio and dental-style practice plus billing and pharmacy, and **Bahmni** for hospital-grade setups. Bahmni is the only OSS here with documented NHA ABDM M1–M3 work, but that work dates from 2021–23. Marley has ABHA create/verify, with M2/M3 described on the forum as "under development". The government's own **eSushrut@Clinic** (launched 29 June 2026; free for 3 months, then ₹50/user/month beyond 5 users) is probably the easiest ABDM-ready route, though it is not open source. No official source found makes HMIS or ABDM mandatory for small private clinics in 2026.

### Cited Findings
**Marley Health (Frappe Health), the most India-fit OSS clinic system**
- Healthcare was split out of ERPNext into a dedicated open-source app, "Marley Health", owned and maintained by earthians Health Informatics Pvt Ltd (India). Licence GPL v3. Repos: earthians/marley (primary); frappe/health and frappe/healthcare show the same readme — [WebSearch summary of GitHub/Frappe pages](https://github.com/earthians/marley); [Frappe marketplace](https://cloud.frappe.io/marketplace/apps/marley_health)
- GitHub on 2026-12-09: **566 stars, 486 forks**, 2,089 commits on develop. The Releases section is empty. Features: patient management, OP/IP, clinical procedures, **rehabilitation & physiotherapy**, lab, multiple medical coding standards, service units/departments. Through ERPNext it also covers pharmacy, purchasing, HR, accounts and assets. It has a REST API, website, payment integration and a **patient portal** — [GitHub earthians/marley](https://github.com/earthians/marley)
- Marley **v16.0.0** announced on the Frappe forum. Highlights: healthcare insurance management, patient portal, patient referral management, practitioner availability — [discuss.frappe.io](https://discuss.frappe.io/t/marley-healthcare-version-16-release/159139)
- ABDM: Marley's docs (v14 manual) say it supports **discovery, creation and verification of ABHA numbers**. Setup needs an ABDM client ID/secret from a sandbox integration request, entered in ABDM Settings — [Marley Health ABDM docs](https://marley.frappe.cloud/docs/v14/user/manual/en/healthcare/abdm)
- Forum reply on "Is Frappe Healthcare v15 ABDM compliant?": "ABDM m2 and m3 are under development currently". It suggests building a separate Frappe app for the ABDM layer (HFR/HPR, consent-based sharing, v3 flows). This is a user opinion and may be dated — [discuss.frappe.io](https://discuss.frappe.io/t/is-frappe-healthcare-v15-abdm-compliant/163872)

**Bahmni (Indian-origin, OpenMRS + Odoo based)**
- Bahmni's ABDM project page lists status **COMPLETED**, with M1 (ABHA creation/capture/verification via OTP and demographic auth), M2 (HIP: prescriptions, diagnostic reports, OPD notes, discharge summaries, immunisation; SMS notification) and M3 (HIU: consent requests, receiving records, honouring revocation) all dated **Nov 9, 2021**. It cites NHA certification as HIP and HIU, Thoughtworks as collaborator, and says it passed sandbox and WASA assessment. The page was last updated 15 Sep 2023, and no Bahmni release version is tied to ABDM — [Bahmni Confluence](https://bahmni.atlassian.net/wiki/spaces/BAH/pages/2901114904)
- Bahmni Standard **1.0.0** (17 Sep 2024) was the first Standard release on Docker: upgraded OpenMRS, in-patient features, **Odoo 16 LTS**, SNOMED. Standard **1.0.1** (early 2025) is a security patch after the January 2025 OpenMRS pen-test. Bahmni Lite 1.0.1 is dated 10 Feb 2025. No 1.1 Standard release was found. Install: `docker compose --profile bahmni-standard up -d` — [Bahmni Standard 1.0.0 notes](https://bahmni.atlassian.net/wiki/x/DIAG4); [1.0.1 patch note](https://bahmni.atlassian.net/wiki/x/HQCs7w); [Bahmni Lite releases](https://bahmni.atlassian.net/wiki/spaces/BAH/pages/3110207489)

**OpenEMR (US-centric, very mature)**
- 7.0.4 released 2025-12-18. **8.0.0** stable 2026-02-13. **8.2.0** released 2026-07-08. 8.3.0 was targeted for 29 July 2026 as "a large security release with breaking changes", and meeting notes plan 8.4/8.5 for Sep–Oct 2026 (shipping not confirmed) — [OpenEMR releases](https://www.open-emr.org/releases/); [8.2.0 notes](https://www.open-emr.org/release-notes/8.2.0/); [Weekly meeting 2026-07-28](https://www.open-emr.org/wiki/images/0/06/OpenEMR_Weekly_Meeting_Summary_2026-07-28.pdf)
- A 2026 CVE exists (CVE-2026-25127), so patch discipline matters — [NVD](https://nvd.nist.gov/vuln/detail/CVE-2026-25127)

**ABDM/ABHA rules for small clinics in 2026**
- **eSushrut@Clinic**: a light, cloud, ABDM-enabled HMIS by C-DAC for small OP clinics, launched by Health Minister JP Nadda on **29 June 2026**. It is open to government PHCs/HWCs/sub-centres and **private clinics**. It is **free for the first 3 months**; users beyond a 5-user limit pay **₹50/user/month**. 800+ facilities were onboarded at launch. It embeds ABDM utilities, including the AIIMS CDSS for hypertension and diabetes, and Scan & Share. Providers not yet on HFR/HPR can register inside it — [PIB](https://pib.gov.in/PressReleasePage.aspx?PRID=2278996); [Daily Excelsior](https://www.dailyexcelsior.com/nadda-launches-esushrutclinic-hospital-management-information-system/); [Devdiscourse](https://www.devdiscourse.com/article/health/3942393-government-launches-e-sushrutclinic-for-small-healthcare-centres). One outlet quoted ₹299/month, which conflicts with the official per-user pricing.
- ABDM milestones: M1 = ABHA creation/verification; M2 = care-context linking (HIP); M3 = consent-based sharing (HIU). On the ABDM forum, M1+M2 are described as the mandate and M3 cannot be done alone — [ABDM devforum](https://devforum.abdm.gov.in/t/how-to-implement-m3/7537)
- The HMIS/LMIS MVP v2.0 document splits features into "mandatory", "to be mandated in future" and "suggested" by facility type — [ABDM MVP v2.0](https://abdm.gov.in:8081/uploads/Approved_MVP_Document_Version_2_0_4a85e329f9.pdf)
- The NMC ordered medical colleges to integrate the HMIS of attached hospitals with ABDM, which is a mandate for colleges, not small clinics — [Medical Dialogues](https://medicaldialogues.in/health-news/nmc/nmc-orders-medical-colleges-to-integrate-hmis-of-attached-hospitals-with-ayushman-bharat-digital-mission-portal-165965)
- DHIS incentives: one ABDM policy doc says small clinics or hospitals are **not eligible for direct incentives**, and the software company (DSC) gets ₹1,500 at a base of 200 transactions/month. A 2023 corrigendum lets both facilities and DSCs claim incentives on **Scan & Share** transactions. The two documents conflict — [DHIS financial policy](https://abdm.gov.in:8081/uploads/Financial_Incentive_Policy_DHIS_e96a62fd28.pdf); [DHIS corrigendum](https://abdm.gov.in:8081/uploads/Corrigendum_to_Digital_Health_Incentive_Scheme_vf_e4f1ca0b19.pdf)

### Inferences
- Reel angle: a Kerala doctor running 1–3 OP rooms should try the government's eSushrut@Clinic first for ABHA and Scan & Share, then switch to Marley Health on Frappe when they want pharmacy, billing, lab, website and an AI-connectable REST API in one place. Bahmni fits a 20+ bed hospital or a charitable or NGO hospital with IT support.
- OpenEMR is mature but US-centric: no ABDM, and its certification work targets the US ONC. Treat it as a weak India fit.
- OpenMRS / GNU Health and Odoo medical modules were not researched separately, given call limits. Bahmni already packages OpenMRS and Odoo for India.
- Owner pain: "Patients lose their old prescriptions; I want the history on my phone, and ABHA linking without paying ₹30–50k for software."

### Gaps
- No 2026 Bahmni ABDM recertification or v3-API update found. Whether Bahmni's 2021 integration still works on current ABDM v3 APIs is unverified.
- Star counts for Bahmni, OpenEMR, OpenMRS and GNU Health were not retrieved. Marley release dates were not shown on GitHub.
- No authoritative 2026 rule making ABDM/HMIS mandatory for small private clinics was found. The Kerala state position was not researched.
- Typical Indian clinic SaaS cost (e.g., Practo Ray, Eka Care) was not sourced.

## Pharmacies (batch/expiry, Schedule H/H1)

### Takeaway
No dedicated, maintained open-source Indian pharmacy package was found. The OSS route is **ERPNext (batch and expiry are native) + India Compliance (GST/e-invoice)**, optionally with Marley Health. The Schedule H1 register would need a custom report or doctype. The paid incumbent is **Marg ERP 9+** (Silver about ₹12,600–13,900; Gold about ₹25,200–26,000 one-time, plus 18% GST).

### Cited Findings
- ERPNext docs: "ERPNext Healthcare do not have a Pharmacy module as such". Pharmacy runs on Stock, Buying and Accounts with **Batch Number and Expiry Dates** — [ERPNext v13 pharmacy setup](https://docs.frappe.io/erpnext/v13/user/manual/en/healthcare/setup_pharmacy)
- Schedule H1 drugs need a separate register recorded at the time of supply (NHSRC document). Fields include prescriber, patient name and address, drug name, batch, expiry and quantity — [NHSRC H1 register](https://www.nhsrcindia.org/sites/default/files/2021-07/Attachment%20A%2C%20Schedule%20H1%20register%20and%20NDPS%20Forms.pdf); [NTEP sample](https://ntep.in/node/938)
- The proprietary GoFrugal POS has an H1 register configuration, so incumbents treat it as a standard feature — [GoFrugal KB](https://community.gofrugal.com/portal/en/kb/articles/schedule-h1-drugs-register-configuration)
- Marg ERP prices: Basic ₹10,300, Silver ₹13,900, Gold ₹26,000 (+18% GST), extra users ₹3,000; a Nano edition at ₹5,550 per an eChai page dated Nov 2026. Dealer listings show Silver ₹12,600 and Gold ₹20,200–25,200 — [eChai](https://echai.ventures/explore/tools/marg-erp); [ITforSME](https://itforsme.in/pricing/marg-erp-india); [IndiaMART dealer](https://m.indiamart.com/kandwalitsolutions/marg-erp-software.html)
- **India Compliance** app (Resilient Tech, GPL-3): GST e-Waybill, e-Invoice generation and cancellation, GSTR-2A/2B purchase reconciliation, TDS/TCS. e-invoice and e-waybill calls consume paid **API credits** — [Frappe docs](https://docs.frappe.io/erpnext/india-compliance-app); [Frappe incubator](https://frappe.io/incubator/project/India%20Compliance)
- A commercial ERPNext pharmacy add-on (ECOSIRE) uses native Batch with FEFO picking and near-expiry jobs. It is paid, not OSS — [ECOSIRE](https://ecosire.com/apps/erpnext/erpnext-pharmacy-dispensary)

### Inferences
- Honest message: for a single medical shop, free Vyapar-type apps or Marg are easier than self-hosting ERPNext. OSS wins for multi-store chains, or for owners who want AI to query stock and expiry through the Frappe REST API (e.g., "list batches expiring in 60 days, send WhatsApp to distributor for return").
- Owner pain: "Every month medicines expire on the shelf and I only notice when the customer complains."

### Gaps
- No discuss.frappe.io thread on an H1 register was found. No open-source Indian pharmacy app (e.g., on GitHub) was found.
- Odoo Community lot/expiry for pharmacy was not specifically checked. Odoo Community does have lots, but expiry dates (product_expiry) need verifying.

## Restaurants / cafés / bakeries (POS, KOT, tables, Swiggy/Zomato)

### Takeaway
**URY** (AGPL-3, Indian-built on ERPNext, by Tridz Technologies) is the strongest open-source Indian restaurant stack. It has a mobile-first captain/waiter POS, KDS and KOT, and an "Aggregator" order type. **Odoo Community POS** has table management and kitchen printers, but its kitchen *screen* (Preparation Display) is Enterprise-only. Floreant POS looks stale. No OSS system has a direct Swiggy/Zomato API connection. In practice that goes through paid middleware (UrbanPiper) or proprietary POS (Petpooja), or orders are re-keyed by hand.

### Cited Findings
- URY (ury-erp/ury): **AGPL-3.0, 438 stars, 273 forks**, 1,097 commits on `version-2`. Kitchen Display & KOT management with KDS status. Mobile-first table order-taking for waitstaff with live sync to kitchen and cashier. Order types: dine-in, delivery, takeaway, **Aggregator**. Works on desktop, tablet and smartphone. Developer: Tridz Technologies Pvt Ltd; supported by Frappe — [GitHub ury-erp/ury](https://github.com/ury-erp/ury)
- URY POS (ury-erp/pos) is a Vue, AGPL-3.0 cashier and captain POS. URY Pulse adds profitability analytics (needs Frappe HR). URY is listed on the Frappe Cloud marketplace and in Frappe's incubator — [ury-erp/pos](https://www.github.com/ury-erp/pos); [Frappe Cloud](https://cloud.frappe.io/marketplace/apps/ury); [Frappe incubator](https://frappe.io/incubator/project/URY)
- Odoo: the **Preparation Display (kitchen screen) is a separate Enterprise module**. Kitchen and bar **printers** ("Preparation Printers") are configured by POS product category. Third-party Community KDS modules exist (free and OPL-1 paid) — [Cybrosys Odoo 20 Community book](https://www.cybrosys.com/odoo/odoo-books/v20-community-edition/point-of-sale-and-restaurant/features-that-need-odoo-enterprise/); [Odoo restaurant docs](https://www.odoo.com/documentation/master/applications/sales/point_of_sale/restaurant.html); [Odoo forum](https://www.odoo.com/forum/help-1/preparation-display-279244)
- Floreant POS: maintained by OROCUBE LLC under MRPL 1.2 (an MPL variant). The SourceForge download readme is dated 2017-01-24. GitHub copies are only forks or mirrors — [SourceForge](https://www.sourceforge.net/projects/floreantpos); [SourceForge files](https://sourceforge.net/projects/floreantpos/files)
- Aggregators: UrbanPiper's Hub integrates Swiggy and Zomato into an existing POS, and Zomato and Swiggy backed UrbanPiper — [UrbanPiper](https://urbanpiper.com/); [YourStory](https://yourstory.com/2022/06/bengaluru-b2b-startup-urbanpiper-zomato-swiggy). Petpooja markets Swiggy and Zomato order processing plus an "Order Reconciliation" add-on. Its pricing page shows plans (Basic/Core/Growth/Scale) but no rupee prices — [Petpooja pricing](https://www.petpooja.com/pricing); [Petpooja online ordering](https://www.petpooja.com/online-ordering)
- A vendor guide claims Petpooja costs ₹6K–30K/month per outlet. This is unverified and probably not comparable — [codingclave (vendor)](https://codingclave.com/guides/restaurant-pos-software-cost-india-2026)

### Inferences
- Reel angle: "A Kerala café can run URY on a ₹500/month VPS or Frappe Cloud. Waiters take orders on their own phones and the kitchen sees KOTs live. Swiggy and Zomato orders still come through the partner tablet unless you pay for middleware." That honest limitation is good content.
- Owner pain: "Waiters write orders on paper, the kitchen misreads, and at night the cash never matches the bills."

### Gaps
- URY release and last-commit dates were not shown, and Frappe v15/v16 compatibility is unconfirmed.
- No source found for whether URY's "Aggregator" type pulls orders automatically or only tags manually entered ones. It is probably manual.
- Actual Petpooja and UrbanPiper rupee prices were not found on official pages.
- Other OSS candidates (Odoo-based Indian POS forks, uniCenta, OSPOS) were not checked.

## Gyms / fitness / yoga studios

### Takeaway
No mature, widely used OSS gym-membership product exists. The options are small Frappe apps: **Gym Management Pro** (posted May 2026, QR check-in, renewals; licence not stated) and an older **Gym Management** marketplace app (v13/v14). There is also an Odoo **SerpentCS GYM module (LGPL-3)**. **wger** (workout and diet tracking) has only "basic" gym management. Honest route: ERPNext/Odoo membership or subscriptions plus Cal.com for classes plus Chatwoot for WhatsApp renewal reminders.

### Cited Findings
- Gym Management Pro: repo github.com/Zaryab03/gym_management_pro. Membership plans with expiry tracking and auto-renewal, renewal reminders, **QR-code check-in/out**, daily attendance. Posted **2 May 2026**. Licence, Frappe version, biometric and WhatsApp are not mentioned — [discuss.frappe.io](https://discuss.frappe.io/t/gym-management-pro-open-source-frappe-app-for-membership-attendance-billing/162381)
- Frappe Cloud "Gym Management" app: memberships, trainer attendance, workout plans. Supports v13/v14 only and depends on ERPNext, Frappe HR and Non-Profit (v14) — [Frappe Cloud marketplace](https://frappecloud.com/marketplace/apps/gym_management)
- SerpentCS Odoo "GYM Management" module: LGPL-3, includes member attendance — [Odoo Apps](https://apps.odoo.com/apps/modules/17.0/gym_management_system/)
- wger: the 2.x line added gym management (managers and trainers see members' routines, member contracts). The README calls the gym features "basic". Docs are at 2.5 stable, with a 2.6 alpha — [wger 2.0 changelog](https://wger.readthedocs.io/en/2.0/changelog.html); [wger docs](https://wger.readthedocs.io/en/stable/); [README](https://raw.githubusercontent.com/wger-project/wger/master/README.md)

### Inferences
- The v13/v14-only Frappe gym app is effectively legacy, since current Frappe is v15/v16. Gym Management Pro is very new and single-author, so it is a "try it, don't bet the business" pick.
- Owner pain: "Half my members' fees lapse and I only find out when they stop coming; chasing renewals on WhatsApp eats my evenings."

### Gaps
- Gym Management Pro licence and stars were not checked. wger stars and latest release date were not confirmed. No Indian biometric-device (eSSL/ZKTeco) OSS integration was researched.
- Typical Indian gym SaaS cost (e.g., Wellyx, GymMaster India) was not sourced.

## Salons / spas (bookings + memberships)

### Takeaway
No salon-specific OSS found. The best open-source stack is **Easy!Appointments** (GPL, REST API, webhooks, Google Calendar sync) or Cal.com for bookings, plus a POS (Odoo Community POS or ERPNext POS) for billing and packages.

### Cited Findings
- Easy!Appointments 1.5.0: PHP 8.3, Google Calendar, CalDAV, analytics, **REST API and webhooks**, LDAP SSO. 1.5.1 stable dated 2025-01-20. The site claims "3000 stars on GitHub" (a milestone, not a live count) and "100% free and Open Source" — [easyappointments.org 1.5.0](https://easyappointments.org/blog/easyappointments-v1-5-0-release/); [1.5.1](https://easyappointments.org/easyappointments-1-5-1-release/)

### Inferences
- The webhooks and REST API make Easy!Appointments easy to wire to a WhatsApp bot or an AI agent, e.g., "book Priya for hair spa Saturday 4pm".
- Owner pain: "Customers call while I'm cutting hair; double bookings on Saturdays; package customers forget how many sessions are left."

### Gaps
- No Easy!Appointments release after Jan 2025 was confirmed for 2026 activity. Cal.com self-host status and licence were not researched here (generalist; another researcher likely covers it). No open-source salon membership or package module was found.

## Tuition centres / schools / coaching

### Takeaway
Credible OSS options are **Frappe Education** (GPL-3, ERPNext-based, fees and attendance, India-fit via ERPNext), **Frappe LMS** (courses), **Gibbon** (GPL-3, active, v30, 29 languages), **openSIS CE** (GPL, v9.x) and Moodle for learning. **Fedena open source is effectively abandoned**: the OSS version has had no updates since 2.3 in 2013, on Rails 2.3. Today's Fedena is a commercial SaaS.

### Cited Findings
- Frappe Education: an open-source education management system built on ERPNext, GPL-3. Latest release found is v15.6.0 (date not shown) — [Frappe Education docs](https://docs.frappe.io/education/introduction.md); [newreleases v15.6.0](https://newreleases.io/project/github/frappe/education/release/v15.6.0); [GitHub](https://www.github.com/frappe/education)
- Frappe LMS is a separate open-source learning management system at github.com/frappe/lms — [Frappe docs via search](https://docs.frappe.io/erpnext/education-module-in-erpnext.md)
- Gibbon: GPL-3. v30 (about 20 Nov 2025) adds Calendar and Student Alerts modules and 85+ enhancements, with 29 languages. v30.0.03 is a security release, and v30.0.04 will need PHP 8.2+. A v31.0.00 tag is referenced but unconfirmed — [gibbonedu.org](https://gibbonedu.org/); [GitHub GibbonEdu/core](https://github.com/GibbonEdu/core)
- openSIS Classic CE: GNU GPL (v2/v3). v9.0 dated 12/31/2022 on GitHub. A mirror shows **v9.3 dated 06/02/2026**, which is unverified — [GitHub OS4ED/openSIS-Classic](https://github.com/OS4ED/openSIS-Classic); [SourceForge](https://sourceforge.net/projects/opensis-ce/)
- Fedena OSS: Apache 2.0, made open source by Foradian. "The open source version of Fedena has not seen updates since version 2.3 in 2013." It runs on Rails 2.3 — [Fedena wiki mirror](https://kwx.liehendr.com/content/wikibooks_en_all_maxi_2021-03/A/Fedena/Introduction); [Rails forum](https://discuss.rubyonrails.org/t/iinstalling-fedena-on-ubuntu-server/69148); [GitHub mirror](https://github.com/salaria/fedena)

### Inferences
- For a Kerala tuition centre (100–500 students), Frappe Education plus WhatsApp fee reminders through Chatwoot or the Frappe API is the most India-fit option: GST invoices and UPI payment links via ERPNext's payment gateways. Gibbon is better for a full school. Fedena should be called out on camera as "do not install the old free version".
- Owner pain: "Every month I spend 3 days calling parents for fees; attendance is in a notebook nobody checks."

### Gaps
- Star counts for Frappe Education, Frappe LMS, Moodle and Canvas were not retrieved, and Frappe Education's 2026 activity is unconfirmed. Malayalam UI support in Gibbon or Frappe was not verified (Gibbon's 29 languages were not listed). Indian coaching SaaS costs (e.g., Classplus, Teachmint) were not sourced.

## Real estate agents / builders

### Takeaway
No mature real-estate OSS was found. **OpenEstate** (AGPL-3, "open-source, self-hostable CRM for Indian real estate", v0.8.5, GST/TDS, unit hierarchy, broker and customer portals) is promising but tiny (5 stars). The practical route is **Frappe CRM** (open source, unlimited users) or Twenty, customised with property doctypes, plus a website template.

### Cited Findings
- OpenEstate (github.com/AshishGTH/openestate): **AGPL-3.0-only, 5 stars, 0 forks**, 391 commits, v0.8.5 "ready for a first pilot". Inventory is Company → Project → Tower → Floor → Unit, including plots and farmhouse land. It covers lead pipeline, bookings, payment plans and installments, a receipts ledger, broker commissions, **broker and customer portals**, a plugin API and **webhooks**. Stack: NestJS, React, PostgreSQL 16, Redis. GST/TDS is configurable. **RERA is not mentioned** — [GitHub](https://github.com/AshishGTH/openestate)
- A Frappe forum thread asking for a real-estate app found only a non-open-source option — [discuss.frappe.io](https://discuss.frappe.io/t/is-there-any-app-in-frappe-related-to-real-estate/143663)
- Frappe CRM is described as a simple, open-source CRM with unlimited users, installed via `bench get-app crm` — [GitHub fork of frappe/crm](https://github.com/revant/crm)

### Inferences
- Reel angle for Kerala NRI-buyer brokers: "Your leads come from 99acres, MagicBricks and WhatsApp; put them all in one free CRM and let AI send site-visit follow-ups." Frappe CRM fits that, and OpenEstate is for a builder with towers or plots once it matures.
- Owner pain: "Leads from portals and WhatsApp get lost; I don't know which buyer saw which plot and when to follow up."

### Gaps
- Frappe CRM and Twenty star counts and releases were not retrieved here. No OSS integration with Indian property portals was found. No RERA-compliance OSS was found.

## Distributors / wholesalers / hardware (van sales, beat plans, field sales)

### Takeaway
ERPNext core has **no native route, beat plan, van warehouse or salesman app**. The van-sales and beat-plan layers found are paid add-ons (ECOSIRE, from US$999). Some Indian distributors integrate ERPNext with a separate mobile sales app (Frappe case study: Mosons Ezy). Honest message: OSS gives the back office (stock, GST, credit); field sales still needs a paid DMS/SFA app or custom work on the Frappe REST API. No credible open-source beat-plan app was found.

### Cited Findings
- ECOSIRE: "ERPNext core has no native concept of a route, a beat plan, a van as a mobile selling warehouse, or a salesman-facing app". Its van-sales and field-force apps (Beat Plan doctype, GPS check-ins) are licensed, built to order, from **US$999** — [ECOSIRE van sales](https://ecosire.com/apps/erpnext/erpnext-van-sales-distribution); [ECOSIRE field force](https://ecosire.com/apps/erpnext/field-force-visit-tracking)
- Frappe case study: Mosons Ezy integrated ERPNext with the mobile sales app its field reps use, covering route planning and van sales. The app is not named — [Frappe stories](https://frappe.io/stories/Mosons%20Ezy)
- A Frappe forum thread asks who actively uses ERPNext for van sales (v13) — [discuss.frappe.io](https://discuss.frappe.io/t/van-sales-on-erpnext-13/87066)

### Inferences
- This vertical is a good "honest limits" reel. ERPNext plus India Compliance handles GST e-invoice and e-way bills, which distributors need. Retailer ordering can be done with an ERPNext customer portal or WhatsApp plus an AI agent posting Sales Orders through the API.
- Owner pain: "My salesmen write orders in a diary, I re-type them at night, and I never know which shops they actually visited."

### Gaps
- Odoo Community field-sales modules were not checked. Indian DMS costs (e.g., Bizom, FieldAssist) were not sourced. No GitHub search for OSS beat-plan apps was completed.

## Textile / garment shops / boutiques (variants, barcodes, tailoring)

### Takeaway
Size and colour variants plus barcode labels are native in both ERPNext (Item Variants) and Odoo, so a generalist ERP is the right route. For tailoring and alteration orders with measurements, several **Odoo add-ons** exist (licences vary, check each). One small Vue + Firebase GitHub project exists. No ERPNext tailoring app was found.

### Cited Findings
- Odoo tailoring modules: Tailor Management (v18; measurements, production orders, material consumption); NF Tailor Management (v17/18; dynamic measurements, MOs, fabric/thread/button tracking); TK Tailor Management (sewing orders from CRM leads); SCS Tailor Management (v19; measurement by garment category, reusable for repeat customers) — [Odoo apps v18](https://apps.odoo.com/apps/modules/18.0/tailor_management); [NF v18](https://apps.odoo.com/apps/modules/18.0/nf_tailor_management); [TK v17](https://apps.odoo.com/apps/modules/17.0/tk_tailor_management); [SCS v19](https://apps.odoo.com/apps/modules/19.0/scs_tailor_management)
- axndev/tailor-management: a web system for tailoring shops (customers, orders, measurements), Vue 3 + Firebase. Licence not verified — [GitHub](https://github.com/axndev/tailor-management)

### Inferences
- A boutique reel: "Measurements in a notebook vs. stored per customer, with WhatsApp 'your blouse is ready' messages." The Odoo modules' licences (LGPL vs OPL paid) decide whether this is truly free.
- Owner pain: "I lose customers' measurement slips, and alteration pieces pile up with no idea which is due today."

### Gaps
- ERPNext variant and barcode docs were not fetched (well-known, but not sourced here). Each Odoo tailoring module's licence and price were not verified.

## Events, travel agencies, auto workshops (job cards)

### Takeaway
Auto workshops have a few small OSS options (Carstio; ASP.NET job-card apps), and Odoo garage modules are mostly proprietary or paid. Nothing credible and travel-agency or event-specific was researched. Generalists (ERPNext Projects/Service, Odoo Community Repair, Cal.com, Chatwoot) are the better route.

### Cited Findings
- Carstio: open-source workshop management for independent car services and small repair shops (clients and vehicles, estimates, work orders, repair status, payments, Docker). Warehouse stock, multi-tenant and a mobile app are out of scope — [positioniseverything listing](https://www.positioniseverything.net/tools/carstio/); [Medevel roundup](https://medevel.com/free-garage-software-15-open-source-car-repair-and-service-apps/)
- GusPietrasanta/auto-repair-shop-management (ASP.NET): customer booking, mechanic job cards, Docker/CI — [Medevel](https://medevel.com/free-garage-software-15-open-source-car-repair-and-service-apps/)
- Odoo garage and job-card modules exist for v18/v19, e.g., one under the Odoo Proprietary License v1.0 and others sold for a fee — [Odoo apps garage_management_odoo](https://apps.odoo.com/apps/modules/19.0/garage_management_odoo); [do_gms_job_card](https://apps.odoo.com/apps/modules/19.0/do_gms_job_card)

### Inferences
- For Kerala two-wheeler and car service centres, the honest pitch is a job card in ERPNext or Odoo plus WhatsApp "vehicle ready" alerts, not a niche app.
- Owner pain: "Customers keep calling 'is my bike ready?' and the job card paper gets oily and lost."

### Gaps
- Carstio's licence, stars and activity were not verified on GitHub. No events or travel-agency OSS was researched (call budget). Typical Indian garage SaaS cost was not sourced.

## Cross-cutting: India fit, mobile, AI connectability

### Takeaway
The Frappe stack has the best India fit (Indian vendors, GST via India Compliance, REST API on every doctype, mobile-responsive web). Healthcare's ABDM fit is partial everywhere except Bahmni (2021-era certification) and the government's eSushrut@Clinic. No vertical tool researched advertised an MCP server, so AI connection would go through the REST API or webhooks.

### Cited Findings
- REST API: Marley Health has a REST API and patient portal — [GitHub](https://github.com/earthians/marley). Easy!Appointments has a REST API and webhooks — [easyappointments.org](https://easyappointments.org/blog/easyappointments-v1-5-0-release/). OpenEstate has a plugin API and webhooks — [GitHub](https://github.com/AshishGTH/openestate). The ECOSIRE field app uses the Frappe REST API and whitelisted methods — [ECOSIRE](https://ecosire.com/apps/erpnext/erpnext-van-sales-distribution)
- Mobile: URY POS runs on desktops, tablets and smartphones — [GitHub](https://github.com/ury-erp/ury)
- GST: India Compliance (GPL-3) adds e-invoice, e-waybill, GSTR-2A/2B reconciliation and TDS/TCS to ERPNext. API calls use paid credits — [Frappe docs](https://docs.frappe.io/erpnext/india-compliance-app)

### Inferences
- Because Frappe exposes every doctype over REST, any Frappe vertical app (URY, Marley, Education, gym apps) can be wired to an AI agent the same way. That supports a single "how to connect Claude/ChatGPT to your shop software" reel reused across verticals.

### Gaps
- No MCP servers for ERPNext, Frappe, Odoo or Bahmni were researched in this pass. That needs a dedicated search.
- Malayalam UI translation completeness for Frappe, Odoo, Gibbon and Bahmni was not verified.
- UPI payment-gateway support (Razorpay and similar) in ERPNext and Odoo was not sourced here.
