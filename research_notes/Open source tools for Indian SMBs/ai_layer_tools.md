# AI-layer tools a small Indian (Kerala) business can self-host or connect, as of December 2026

Method note: GitHub stars, SPDX licence tags, last-push dates and latest-release tags below were pulled live from the GitHub REST API on 2026-12-09, and the LICENSE files of every "NOASSERTION" repo were read directly. Hugging Face licence tags came from the HF model API the same day. Star counts are rounded. Third-party pricing figures come from comparison blogs and are flagged as such.

## 1. Private ChatGPT over business documents (internal knowledge assistant)

### Takeaway
**AnythingLLM** (MIT, 69k stars, v1.20.0 Nov 2026) is the easiest "private ChatGPT over our files" for a shop or clinic. It has a Docker multi-user mode, an open-source Android app, MCP support and an embeddable website chat widget, and it runs on Claude/OpenAI/Gemini APIs, so no GPU is needed. **Open WebUI** is the most popular (160k stars), but it is no longer OSI open source: since April 2025 a branding clause bars removing the "Open WebUI" branding for deployments with more than 50 users unless you buy a licence. **LibreChat** (MIT) and **Onyx CE** (MIT outside `ee/`) are strong alternatives. **RAGFlow** (Apache-2.0) is the best at messy PDFs but heavier. **Khoj** (AGPL) has slowed down.

