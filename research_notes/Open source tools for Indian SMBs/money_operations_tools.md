# Money and Operations Software (ERP, accounting, GST billing, POS, inventory, HR/payroll) for Kerala Small Businesses, December 2026

Method note: I pulled repo stats (stars, licence SPDX, archived flag, latest release) from the GitHub REST API on 2026-12-09 and cite each repo URL as the source for those numbers. The API rate-limited me partway through, so a few repos have no stats (marked as gaps). "Open source" here means OSI licences only (GPL/AGPL/LGPL/MIT). BSL and Elastic licences are called **source-available**.

## Quick comparison table (raw facts; sources in the sections below)

| Tool | Replaces (paid) | Licence | GitHub stars / latest release (as of 2026-12-09) | India fit (verified) | Owner pain line |
|---|---|---|---|---|---|
| ERPNext v16 + India Compliance | Tally, Busy, Marg, Zoho Books/Inventory | GPL-3.0 (both) | ERPNext 41,999★, v16 GA 12 Jan 2026; India Compliance 293★, v16.12.0 (7 Dec 2026) | GSTR-1, IMS, 2A/2B reconciliation, e-invoice (IRP), e-way bill, GSTIN validation. GST API features need a paid India Compliance account | "My GST filing depends on the accountant's Tally" |
| Frappe Books (new web version, frappe/frappe-books) | Vyapar, Zoho Books (small use) | AGPL-3.0 | Old desktop repo **archived**, last release v0.36.0 (6 Nov 2025); stats for the new repo not retrieved | India GST with GSTR-1 and GSTR-2 reports; POS with barcode; batches/serials; installable phone PWA. No e-invoice/e-way bill claimed | "I only need simple bills and GST reports" |
| Odoo Community 19/20 | Tally, Zoho, Gofrugal POS | LGPL-3 (Community); Enterprise is proprietary | 56,387★ | Community has India chart/TDS-TCS (l10n_in), e-invoicing (l10n_in_edi), e-way bill, India POS. **GST return filing (l10n_in_reports) and payroll are not in Community** | "I want one app for shop, stock and website" |
| POS Awesome (defendicon V15 fork) | Gofrugal, Vyapar POS | GPL-3.0 | Original repo (now ucraft-com) 524★, last push Aug 2024; active fork supports ERPNext v15 & v16 | Offline sale setting; Docker image recipe | "Billing queue at the counter" |
| POS Next (BrainWise) | Gofrugal, Vyapar POS | AGPL-3.0 | 179★, v3.0.0 (30 Nov 2026) | Offline-first PWA (IndexedDB), barcode, split/partial payments, ERPNext v15+ | "Net goes, billing stops" |
| URY (Tridz) | Petpooja, POSist | not verified | not retrieved | Restaurant POS on ERPNext: dine-in/takeaway/delivery, KOT, KDS (Mosaic), offline mode, reports (Pulse) | "Kitchen gets orders wrong / late" |
| InvenTree | Zoho Inventory, Marg (stock part) | MIT | 8,114★, 1.7.5 (1 Dec 2026) | Expiry dates, stale-stock alerts, blocks selling expired stock. No GST billing | "Medicines expire on the shelf and I find out late" |
| Frappe HR + India Payroll | Keka, greytHR, Razorpay Payroll, Zoho Payroll | GPL-3.0 | HRMS 9,223★, v15.64.12 (8 Dec 2026); India Payroll repo stats not retrieved | EPF + ECR, ESI, state PT, LWF, old/new tax regime, Form 24Q, Form 16 | "Salary day takes two days" |
| Horilla | Keka, greytHR (HR part) | LGPL-2.1 | 1,549★ (repo now horilla/horilla-hr), 2.5.0 (8 Dec 2026) | Payroll docs show **no** PF/ESI/PT/TDS support | "Leave and attendance are on paper" |
| OrangeHRM (open-source edition) | Keka (HR part) | GPL-3.0 | 1,165★, v5.9.1 (20 Nov 2026) | No India payroll found | "Leave approvals on WhatsApp" |
| Akaunting | Zoho Books, Vyapar | **Source-available (BSL)** | 10,371★, 3.3.2 (20 Nov 2026) | Free only up to 2 users, 1 company, 1,000 invoices | — |
| Invoice Ninja v5 | Zoho Invoice, Vyapar | **Source-available (Elastic 2.0)** | 10,656★, v5.14.1 (27 Nov 2026) | Payment reminders; no GST/UPI found | "Credit customers never pay back" |
| InvoiceShelf (Crater fork) | Zoho Invoice | AGPL-3.0 | 2,114★, 2.4.9 (5 Dec 2026) | GST not verified | "Bills from a Word template" |
| Crater | — | AGPL-3.0 | 8,364★, last release 6.0.6 (Mar 2022), last push Aug 2024: **stale** | — | — |
| Bigcapital | Zoho Books, QuickBooks | AGPL-3.0 | 4,305★, v0.25.52 (2 Dec 2026) | Accounting + inventory, Docker; India GST not verified | — |
| Dolibarr | Tally + CRM (micro firms) | GPL-3.0 | 7,948★, 24.0.4 (25 Nov 2026) | Has India tax-rate dictionary rows; GST return/e-invoice not verified | — |
| Kimai | timesheet billing tools | AGPL-3.0 | 5,208★, 2.74.0 (28 Nov 2026) | Time tracking + invoicing by hours (consultants, agencies) | "I forget to bill hours" |
| Firefly III | personal finance apps | AGPL-3.0 | 25,444★, v6.7.15 (1 Dec 2026) | Personal/household finance, not GST business accounting | low relevance |
| Open Source POS (OSPOS) | basic retail POS | MIT text (GitHub flags NOASSERTION) | 4,547★, 3.4.3 (22 Oct 2026) | India GST not verified | — |

## Which open-source accounting/GST billing option is genuinely usable by an Indian small shop today besides ERPNext?

### Takeaway
Two OSI options have real, verified India GST support. **Frappe Books**, now a web app on the Frappe framework (AGPL), has GSTR-1/GSTR-2 reports, POS and a phone PWA; the old Electron desktop app is end-of-life. **Odoo Community** (LGPL) ships India accounting, TDS/TCS, e-invoicing, e-way bill and India POS modules. Odoo's GST *return filing* module and payroll are Enterprise-only. Popular "free" alternatives like Akaunting and Invoice Ninja are source-available, not open source. For full e-invoice + e-way bill + GSTR filing + 2B reconciliation, ERPNext + India Compliance is still the most complete OSI stack, but its GST API calls need a paid India Compliance account.

### Cited Findings
**Frappe Books**
- The original Electron/Vue repo `frappe/books` is **archived**. Its README says it "has reached its end of life and is superseded by Frappe Books (github.com/frappe/frappe-books)". Its last release was v0.36.0 on 2025-11-06, it is AGPL-3.0 and has 5,018★ — [frappe/books README](https://github.com/frappe/books), [issue #1566](https://github.com/frappe/books/issues/1566), GitHub API.
- New Frappe Books (`frappe/frappe-books`, AGPL-3.0) "puts the same Books interface on a Frappe site". Your team signs in from a browser on any computer or phone. Features: double-entry ledger, P&L, balance sheet, trial balance; quotations/invoices/payments/returns; stock entries, delivery notes, purchase receipts, **batches, serial numbers, FIFO**; **POS with shifts, barcode scanning, pricing rules, coupons, loyalty points**; a **phone layout installable to the home screen**; "**India GST with the GSTR-1 and GSTR-2 reports**"; translations for 15+ languages — [frappe/frappe-books README](https://github.com/frappe/frappe-books).
- The README does not mention e-invoicing (IRN) or e-way bill — [frappe/frappe-books README](https://github.com/frappe/frappe-books).

**Odoo Community vs Enterprise (India)**
- The Odoo Community repo (branch 19.0) contains these India modules, all `license: LGPL-3`: `l10n_in` ("Indian - Accounting"), `l10n_in_edi` ("Indian - E-invoicing"), `l10n_in_ewaybill`, `l10n_in_ewaybill_stock` and `l10n_in_pos` ("Indian - Point of Sale", which includes an HSN summary). `l10n_in_reports` (GST return filing) and India payroll are **absent** from the Community repo in 19.0, saas-19.1 and 20.0 — checked via raw manifests at [github.com/odoo/odoo/tree/19.0/addons](https://github.com/odoo/odoo/tree/19.0/addons) and the [20.0 branch](https://github.com/odoo/odoo/tree/20.0/addons).
- The Community `l10n_in` manifest includes TDS/TCS tax report data (including "tds/tcs_it_act_25" data, i.e., Income-tax Act 2025 sections), a withholding wizard, PAN entity views and port codes. It depends on Odoo's `iap` module — [l10n_in/__manifest__.py (19.0)](https://github.com/odoo/odoo/blob/19.0/addons/l10n_in/__manifest__.py).
- Odoo docs: e-invoicing (`l10n_in_edi`) uploads signed JSON to the NIC e-Invoice portal and prints the IRN, ack and QR on the invoice PDF. E-way bill is `l10n_in_ewaybill`. GST return filing is `l10n_in_reports` ("Indian GST Return filing and the Indian Tax reports"), with GSTR-1, GSTR-2B matching and GSTR-3B. BVM IT Consulting is the configured GSP — [Odoo 19 India localisation docs](https://www.odoo.com/documentation/19.0/applications/finance/fiscal_localizations/india.html).
- Cybrosys (an Odoo partner) lists payroll as Enterprise-only and says Community users fill gaps with OCA modules — [Cybrosys Odoo 20 Community vs Enterprise](https://www.cybrosys.com/blog/odoo-20-community-vs-enterprise-features-by-department).
- Odoo 20 is out and "expands accounting, GST, TDS, payroll and financial reporting localisation". The article does not say which edition gets which feature — [The Hans India](https://www.thehansindia.com/business/odoo-20-strengthens-business-operations-with-deeper-india-specific-compliance-features-1136436).
- Third-party paid/free India GST add-ons for Community exist on the Odoo Apps store (e.g., `l10n_india_gst_einvoice`, `india_compliance`, `gst_invoice`). Their claims are unverified — [apps.odoo.com l10n_india_gst_einvoice 19.0](https://apps.odoo.com/apps/modules/19.0/l10n_india_gst_einvoice), [india_compliance 18.0](https://apps.odoo.com/apps/modules/18.0/india_compliance).
- Odoo's repo has 56,387★, and GitHub reports its licence as NOASSERTION because the repo is mixed-licence — GitHub API, [odoo/odoo](https://github.com/odoo/odoo).

**ERPNext + India Compliance (what's new)**
- ERPNext v16 was released **12 Jan 2026**, the first major release in two years. It brings a new desktop UI and sidebar navigation, claims up to 2x performance, adds custom financial report templates, and improves stock traceability and batches — [Frappe v16 page](https://frappe.io/erpnext/version-16), [discuss.frappe.io v16 release](https://discuss.frappe.io/t/frappe-erpnext-and-frappe-hr-version-16-release/159053), [Frappe blog: announcing v16](https://frappe.io/blog/engineering/announcing-version-16).
- Frappe later shipped a "16.50" point release with a new navigation pattern — [Frappe blog](https://frappe.io/blog/product-updates/announcing-framework-erpnext-and-hrms-v1650). The exact current v16 patch number was not confirmed, because the GitHub "latest release" endpoint returned a v14 patch (v14.92.15, 4 Dec 2026), which shows v14 is still maintained.
- India Compliance (GPL-3.0, 293★, release **v16.12.0 on 2026-12-07**) features: GSTR-1 preparation and filing, Invoice Management System (IMS) for GSTR-3B, purchase reconciliation against GSTR-2B/2A, **e-invoice and e-way bill via NIC IRP**, and real-time GSTIN validation. "Some of the automation features… require access to GST APIs… accessed by signing up for an India Compliance Account" (in-app purchases) — [resilient-tech/india-compliance README](https://github.com/resilient-tech/india-compliance), GitHub API.

**Source-available "free" accounting (not open source)**
- **Akaunting** uses the Business Source License. Its Additional Use Grant allows production use *except* "with a total of more than two users or one company or one thousand invoices", and forbids white-labelling. 10,371★, release 3.3.2 (2026-11-20) — [akaunting LICENSE.txt](https://github.com/akaunting/akaunting/blob/master/LICENSE.txt), GitHub API.
- **Invoice Ninja v5** uses the Elastic License 2.0: no offering as a hosted service, and no circumventing licence-key functionality. 10,656★, v5.14.1 (2026-11-27) — [invoiceninja LICENSE](https://github.com/invoiceninja/invoiceninja/blob/v5-stable/LICENSE). A paid white-label licence removes client-facing branding, and the docs say a `LICENSE_KEY` is needed for e-invoicing support — [Invoice Ninja self-host white-labeling docs](https://invoiceninja.github.io/en/self-host-white-labeling).

**Other OSI accounting**
- **Bigcapital**: AGPL, "accounting and inventory software", self-host with Docker. 4,305★, v0.25.52 (2026-12-02) — [bigcapital README](https://github.com/bigcapitalhq/bigcapital), GitHub API.
- **InvoiceShelf** (AGPL-3.0, 2,114★, 2.4.9 on 2026-12-05) is the active Crater fork. **Crater** (AGPL-3.0, 8,364★) has had no release since 6.0.6 (2022-03-06) and no push since 2024-08 — GitHub API, [InvoiceShelf](https://github.com/InvoiceShelf/InvoiceShelf), [crater](https://github.com/crater-invoice-inc/crater).
- **Dolibarr** (GPL-3.0, 7,948★, 24.0.4 on 2026-11-25) has India rows in its tax-rate dictionary (`llx_c_tva.sql`, country id 117) — [Dolibarr repo](https://github.com/Dolibarr/dolibarr), GitHub API.
- **Kimai** (AGPL-3.0, 2.74.0, 2026-11-28) and **Firefly III** (AGPL-3.0, 25,444★, v6.7.15, 2026-12-01) are both active — GitHub API, [kimai](https://github.com/kimai/kimai), [firefly-iii](https://github.com/firefly-iii/firefly-iii).

### Inferences
- For a reel series, the simplest story is: "**Frappe Books = free Vyapar alternative with GST reports**" for micro shops, and "**ERPNext + India Compliance = free Tally/Busy replacement with e-invoice and e-way bill**" for distributors above the e-invoice turnover threshold. Frappe Books lacks claimed IRN/e-way bill support, so it suits B2C shops that are not liable for e-invoicing.
- Odoo Community is usable for GST *invoicing* and e-invoice/e-way bill. A shop still needs Enterprise, a third-party add-on, or a CA's tool to *file* GSTR-1/3B, and to run payroll. That is an important "open-core" caveat for viewers.
- Akaunting's 1,000-invoice cap means a busy shop outgrows the free tier quickly. Do not present it as open source.
- Frappe Books is in transition: the desktop version that many YouTube tutorials show is archived. Reels should show the new web/PWA version.

### Gaps
- Stars, release dates and licence-file details for the new `frappe/frappe-books` repo were not retrieved (rate limit). I also could not confirm whether it has a tagged release or is still pre-1.0.
- I could not confirm whether Odoo charges IAP credits for India e-invoice/e-way bill submissions in Community. The manifest depends on `iap`, but the docs I read did not state pricing.
- I could not confirm whether Bigcapital, InvoiceShelf, Akaunting or Invoice Ninja produce GST-compliant tax invoices (CGST/SGST/IGST split, HSN summary) or GSTR exports out of the box. No India-specific evidence was found.
- No Tally import/export evidence was found for any tool in this session. ERPNext has community Tally migrator apps, but I did not verify them.
- Malayalam UI translation status for Frappe Books, ERPNext or Odoo was not checked.

## Best open-source POS for retail and restaurants in India (thermal printer, barcode, offline mode)

### Takeaway
On the ERPNext stack, two OSI POS front-ends are active in late 2026: **POS Next** (AGPL, offline-first PWA, v3.0.0 Nov 2026) and the **POS Awesome V15/V16 fork** (GPL-3). The original yrestom/ucraft POS Awesome is stale. For restaurants, **URY** by Tridz Technologies adds KOT, a kitchen display and offline mode on ERPNext. Frappe Books and Odoo Community (`l10n_in_pos`) have built-in POS with barcode support.

### Cited Findings
- **POS Next** (BrainWise): AGPL-3.0, 179★, v3.0.0 released 2026-11-30, "complete rewrite of the ERPNext POS". Features: "True Offline Support" (IndexedDB caching, background sync, service-worker PWA), barcode scanning, multiple payment methods per transaction, partial payments, split bills, offers/coupons/gift cards, shift tracking. Requires Frappe/ERPNext v15+, and the README recommends the `version-15` branch for production — [POSNext README](https://github.com/BrainWise-DEV/POSNext), GitHub API.
- **POS Awesome**: the original `yrestom/POS-Awesome` now redirects to `ucraft-com/POS-Awesome` (GPL-3.0, 524★, last push 2024-08-12) — GitHub API. The actively maintained fork `defendicon/POS-Awesome-V15` states "VERSION 15 and 16 Support". It has an "Allow Offline Sale Without Stock Verification" option (stock is re-validated when the invoice syncs), a supervisor role and a Docker custom-image recipe. It notes the app is "undergoing major refactoring" — [POS-Awesome-V15 README](https://github.com/defendicon/POS-Awesome-V15).
- **URY** is "an open source ERP designed to simplify and streamline restaurant operations… built on top of ERPNext", developed by Tridz Technologies Pvt Ltd and supported by Frappe. Its Frappe Cloud listing includes dine-in, takeaway, delivery, offline mode, POS printer management, real-time order queues and KOT printing. Companion apps: **Mosaic** (kitchen display system) and **Pulse** (reports including daily P&L). Frappe's incubator says it is "operational at 4 renowned restaurant brands with over 12 active stores" — [ury-erp/ury](https://github.com/ury-erp/ury), [Frappe Cloud marketplace: URY](https://cloud.frappe.io/marketplace/apps/ury), [Frappe incubator: URY](https://frappe.io/incubator/project/URY), [ury-erp/mosaic](https://www.github.com/ury-erp/mosaic).
- **Frappe Books** (new web version) POS: shifts, checkout, barcode scanning, pricing rules, coupons, loyalty, and a phone POS cart — [frappe/frappe-books README](https://github.com/frappe/frappe-books).
- **Odoo Community** includes the `l10n_in_pos` "Indian - Point of Sale" module (LGPL-3) with an HSN summary helper — [odoo 19.0 l10n_in_pos manifest](https://github.com/odoo/odoo/blob/19.0/addons/l10n_in_pos/__manifest__.py).
- **Open Source Point of Sale (OSPOS)**: the LICENSE file is MIT text, but GitHub classifies it as NOASSERTION. 4,547★, 3.4.3 (2026-10-22) — [opensourcepos LICENSE](https://github.com/opensourcepos/opensourcepos/blob/master/LICENSE), GitHub API.

### Inferences
- Reel angle for restaurants: "**URY = free Petpooja-style restaurant POS + KOT + kitchen screen**, built on ERPNext". Retail angle: "**POS Next = counter billing that keeps working when the net goes**".
- Thermal printing in Frappe POS apps normally goes through browser print or QZ Tray. I did not verify ESC/POS direct printing for POS Next or POS Awesome.

### Gaps
- URY's licence, stars and latest release were not retrieved (rate limit; the raw README path was 404). Tridz's city (believed to be Kerala-based) is not verified in this session.
- No source confirmed UPI QR display or Paytm/PhonePe/Razorpay integration in POS Next, POS Awesome or URY. POS Awesome's README mentions M-Pesa, which is Kenya-focused.
- Floreant POS, uniCenta and TastyIgniter could not be checked (rate-limited or not found).
- India GST support in OSPOS was not verified.

## Best open-source inventory for a distributor, hardware shop or pharmacy (batches, expiry, barcodes)

### Takeaway
For GST-billed inventory, ERPNext (batches and expiry, with v16 improving batch traceability) remains the strongest option. Frappe Books now also does batches, serials and FIFO with GST reports. **InvenTree** (MIT, very active) is excellent for stock control with expiry alerts and blocks selling expired stock, but it has no GST billing, so it is an add-on rather than a Marg replacement.

### Cited Findings
- InvenTree: MIT, 8,114★, release 1.7.5 on 2026-12-01 — GitHub API, [inventree/InvenTree](https://github.com/inventree/InvenTree).
- InvenTree expiry: stock items can carry an expiry date (off by default). A Part can have a default expiry period in days. A `STOCK_STALE_DAYS` setting triggers daily consolidated email notifications for soon-to-expire and expired stock. **Expired items cannot be added to Sales Orders or Build Orders by default** (configurable) — [InvenTree docs: Stock Expiry](https://docs.inventree.org/en/stable/stock/expiry/).
- ERPNext v16's investment went heavily into stock traceability, including two-way batch tracking (third-party analysis) — [frappe.io v16](https://frappe.io/erpnext/version-16), [Webkul v16 intro](https://webkul.com/blog/erpnext-v16-introduction/).
- Frappe Books inventory: stock entries, delivery notes, purchase receipts, batches, serial numbers, FIFO valuation, stock ledger and stock balance reports — [frappe/frappe-books README](https://github.com/frappe/frappe-books).
- Odoo Community has `l10n_in_ewaybill_stock` ("Indian - E-waybill Stock") for creating e-way bills from Inventory transfers, which suits distributors — [odoo 19.0 addons](https://github.com/odoo/odoo/tree/19.0/addons), [Odoo India docs](https://www.odoo.com/documentation/19.0/applications/finance/fiscal_localizations/india.html).
- Bigcapital positions itself as "accounting and inventory software" (AGPL) — [bigcapital README](https://github.com/bigcapitalhq/bigcapital).

### Inferences
- Pharmacy pain "medicines expire before I sell them" maps to ERPNext batch expiry (with GST billing) or InvenTree's stale-stock email. Distributor pain "e-way bill for every truck" maps to ERPNext + India Compliance or Odoo Community e-waybill stock.
- None of these tools is a drop-in replacement for Marg's pharmacy-specific features (drug schedules, salt/composition search). This should be stated honestly.

### Gaps
- I found no evidence of pharmacy-specific features (Schedule H registers, drug-licence fields, composition search) in any OSI tool.
- InvenTree's barcode/mobile app details were not retrieved this session. The expiry page did not cover them.

## Best open-source HR/payroll with Indian statutory compliance

### Takeaway
The clear winner in late 2026 is **Frappe HR + the new "India Payroll" app** (GPL-3.0, by Frappe). It covers EPF with ECR file export, ESI, state-wise Professional Tax (including half-yearly states), Labour Welfare Fund, old/new tax regime with a selector, Form 24Q e-filing (via the Sandbox API) and Form 16. **Horilla** (LGPL-2.1, active) has a payroll module, but its docs show no PF/ESI/PT/TDS support. Horilla is good for attendance, leave and recruitment, not Indian statutory payroll.

### Cited Findings
- **India Payroll for Frappe HR** (`frappe/india-payroll`, GPL-3.0) "extends Frappe HR with the statutory schemes and tax rules that Indian businesses are required to follow" — [frappe/india-payroll README](https://github.com/frappe/india-payroll). Features listed in the README:
  - **EPF**: employee EPF and VPF on every slip, wage ceiling, employer split (EPF/EPS/EDLI/admin), and a ready-to-upload **ECR file for the EPFO portal**.
  - **ESI**: coverage based on full monthly gross.
  - **Professional Tax**: a state-wise slab engine "covering monthly and half-yearly states", with special rules for Maharashtra, Gujarat and Karnataka.
  - **LWF**: state-wise.
  - **Income tax/TDS**: new and old regime slabs, surcharge with marginal relief, **quarterly Form 24Q e-filing through the Sandbox API, and Form 16 generation**.
  - **Statutory reports**: PF register (ECR export), ESIC register, PT register, LWF register, Bank Mandate Report.
- Frappe's launch post says version 1 ("v16") supports PT, LWF, EPF, ESI and tax regime comparison — [discuss.frappe.io: Introducing India Payroll for Frappe HR](https://discuss.frappe.io/t/introducing-india-payroll-for-frappe-hr/163503). Docs: [Tax Regime Selector](https://docs.frappe.io/hr/india-payroll/tax-regime-selector), [India payroll intro](https://docs.frappe.io/hr/india-payroll/introduction). Product page: [frappe.io/hr/india-payroll](https://frappe.io/hr/india-payroll).
- Frappe HR (hrms): GPL-3.0, 9,223★, v15.64.12 released 2026-12-08 (v16 was released alongside ERPNext v16 in Jan 2026) — GitHub API, [frappe/hrms](https://github.com/frappe/hrms), [v16 release thread](https://discuss.frappe.io/t/frappe-erpnext-and-frappe-hr-version-16-release/159053).
- **Horilla**: the repo moved from `horilla-opensource/horilla` to `horilla/horilla-hr`. LGPL-2.1, 1,549★ at the new repo, release 2.5.0 on 2026-12-08, Django + PostgreSQL, Docker image on Docker Hub — [horilla/horilla-hr](https://github.com/horilla/horilla-hr), GitHub API.
- Horilla's payroll docs describe allowances, deductions, taxes and payslip generation. The only tax link is "Federal Tax". **No India-specific mentions** (PF, ESI, PT, TDS, Form 16, bank export) — [Horilla payroll docs](https://docs.horilla.com/hr/functional/v1.0/payroll/).
- OrangeHRM open-source: GPL-3.0, 1,165★, v5.9.1 (2026-11-20) — GitHub API, [orangehrm/orangehrm](https://github.com/orangehrm/orangehrm).
- Odoo payroll (including India payroll) is not in the Community repo; Cybrosys lists payroll as Enterprise-only — [Cybrosys comparison](https://www.cybrosys.com/blog/odoo-20-community-vs-enterprise-features-by-department), odoo/odoo 19.0/20.0 addons check (no `l10n_in_hr_payroll`).

### Inferences
- Reel line: "**Frappe HR + India Payroll = free alternative to greytHR/Keka/Razorpay Payroll, with PF ECR and Form 16**". This is the most concrete "salary day takes two days" fix in the open-source world.
- Kerala has half-yearly PT, so the "half-yearly states" engine probably covers Kerala, but Kerala is not named explicitly in the README.
- Form 24Q e-filing goes through the "Sandbox API", which is likely a paid third-party API, so not every step is zero-cost.
- Horilla should be pitched for attendance/leave/biometric/recruitment ("leave and attendance are on paper"), not for statutory payroll.

### Gaps
- **The brief says Horilla is Indian-made; I could not verify this.** No source in this session named Horilla's company or location (believed but unconfirmed: the Cybrosys group, Kozhikode, Kerala). Verify on horilla.com before saying it in a reel. If true, it is a strong "Kerala-made" hook.
- I could not confirm whether India Payroll is compatible with Frappe HR v15 or only v16, or whether it depends on ERPNext/India Compliance. A forum question about dependencies was unanswered in the results.
- IceHrm was not found at `thilinah/ice-hrm` or `gamonoid/icehrm` (404/rate limit), so its status is unknown.
- I did not verify whether OrangeHRM's open-source edition includes payroll.

## Payment reminders / receivables follow-up tools

### Takeaway
Receivables follow-up is available in Invoice Ninja (automated reminders, but source-available under the Elastic licence) and in the ERPNext stack. For AI/WhatsApp-style follow-ups, the easiest path is ERPNext/Frappe plus an MCP server such as **Frappe Assistant Core** (AGPL, free MCP server for Claude/ChatGPT) to draft and send reminders. I found no OSI tool with verified native UPI payment-link reminders.

### Cited Findings
- Invoice Ninja lists automated payment reminders and Docker self-hosting. Its gateways mentioned are Stripe and PayPal. No UPI/Razorpay or GST handling was found in the results — [openapps.pro Invoice Ninja](https://openapps.pro/apps/invoice-ninja), [SelfHost Hub](https://selfhost-hub.pages.dev/en/invoice-ninja).
- **Frappe Assistant Core (FAC)**: "AI for ERPNext: a free MCP server for Claude and ChatGPT, plus FAC Chat inside your site". Supports Frappe v15/v16, has per-tool enable/disable, human approval of changes, and is AGPL-3.0 — [Frappe Cloud marketplace: frappe_assistant_core](https://cloud.frappe.io/marketplace/apps/frappe_assistant_core).
- Other ERPNext MCP servers: Casys-AI `mcp-erpnext` (v3.5.0 on JSR; works with self-hosted and Frappe Cloud), `rakeshgangwar/erpnext-mcp-server` (TypeScript), `vyogotech/frappe-mcp-server` (Go, optional Ollama) — [Casys-AI/mcp-erpnext](https://github.com/Casys-AI/mcp-erpnext), [jsr @casys/mcp-erpnext 3.5.0](https://jsr.io/@casys/mcp-erpnext@3.5.0), [rakeshgangwar/erpnext-mcp-server](https://github.com/rakeshgangwar/erpnext-mcp-server), [vyogotech/frappe-mcp-server](https://github.com/vyogotech/frappe-mcp-server).
- Frappe CRM (AGPL-3.0, v16.7.0, 2026-12-04) and Helpdesk (AGPL-3.0, v16.3.0, 2026-12-04) are both actively released — GitHub API, [frappe/crm](https://github.com/frappe/crm), [frappe/helpdesk](https://github.com/frappe/helpdesk).
- The old native Frappe/ERPNext mobile app repo `frappe/mobile` is **archived**, with its last release in 2021. Current mobile access is via PWAs (for example the Frappe Books phone layout) — GitHub API, [frappe/mobile](https://github.com/frappe/mobile), [frappe/frappe-books README](https://github.com/frappe/frappe-books).

### Inferences
- Reel line for "credit customers never pay back": ERPNext's receivables + an AI assistant via FAC MCP can list overdue customers and draft Malayalam WhatsApp reminders. This is a strong AI-creator angle because the MCP server is free and open source.
- All Frappe-stack apps expose REST APIs and webhooks (a framework standard), so n8n/AI automations are feasible. I did not re-verify this in this session.

### Gaps
- I did not verify ERPNext's native Dunning, Process Statement of Accounts auto-email, or UPI QR on print formats in this session.
- No verified OSI tool sends UPI payment links (Razorpay/Cashfree/PhonePe) with reminders. Treat this as an integration task, not an out-of-the-box feature.
- RAM and hosting needs (for example ERPNext about 4 GB, Horilla/InvoiceShelf lighter) were not sourced this session.