### Cited Findings
- **AnythingLLM**: MIT. 69,014 stars, latest release v1.20.0 (2026-11-17), pushed 2026-12-09. [GitHub](https://github.com/Mintplex-Labs/anything-llm)
  - Features from the README: multi-user instance and permissions (Docker version only), MCP compatibility, a no-code agent-flow builder, scheduled tasks (cron prompts with agents), white-labelling/custom themes, and an embeddable chat widget for websites (Docker only). An optional built-in local LLM engine (llama.cpp/Lemonade) also supports cloud LLMs. A desktop app exists for Mac/Windows/Linux, and "AnythingLLM Mobile (Android) is open source". [README](https://github.com/Mintplex-Labs/anything-llm) / [mobile repo](https://github.com/Mintplex-Labs/anythingllm-mobile)
- **Open WebUI**: GitHub reports the licence as NOASSERTION. LICENSE is titled "Open WebUI License": BSD-3-style terms plus clause 4. Clause 4 strictly prohibits "altering, removing, obscuring, or replacing any 'Open WebUI' branding… except… (i) deployments… where the total number of end users… does not exceed fifty (50) within any rolling thirty (30) day period; (ii) prior written permission; or (iii)… an enterprise license". Contributors must sign a CLA. [LICENSE](https://github.com/open-webui/open-webui/blob/main/LICENSE)
  - Code before commit `60d84a3` stays BSD-3-Clause per LICENSE_HISTORY. That commit, "chore: license 'branding' clause", is dated 2025-04-18. [LICENSE_HISTORY](https://github.com/open-webui/open-webui/blob/main/LICENSE_HISTORY) / [commit](https://github.com/open-webui/open-webui/commit/60d84a3aae9802339705826e9095e272e3c83623)
  - 160,573 stars, v0.14.0 released 2026-12-07. The README lists MCP Apps, tool search, agents and Slack "Agent Channels (beta)". [GitHub](https://github.com/open-webui/open-webui)
- **LibreChat**: MIT. 47,998 stars, active 2026-12-09. The repo now lives at LibreChat-AI/LibreChat (moved from danny-avila). No GitHub "latest release" object; it ships via tags/images. Features: Agents with an Agent Marketplace, MCP servers, file search, code execution, subagents, and Agent Plugins bundling MCP servers. [GitHub](https://github.com/LibreChat-AI/LibreChat)
- **Onyx (formerly Danswer)**:
  - Licence: MIT ("MIT Expat") for everything outside `ee` directories; `ee/` is under the Onyx Enterprise License. [LICENSE](https://github.com/onyx-dot-app/onyx/blob/main/LICENSE)
  - Maturity: 33,722 stars, v5.2.0 on 2026-12-03. [GitHub](https://github.com/onyx-dot-app/onyx)
  - The README says "Onyx Community Edition (CE) is available freely under the MIT license and covers all of the core features for RAG, AI Chat, Agents, and Actions". Supported models: Anthropic, OpenAI and Gemini APIs plus Ollama/vLLM.
  - Onyx also runs as an **MCP server**, so Claude Code and other MCP clients get company context "with the same access controls as the person running them". It offers a Slack/Discord bot.
  - "Onyx Lite" needs under 1 GB RAM but cannot index documents. Standard mode adds background indexing workers. [README](https://github.com/onyx-dot-app/onyx)
- **RAGFlow**: Apache-2.0, 95,333 stars, v1.1.0 on 2026-12-07. [GitHub](https://github.com/infiniflow/ragflow)
- **Khoj**: AGPL-3.0, 38,397 stars. The last release is 2.0.0-beta.28 (2026-03-26) and the last push 2026-08-02, which suggests it has slowed. [GitHub](https://github.com/khoj-ai/khoj)

### Inferences
- **Reel pick: AnythingLLM.** It is MIT with no branding catch, has an Android app and a website widget, and runs on a ₹500–1,000/month 2–4 GB VPS using a Claude, OpenAI or Gemini API key.
  - Owner pain: "My staff keep calling me to ask the price, the warranty terms, or what the doctor said about X. I want them to ask the phone instead."
  - Replaces: ChatGPT Business/Team seats (about $20–25/user/month, see §8) and Custom GPTs over company files.
- **Open WebUI** is fine for a shop with fewer than 50 users that keeps the logo. An integrator who resells it white-labelled to many clients, or runs it for more than 50 users, needs an enterprise licence. Do not call it "open source" on camera without that caveat.
- **Onyx's MCP-server mode** is the interesting "integrator" angle: index Google Drive/WhatsApp exports once, then let Claude query them.
- **RAGFlow** is best for scanned price lists and PDFs, but its stack (Elasticsearch/Infinity, MySQL, MinIO) usually wants 16 GB+ RAM. That is inferred from its architecture; I did not fetch its README in this pass.

### Gaps
- I did not fetch exact minimum RAM figures for AnythingLLM, LibreChat or RAGFlow.
- I did not verify Malayalam answer quality in these UIs. It depends entirely on the chosen API model (see §4).

## 2. Agent / chatbot builders and workflow AI

### Takeaway
**Flowise is dead.** It was archived 2026-08-13, with end of life 2026-08-31. Do not recommend it.
- **Dify** (163k stars) is the strongest builder for "a chatbot that knows our menu or clinic FAQ". Its licence is modified Apache-2.0: you may not run it multi-tenant, and you may not remove its logo from the frontend.
- **n8n** (214k stars) uses the Sustainable Use License: free for a business's own internal use, but not OSI. An integrator may host it for a client's internal use, and the licence's wording around paid hosting is grey.
- **Langflow** is plain MIT.
- **Activepieces** is MIT outside `packages/ee`.
- **Botpress** is no longer a self-hostable open-source product. Its repo is cloud SDK/integrations, and the last self-host v12 release was 2023.

### Cited Findings
- **Flowise**: the README now says "Flowise has been archived". The "Future of Flowise" announcement gives this timeline:
  - Code freeze 2026-07-29.
  - Repository archival 2026-08-13, with npm packages and Docker images marked deprecated.
  - EOL 2026-08-31.
  - The stated reason: "developers are increasingly relying on new coding agents… The typical rigid workflow low-code approach quickly hits the limit". The code stays Apache 2.0 and can be forked. The GitHub repo is archived=true with 55,610 stars; the last release was flowise@3.1.4 (2026-07-29). [Discussion #6727](https://github.com/FlowiseAI/Flowise/discussions/6727) / [repo](https://github.com/FlowiseAI/Flowise)
- **Dify**:
  - Licence: "a modified version of the Apache License 2.0". You need a commercial licence to (a) run a multi-tenant environment (1 tenant = 1 workspace) or (b) remove or modify the logo or copyright in the Dify console or apps (frontend = the `web/` dir or "web" Docker image). The producer "can adjust the open-source agreement to be more strict or relaxed". The licence also mentions an "appearance patent". [LICENSE](https://github.com/langgenius/dify/blob/main/LICENSE)
  - Maturity: 162,692 stars, release 1.20.0 on 2026-11-18.
  - Requirements: minimum CPU ≥ 2 cores and RAM ≥ 4 GiB.
  - Agents can use Marketplace tools, MCP servers or your own APIs. [GitHub](https://github.com/langgenius/dify)
- **n8n**:
  - Licence: the "Sustainable Use License" v1.0. Limitations: "You may use or modify the software only for your own internal business purposes or for non-commercial or personal use. You may distribute the software or provide it to others only if you do so free of charge for non-commercial purposes." Files with `.ee.` in the name or directory need an n8n Enterprise License. [LICENSE.md](https://github.com/n8n-io/n8n/blob/master/LICENSE.md)
  - Maturity: 213,560 stars, n8n@3.5.4 on 2026-12-07. [GitHub](https://github.com/n8n-io/n8n)
- **n8n MCP**: n8n has an MCP Server Trigger node, an MCP Client Tool node, and a built-in **instance-level MCP server** (Settings > Instance-level MCP) that can build and edit workflows, see executions and use data tables. Sources disagree on when it shipped (beta in 1.121.0 vs public preview April 2026). [contextbolt](https://contextbolt.com/blog/n8n-mcp/); [instapods](https://instapods.com/blog/n8n-mcp-server/)
  - Community **czlonkowski/n8n-mcp** (MIT, 23,361 stars, pushed 2026-12-07) lets Claude/ChatGPT build and debug n8n workflows. [GitHub](https://github.com/czlonkowski/n8n-mcp)
- **Langflow**: MIT. 157,172 stars, v1.14.0 on 2026-12-08. [GitHub](https://github.com/langflow-ai/langflow)
- **Activepieces**: LICENSE says content under `packages/ee/` and `packages/server/api/src/app/ee` uses the license in packages/ee/LICENSE; everything else is "MIT Expat". 25,965 stars, 0.94.0-hotfix.1 on 2026-12-01. [LICENSE](https://github.com/activepieces/activepieces/blob/main/LICENSE)
- **Botpress**: the repo README is now "Botpress Cloud". It contains integrations, devtools (CLI/SDK) and example bots. The repo is tagged MIT (15,018 stars), but the latest GitHub release is v12.30.9 from 2023-06-22, the old self-hostable v12. [GitHub](https://github.com/botpress/botpress)
- **Rowboat** (better newcomer): Apache-2.0, 18,359 stars, v1.1.4 on 2026-12-08. It is a multi-agent builder. [GitHub](https://github.com/rowboatlabs/rowboat)

### Inferences
- **Dify reel.** Owner pain: "Same 20 questions on WhatsApp every day: timing, price, location, is the doctor in?" Dify on a 4 GB VPS with a Claude/Gemini key is fine for one business. An integrator building a multi-client SaaS on one Dify instance would breach the multi-tenant clause. One workspace per client is safer, but get legal advice.
- **n8n reel.** Owner pain: "Every order I copy from WhatsApp into Excel and then message the delivery boy." Under the n8n licence, a business self-hosting for itself is fine. Charging clients for hosted n8n "as a service" is a grey or forbidden area. **Activepieces (MIT core)** is the cleaner choice if the integrator wants to host automations for clients.
  - Both replace Zapier/Make: Zapier Professional is about $19.99/month billed annually for 750 tasks (third-party figure, §8).
- **Flowise's shutdown** is itself good reel content: "why we pick tools with active maintainers".

### Gaps
- I did not read the text of Activepieces' ee licence or check which AI features (e.g. AI agents, MCP) fall under ee vs community.
- I did not check Langflow's minimum RAM.

## 3. Customer-facing AI chat / WhatsApp bots plugged into a shared inbox

### Takeaway
**Chatwoot** has an MIT core outside `enterprise/` and is very active (v4.20.3, 2026-12-02). It is the shared inbox for WhatsApp, Instagram, Facebook and web chat. A Dify, n8n or Typebot bot plugs in via webhooks/agent-bot APIs, with human handover in the same inbox. Chatwoot's own AI agent "Captain" exists, but it is likely enterprise/paid when self-hosted (unverified).

**Typebot** is **not open source**. It uses the Functional Source License (FSL-1.1-Apache-2.0), which bans "Competing Use" but explicitly allows professional services to a licensee. That makes it legal for an integrator building flows for a clinic.

### Cited Findings
- **Chatwoot**: LICENSE says content under `enterprise/` uses enterprise/LICENSE; everything else is "MIT Expat". [LICENSE](https://github.com/chatwoot/chatwoot/blob/develop/LICENSE)
  - Maturity: 41,187 stars, v4.20.3 on 2026-12-02. [GitHub](https://github.com/chatwoot/chatwoot)
  - README: "Captain – AI Agent for Support". It supports live chat, email, Facebook, Instagram, WhatsApp, Telegram, SMS, etc., plus Dialogflow integration. [README](https://github.com/chatwoot/chatwoot)
- **Chatwoot MCP**: community servers only. The largest is fazer-ai/mcp-chatwoot (MIT, 14 stars, pushed 2026-12-08). No official server was found. [GitHub search result](https://github.com/fazer-ai/mcp-chatwoot)
- **Typebot**:
  - Licence: FSL-1.1-Apache-2.0. A "Competing Use" is offering it in a commercial product that "substitutes for the Software… or offers the same or substantially similar functionality".
  - Permitted Purposes include "internal use and access" and use "in connection with professional services that you provide to a licensee". [LICENSE](https://github.com/baptisteArno/typebot.io/blob/main/LICENSE)
  - Maturity: 10,702 stars, v3.19.1 on 2026-10-20. [GitHub](https://github.com/baptisteArno/typebot.io)
- **WAHA** (WhatsApp HTTP API, self-hosted): Apache-2.0, 8,047 stars, pushed 2026-12-02. [GitHub](https://github.com/devlikeapro/waha)
- **aldinokemal/go-whatsapp-web-multidevice**: MIT, 5,177 stars. [GitHub](https://github.com/aldinokemal/go-whatsapp-web-multidevice)
- **lharries/whatsapp-mcp**: MIT, 7,035 stars, but last pushed 2025-07-13. [GitHub](https://github.com/lharries/whatsapp-mcp)
- **Intercom Fin**, the main paid product this replaces: $0.99 per resolution. Outside Intercom's helpdesk it has a 50-outcome monthly minimum; inside Intercom, seats cost about $29–139. These are third-party figures. [tech-insider](https://tech-insider.org/ai-chatbots-for-customer-service-2026/); [getmacha](https://www.getmacha.com/blog/conversational-ai-platform)

### Inferences
- **Recommended stack:** Chatwoot (inbox) + WhatsApp Cloud API (official Meta channel) + a Dify or n8n agent as the bot, with handoff to staff.
  - Owner pain: "Customers message at 11 pm. By morning they've bought from the next shop."
  - Replaces: Intercom Fin, Wati/Interakt AI add-ons, Voiceflow.
- **Avoid unofficial WhatsApp Web bridges** (WAHA/whatsmeow-based) for client businesses because of number-ban risk; this is my judgement. The official WhatsApp Business Platform charges Meta's per-message fees.
- Malayalam text chat works acceptably with top API LLMs (Claude, GPT, Gemini). Manglish (romanised Malayalam) is common in Kerala, so test both.

### Gaps
- I did not verify whether Captain is available in the self-hosted community edition.
- I did not check the Chatwoot Agent Bot API documentation page directly.
- I did not research Meta WhatsApp per-message rates for India in Dec 2026.

## 4. Voice / phone-call AI agents, Indian telephony, and Malayalam speech

### Takeaway
Frameworks:
- **Pipecat** (BSD-2, 17.7k stars) and **LiveKit Agents** (Apache-2.0, 15.5k stars) are the mature code-level frameworks.
- **Dograh** (BSD-2, 6.4k stars, very active) is the best no-code, self-hostable "Vapi/Retell alternative". It has built-in Plivo, Vobiz, Twilio, Asterisk and other telephony integrations.
- **Bolna** (MIT, Indian, 846 stars) targets Indian voice agents. Its open-source README supports Twilio/Plivo; Exotel is listed as "coming soon".
- **Vocode** is effectively abandoned (last push Nov 2024).

Malayalam speech is the weak link:
- The best open STT, AI4Bharat **IndicConformer** (MIT), still shows about 29% Malayalam WER across benchmark datasets.
- Sarvam's Saaras v3 (API) scored about 34% and Gemini 3 Flash about 35% in one 2026 paper.
- Zero-shot Whisper on Malayalam can exceed 100% WER.
- TTS is better served: **Indic Parler-TTS** (Apache-2.0) and **IndicF5** (MIT) support Malayalam, and the Sarvam Bulbul API is cheap.

### Cited Findings
- **Pipecat**: BSD-2-Clause, 17,672 stars, v1.18.0 on 2026-12-05. [GitHub](https://github.com/pipecat-ai/pipecat)
- **LiveKit Agents**: Apache-2.0, 15,525 stars, livekit-agents@1.9.1 on 2026-12-02. [GitHub](https://github.com/livekit/agents)
- **Vocode-core**: MIT, 3,812 stars, last push 2024-11-15. Stale. [GitHub](https://github.com/vocodedev/vocode-core)
- **Dograh**:
  - BSD 2-Clause. It bills itself as "The open-source, self-hostable alternative to Vapi & Retell" and has a visual workflow builder.
  - "AI coding assistants help design and edit them through MCP".
  - One-command Docker self-host. It ships its own LLM/TTS/STT stack with auto-generated keys, or you bring your own.
  - Telephony: Twilio, Vonage, Telnyx, Plivo, Vobiz, Cloudonix, Asterisk ARI.
  - Maturity: 6,358 stars, dograh-v1.53.0 on 2026-11-30. [GitHub](https://github.com/dograh-hq/dograh)
- **Bolna**:
  - MIT, 846 stars, 0.11.80 on 2026-12-08, so it is updated very frequently.
  - The README lists telephony "Twilio, Plivo, Exotel (coming soon), Vonage (coming soon)". The Docker local setup uses Twilio or Plivo. [GitHub](https://github.com/bolna-ai/bolna)
- **AI4Bharat models (Hugging Face licence tags):**
  - indic-conformer-600m-multilingual: MIT, about 203k downloads, updated 2026-10-08. [HF](https://huggingface.co/ai4bharat/indic-conformer-600m-multilingual)
  - indic-parler-tts: Apache-2.0, about 206k downloads, Malayalam-tagged. [HF](https://huggingface.co/ai4bharat/indic-parler-tts)
  - IndicF5 (TTS): MIT. [HF](https://huggingface.co/ai4bharat/IndicF5)
  - indictrans2-en-indic-1B: MIT. [HF](https://huggingface.co/ai4bharat/indictrans2-en-indic-1B)
  - IndicTrans2 GitHub: MIT, last push 2025-10-03. [GitHub](https://github.com/AI4Bharat/IndicTrans2)
- **Indic Parler-TTS** officially supports 20 Indic languages, including Malayalam, with emotion prompts. [HF card](https://huggingface.co/ai4bharat/indic-parler-tts)
- **Sarvam open weights (HF licence tags):** sarvam-m, sarvam-30b and sarvam-105b are Apache-2.0. **sarvam-translate is GPL-3.0.** All are Malayalam-tagged. [HF sarvam-30b](https://huggingface.co/sarvamai/sarvam-30b); [HF sarvam-translate](https://huggingface.co/sarvamai/sarvam-translate)
  - Wikipedia says the 30B/105B weights were released March 2026. [Wikipedia](https://en.wikipedia.org/wiki/Sarvam_AI)
  - A third-party review states that the Saaras (STT) and Bulbul (TTS) speech models are closed and API-only. [Dograh review](https://www.dograh.com/hub/blogs/sarvam-ai-review)
- **Sarvam API pricing** (third-party trackers, which disagree; verify at sarvam.ai/api-pricing):
  - STT: about ₹0.49/min pay-as-you-go, about ₹0.38/min on the business tier. [Dograh pricing blog](https://www.dograh.com/hub/blogs/sarvam-ai-pricing)
  - TTS: Bulbul V4 Flash at ₹20 per 10,000 characters, from Sarvam's own page. [Sarvam TTS](https://www.sarvam.ai/apis/text-to-speech)
  - LLM: Sarvam-105B cut to ₹15 input / ₹60 output per 1M tokens in Oct 2026. [usagepricing](https://www.usagepricing.com/blueprint/activity/sarvam-ai-2026-10-15-sarvam-105b-price-cut)
  - Signup gives ₹100 of free credit. [usagepricing](https://www.usagepricing.com/blueprint/sarvam-ai)
- **Malayalam STT accuracy:** the SraVaani 1.0 paper (2026) gives Malayalam WER averaged over 5 datasets (9.15 h). [arXiv 2608.08235](https://arxiv.org/pdf/2608.08235)

  | Model | Malayalam WER |
  |---|---|
  | SraVaani-1.0 | 27.7% |
  | IndicConformer | 28.8% |
  | Sarvam Saaras v3 | 33.7% |
  | Gemini 3 Flash | 35.4% |

- **Whisper on Malayalam:**
  - The Vividh-ASR blog says zero-shot Whisper WER "routinely exceeds 100%" for Malayalam because of script mismatch and little training data. A fine-tuned Whisper-small did much better. [HF blog](https://huggingface.co/blog/adalat-ai/vividh-benchmark)
  - The Vistaar paper names Malayalam among the languages needing more data. [arXiv 2305.15386](https://arxiv.org/pdf/2305.15386)
  - Community fine-tunes exist, e.g. BuzzASR/malayalam, a large-v3 fine-tune. [HF](https://huggingface.co/BuzzASR/malayalam)
- **Paid comparators** (third-party figures):
  - Vapi: $0.05/min platform fee plus provider costs, about $82–129 per 1,000 minutes all-in.
  - Retell: about $0.07–0.31/min. [getmacha](https://www.getmacha.com/blog/conversational-ai-platform); [callers.ai](https://www.callers.ai/blog/best-conversational-ai-platforms/)

### Inferences
- **For a Kerala reel**, frame voice AI as a "missed-call / after-hours receptionist that answers in English + simple Malayalam and books an appointment". Do not promise fluent Malayalam phone conversations.
  - Owner pain: "I miss 30% of calls during rush hour; each missed call is a lost patient or order."
  - A roughly 29–35% word error rate on accented phone audio means booking flows need confirmation steps.
- **Practical no-GPU stack:** Dograh or Pipecat on a VPS, with:
  - telephony via Plivo, Vobiz or Exotel (Indian DID numbers),
  - Sarvam API for Malayalam STT/TTS,
  - Claude/GPT/Gemini for the brain.
  - Self-hosting IndicConformer or Parler-TTS needs a GPU for real-time latency (my inference), which conflicts with the "no GPU" constraint.
- **Licence trap:** Sarvam-Translate is GPL-3.0, unlike the Apache-2.0 Sarvam LLMs.
- **Bolna** is Indian and MIT, but its OSS README lags its hosted product (Exotel "coming soon"). Dograh lists Plivo/Vobiz today.
- India's TRAI rules on automated/promotional calls (DLT) apply to outbound calls. Inbound receptionist use is safer; this is my inference, not researched.

### Gaps
- I did not verify Exotel or Vobiz integration in Pipecat or LiveKit, or Exotel per-minute rates.
- There is no published Malayalam MOS/WER for Indic Parler-TTS output.
- Sarvam's official pricing page was not fetched; the numbers come from trackers.
- There is no head-to-head benchmark of Whisper-large-v3 vs IndicConformer on the same Malayalam set.
- I did not check Dograh's default bundled STT for Malayalam support.

## 5. OCR / document extraction (bills, invoices, prescriptions, purchase orders)

### Takeaway
- **Docling** (MIT, 72k stars, IBM-originated) and **Marker** (41k stars) convert PDFs and scans to structured text.
- **Paperless-ngx** (GPL-3.0, 49k stars) plus **paperless-ai** or **paperless-gpt** (both MIT) is a complete "scan every bill, AI tags it, search it later" archive on a small VPS using API LLMs.
- **Unstract** (AGPL-3.0) is the closest open replacement for Docparser/Nanonets-style field extraction into JSON/ERP, and it has an MCP server. It needs at least 8 GB RAM.
- **OCRmyPDF** (MPL-2.0) and **Tesseract** (Apache-2.0) are the base layer.
- Handwritten Malayalam prescriptions remain unreliable with any open OCR; a vision LLM API does better (inference).

### Cited Findings
- **Docling**: MIT, 71,670 stars, v2.157.0 on 2026-12-08. [GitHub](https://github.com/docling-project/docling)
- **Marker**: GitHub tags the repo Apache-2.0, 41,212 stars, v2.2.1 on 2026-12-07. [GitHub](https://github.com/datalab-to/marker). Historically Marker's model weights had a separate restricted licence; not re-verified, see Gaps.
- **Paperless-ngx**: GPL-3.0, 49,082 stars, v3.5.1 on 2026-11-18. [GitHub](https://github.com/paperless-ngx/paperless-ngx)
- **paperless-ai**: MIT, 6,225 stars, v4.9.3 on 2026-12-06. [GitHub](https://github.com/clusterzx/paperless-ai)
- **paperless-gpt**: MIT, 2,884 stars, v0.31.0 on 2026-10-14. [GitHub](https://github.com/icereed/paperless-gpt)
- **Paperless MCP servers** (community): nloui/paperless-mcp (258 stars, last push 2025-11) and barryw/PaperlessMCP (MIT, 63 stars, active Dec 2026). [GitHub](https://github.com/barryw/PaperlessMCP)
- **Unstract**: AGPL-3.0, 7,505 stars, v0.206.0 on 2026-12-08. The README lists an "MCP Server — Connect to AI agents (Claude, etc.)", Docker Compose, and "8 GB RAM minimum". [GitHub](https://github.com/Zipstack/unstract)
- **OCRmyPDF**: MPL-2.0, 35,527 stars, pushed 2026-12-06. [GitHub](https://github.com/ocrmypdf/OCRmyPDF)
- **Tesseract**: Apache-2.0, 77,838 stars, pushed 2026-12-08. [GitHub](https://github.com/tesseract-ocr/tesseract)

### Inferences
- **Reel pick: Paperless-ngx + paperless-gpt.**
  - Owner pain: "GST bills, supplier invoices and lab reports are in a shoebox and WhatsApp. At filing time we spend days searching."
  - Replaces: Docparser (about $39+/mo) and Nanonets (pricing not verified), plus manual data entry.
  - paperless-gpt/paperless-ai can call OpenAI, Claude, Gemini or Ollama for LLM-based OCR and tagging. That is from my prior knowledge of these projects; check their READMEs.
- **For distributors' purchase orders into ERPNext/Tally**, Unstract or Docling plus an n8n flow is the integrator play.

### Gaps
- Tesseract's Malayalam (`mal`) traineddata quality was not checked this session. It is widely known to exist in tessdata but performs poorly on low-quality phone photos; this is an unverified claim.
- I did not verify Marker's model-weights licence (historically a modified OpenRAIL with a revenue cap) or Docling's Malayalam OCR.

## 6. Meeting / call transcription and summaries (self-hosted)

### Takeaway
- **Vexa** (Apache-2.0) is a self-hosted meeting-bot and real-time transcription API for Google Meet/Teams.
- **Hyprnote** (now "anarlog", MIT, 10k stars) is a local-first desktop meeting notetaker.
- **WhisperX** (BSD-2) and **faster-whisper** (MIT) are the transcription engines.
- For Malayalam calls, use IndicConformer or the Sarvam API rather than Whisper (see §4).
- This category matters least to Kerala shops. It fits real-estate and distributor sales calls.

### Cited Findings
- **Vexa**: Apache-2.0, 3,062 stars, v0.12.28 on 2026-10-09, pushed 2026-12-01. [GitHub](https://github.com/Vexa-ai/vexa)
- **fastrepl/hyprnote** now resolves to **fastrepl/anarlog**: MIT, 10,099 stars, desktop_v2.0.11 on 2026-12-09. [GitHub](https://github.com/fastrepl/anarlog)
- **faster-whisper**: MIT, 27,351 stars, pushed 2026-11-25. [GitHub](https://github.com/SYSTRAN/faster-whisper)
- **WhisperX**: BSD-2-Clause, 26,598 stars, pushed 2026-11-21. [GitHub](https://github.com/m-bain/whisperX)
- **openai/whisper**: MIT, 114,460 stars. [GitHub](https://github.com/openai/whisper)
- **Otter.ai Pro**, the paid comparator: about $8.33/user/month billed annually for 1,200 minutes (third-party figure). [saascrmreview](https://saascrmreview.com/ai-tools-for-small-business/)

### Inferences
- Owner pain: "After a site visit or dealer call I forget what was promised." A cheaper practical route is recording calls and sending them to an n8n flow (Sarvam STT, then Claude summary, then WhatsApp to the owner) rather than running a meeting bot.
- CPU-only faster-whisper works on a VPS for English and Hindi. It is not good enough for Malayalam without a fine-tune.

### Gaps
- Anarlog's rename reason and current feature set were not read.
- I did not check whether Vexa supports Malayalam.

## 7. MCP ecosystem: letting Claude/ChatGPT operate the business software

### Takeaway
Official, built-in MCP now exists in:
- **Frappe/ERPNext**: built into Frappe Framework. The older `frappe/mcp` app is deprecated.
- **Metabase**: built-in at `/api/metabase-mcp`, on by default, "every plan".
- **Odoo 20**: released Sept 2026; edition availability is unclear.
- **n8n**: instance-level MCP.
- **Onyx** and **Unstract**: both act as MCP servers.

Community servers exist for:
- **Tally Prime** (very relevant in India; MIT, 133 stars).
- **Odoo** (mcp-server-odoo: MPL-2.0, 425 stars).
- **Nextcloud** (AGPL, 433 stars).
- **Twenty CRM**: several small MIT servers; no official one verified.
- **Chatwoot**: tiny.

AnythingLLM, LibreChat, Open WebUI, Dify and Onyx can all act as MCP clients.

### Cited Findings
- **frappe/mcp** README: "This app is deprecated. Frappe Framework now has a built-in MCP server. Use the built-in MCP server for new projects." It points to the Frappe MCP guide. The repo is MIT, 171 stars. [GitHub](https://github.com/frappe/mcp); [Frappe MCP guide](https://docs.frappe.io/framework/guides-integration/mcp)
- **Frappe_Assistant_Core** (ERPNext MCP): AGPL-3.0, 342 stars, active 2026-12-08. "Talk to your ERPNext site… lets Claude, ChatGPT… work directly with your invoices, customers, stock… inside your ERPNext permissions". 24 tools, free BYO-LLM MCP server. [GitHub](https://github.com/buildswithpaul/Frappe_Assistant_Core)
- **rakeshgangwar/erpnext-mcp-server**: MIT, 131 stars, last push 2026-04. [GitHub](https://github.com/rakeshgangwar/erpnext-mcp-server)
- **Metabase docs**:
  - The MCP server is "available on every Metabase plan" at `https://{your-metabase}/api/metabase-mcp`, on by default, with a toggle under Admin > AI > MCP.
  - Tool-access admin controls and analytics are Pro/Enterprise only.
  - Clients: Claude (Code/Desktop/web), ChatGPT, Cursor and VS Code, with inline charts via `visualize_query`.
  - Access uses OAuth scopes.
  - The docs do not state explicitly whether the OSS edition includes it. [Metabase docs](https://www.metabase.com/docs/latest/ai/mcp)
- **Odoo 20** was unveiled 24 Sept 2026 at Odoo Experience 2026. It lets you connect the database to an outside AI assistant through MCP, scoped to the connecting user's rights. Odoo 20 AI agents can create and update records, and AI features require Odoo IAP credits. The article does not say which edition. [Sonix](https://sonix.vn/en/insights/odoo-20-officially-released-whats-new/)
  - One third-party module seller claims the built-in MCP server is Enterprise-only. [thefinancestack](https://www.thefinancestack.com/ai-finance/connectors/odoo-mcp) (conflicting/unverified)
- **Community Odoo MCP**: ivnvxd/mcp-server-odoo (MPL-2.0, 425 stars, pushed 2026-12-06) and erpipe-org/mcp-odoo (MIT, 442 stars, last push 2026-08). [GitHub](https://github.com/ivnvxd/mcp-server-odoo)
- **Tally Prime MCP** (dhananjay1405/tally-mcp-server): MIT, 133 stars, pushed 2026-11-29. "Tally Prime MCP… to feed Tally Prime ERP data to popular LLM like Claude, ChatGPT". Requires Tally Prime Silver/Gold. [GitHub](https://github.com/dhananjay1405/tally-mcp-server)
- **Nextcloud MCP**: cbcoutinho/nextcloud-mcp-server, AGPL-3.0, 433 stars, pushed 2026-12-08. [GitHub](https://github.com/cbcoutinho/nextcloud-mcp-server)
- **Twenty CRM**:
  - Twenty itself is AGPL-3.0 with some enterprise-licensed files and MIT SDK packages; 62,042 stars. [LICENSE](https://github.com/twentyhq/twenty/blob/main/LICENSE)
  - MCP is community-only as far as verified: mhenry3164/twenty-crm-mcp-server (MIT, 110 stars, pushed 2026-07). [GitHub](https://github.com/mhenry3164/twenty-crm-mcp-server)
  - One blog claims a native MCP on Twenty Cloud (unverified). [folk.app](https://www.folk.app/articles/twenty-crm-mcp)
- **The official MCP servers repo** (modelcontextprotocol/servers): 92,665 stars, pushed 2026-12-08. [GitHub](https://github.com/modelcontextprotocol/servers)
- **n8n**: instance-level MCP plus czlonkowski/n8n-mcp (see §2).
- **Onyx**: MCP server (see §1).
- **Unstract**: MCP server (see §5).
- **Dograh**: MCP for designing agents (see §4).

### Inferences
- **The strongest "integrator" reel series** is "Talk to your Tally / ERPNext from Claude on your phone". Owner pain: "I want to know today's outstanding dues and low-stock items without opening the computer in the shop."
  - **Tally MCP** reaches the largest Kerala SMB install base.
  - **Frappe's built-in MCP** is the cleanest officially supported path.
  - **Metabase MCP** adds "ask your sales data a question" on top of any database.
- Community MCP servers with fewer than 200 stars should be presented as "works today, may break". Prefer official ones (Frappe, Metabase, n8n, Odoo 20) for client deployments.

### Gaps
- I did not verify whether Metabase OSS includes MCP or which Metabase version first shipped it.
- Odoo 20 MCP edition availability (Community vs Enterprise) is unresolved.
- Activepieces' MCP server status was not checked.
- Smithery/mcp.so registry listings were not browsed; the counts above are GitHub search only.
- No official Zoho Books/Zoho CRM MCP was verified.

## 8. Paid products replaced and typical cost (for "you save ₹X" hooks)

### Takeaway
Typical paid comparators cost roughly ₹1,700–2,100 per user per month (ChatGPT Business), about ₹85 per AI-resolved chat (Intercom Fin), and ₹7–10 per voice-call minute (Vapi/Retell all-in). Self-hosted equivalents cost a ₹500–2,000/month VPS plus pay-per-use API tokens. All third-party prices need vendor-page verification before going on camera.

### Cited Findings
- **ChatGPT Business**: $20/user/month annual, $25 monthly. One source says it was cut from $25 on 2026-04-02. [saascrmreview](https://saascrmreview.com/ai-tools-for-small-business/); [fast.io](https://fast.io/resources/best-ai-chatbots-for-business-2026/) (third-party)
- **Intercom Fin**: $0.99/resolution, plus helpdesk seats of about $29–139. [tech-insider](https://tech-insider.org/ai-chatbots-for-customer-service-2026/)
- **Vapi**: $0.05/min platform fee plus providers. **Retell**: about $0.07–0.31/min. [getmacha](https://www.getmacha.com/blog/conversational-ai-platform)
- **Zapier Professional**: about $19.99/month annual for 750 tasks. **Otter Pro**: about $8.33/user/month annual. [saascrmreview](https://saascrmreview.com/ai-tools-for-small-business/)
- **Sarvam API** as the Indian pay-per-use alternative: STT about ₹0.49/min, TTS about ₹2 per 1k characters (see §4).

### Inferences
- **Suggested one-tool-per-series lineup:**
  1. AnythingLLM (staff Q&A over documents).
  2. Chatwoot + Dify bot (WhatsApp/Instagram replies).
  3. n8n or Activepieces (order and lead automation).
  4. Paperless-ngx + paperless-gpt (bills archive).
  5. Dograh + Sarvam (after-hours phone receptionist, with honest Malayalam caveats).
  6. Tally/ERPNext MCP + Claude (talk to your accounts).
  7. Metabase MCP (ask your sales data).
- Avoid Flowise (archived), Botpress (no longer self-host OSS), Vocode (stale) and Khoj (slowing).
- **Licence one-liner per tool for honest captions:**
  - "MIT" (open source): AnythingLLM, LibreChat, Langflow, Docling.
  - "Open-core MIT" (core is MIT, extra features paid): Onyx, Activepieces, Chatwoot.
  - "Source-available": Open WebUI (branding clause above 50 users), Dify (no multi-tenant, keep logo), n8n (Sustainable Use, internal business use only), Typebot (FSL, no competing use).
  - "GPL/AGPL": Paperless-ngx, Unstract, Khoj, Twenty.

### Gaps
- Nanonets and Docparser pricing were not found.
- Voiceflow pricing was not researched.
- All USD figures come from third-party comparison sites, not vendor pages.
- INR conversions are my approximation at about ₹85/$.
