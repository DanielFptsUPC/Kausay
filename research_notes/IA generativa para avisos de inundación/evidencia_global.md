# Generative AI / LLMs for communicating official hazard warnings (rain, floods, river levels): global evidence, 2023-2026

Scope note: these notes are research for deciding how Kausay should or should not use GenAI. Kausay republishes SENAMHI warnings and river-station data for Piura and Tumbes, using deterministic code and no AI. Items marked **[ES]** contain Spanish-language or Latin American evidence. Unless a finding is labelled peer-reviewed, it comes from a preprint, an agency statement or press coverage. Numbers marked "(snippet)" were read from a search-result summary, not the full text, so check them before quoting.

## Q1. Proven benefits: empirical studies of LLMs rewriting, translating or generating warnings

### Takeaway
The best measured benefit is **speed in human-supervised translation**. The US National Weather Service (NWS) cut the translation time per product from up to 1 hour to 5-10 minutes, now in production in 5+ languages including Spanish. Evidence that LLM-generated or simplified warnings improve public **comprehension, trust or protective action** is essentially absent. No study I found measured end-user outcomes for LLM-rewritten warnings.

### Cited Findings
- **NWS AI translation program [ES]**: Trujillo-Falcón et al., "From Binary to Bilingual: How the NWS is Using AI to Develop a Comprehensive Translation Program". arXiv preprint, Oct 2025 (v2 Mar 2026), later published in *Artificial Intelligence for the Earth Systems* (AMS), DOI 10.1175/AIES-D-25-0102.1.
  - **Method:** NWS partners with the vendor LILT, whose process adapts neural machine translation (NMT) and LLMs to weather terminology. GIS mapping is used to pick target languages. The abstract cites "transparency, fairness, and human oversight".
  - **What the abstract does not report:** evaluation metrics, sample sizes or error analysis.
  - [arXiv abstract](https://arxiv.org/abs/2510.14369); [Illinois News Bureau, 1 Jun 2026](https://news.illinois.edu/researchers-advance-first-of-its-kind-ai-tool-for-translating-life-saving-weather-warnings-across-the-us/)
- **NWS reported results [ES]**:
  - Translation time per product fell from "up to an hour" to "5 to 7 minutes for some NWS products".
  - Reported "accuracy scores above 95%". The press release does not say how accuracy was measured.
  - More than 30 NWS offices use the system.
  - From the 2025 season, the National Hurricane Center (NHC) issued AI-translated Spanish advisories for all Atlantic and Pacific hurricanes.
  - Source: [Illinois News Bureau](https://news.illinois.edu/researchers-advance-first-of-its-kind-ai-tool-for-translating-life-saving-weather-warnings-across-the-us/)
- **NWS pilot [ES]:** Spanish forecasters cut NHC translation time from 1 hour to under 10 minutes. Results for Simplified Chinese were described as "promising". [NOAA](https://noaa.gov/node/13149); [PreventionWeb summary](https://www.preventionweb.net/news/noaa-uses-artificial-intelligence-translate-forecasts-warnings-spanish-and-chinese)
- **How NWS scores accuracy:** each output is back-translated into English by a second, untrained AI, then scored with BLEU, COMET and TER. This is automatic scoring, not a test of whether people understood the warning. [Trujillo-Falcón 2026 Natural Hazards Workshop poster](https://hazards.colorado.edu/uploads/poster_session/TrujilloFalcon_2026NHWPoster_compressed.pdf)
- **Independent check (GAO):** GAO-26-107680 confirms AI-translated forecasts and warnings in 5 languages (Spanish, Simplified Chinese, Vietnamese, French, Samoan), but not nationwide. It recommends that NWS produce an updated implementation plan. GAO looked at planning and availability, not translation quality. [GAO-26-107680](https://www.gao.gov/products/GAO-26-107680)
- **CrisiText**: Gonella, Campedelli, Menini, Guerini (FBK, Italy). arXiv, Oct 2025.
  - **Data:** 400k+ synthetic warning messages (about 100k "good", 300k "bad") across 17,771 scenarios and 13 crisis types, generated with GPT-4o-mini following FEMA-style guidelines. English only.
  - **Models:** Llama-3.1-8B fine-tuned with supervised fine-tuning (SFT) and with ORPO.
  - **Automatic scores (BERTScore):** few-shot baseline 0.675, SFT 0.757, SFT plus instructions and previous messages 0.774.
  - **Expert audit:** two experts reviewed 1,000 "good" messages. 0.5% were problematic, 3.8% needed minor post-editing (mean HTER 0.11), 5 gave wrong advice, and 19 added advice that was correct but not in the FEMA guidelines.
  - **LLM judge vs. humans:** agreement κ = 0.65.
  - **Authors' conclusion:** such models should assist human experts, not replace them.
  - [arXiv 2510.09243](https://arxiv.org/html/2510.09243v1)
- **Generating a severe-weather outlook with GPT-4V [ES]**: Lawson, Trujillo-Falcón, Schultz et al. arXiv, 2024.
  - **Result:** the AI outlook "corresponds well" with the Storm Prediction Center forecast but shows "vagueness and incorrect reasoning".
  - **Spanish hazard summaries:** they "resemble direct (not idiomatic) translations from English" and "lose critical idiomatic precision".
  - No quantitative metrics in the abstract.
  - [arXiv 2404.15166](https://arxiv.org/abs/2404.15166v2)
- **"Writing out the Storm"**: Jit, Spinney, Chandra. CHI 2024, peer-reviewed.
  - **Method:** a string-matching tool checks severe-weather messages against risk-communication best practices, plus interviews with professionals.
  - **ChatGPT-simplified message:** participants found it simpler, but still reported comprehension problems. Some felt the simplification was counterproductive (from a search summary).
  - [ACM DOI](https://doi.org/10.1145/3613904.3641926); [PDF](https://www.cs.columbia.edu/~chilton/web/my_publications/Jit_WritingOutStorm_CHI2024.pdf)
- **ChatGPT as a source of protective-action advice:** a 2023 study (arXiv 2304.06124) in which emergency-management professionals rated ChatGPT's flood and hurricane protective-action answers highly for accuracy and completeness. These are expert perception ratings, not measured error rates (snippet). [arXiv 2304.06124](https://arxiv.org/pdf/2304.06124)
- **Generating WEA/EAS alerts:** "Harnessing AI in Aiding with Emergency Alerts and Warnings" trained a model on FEMA and FCC guidance to draft Wireless Emergency Alert (WEA) and Emergency Alert System (EAS) messages, and claims they were clear and actionable. Not peer-reviewed in a venue I could confirm; no numbers found. [ResearchGate](https://www.researchgate.net/publication/387222008_Harnessing_AI_in_Aiding_with_Emergency_Alerts_and_Warnings)

### Inferences
- The only benefit with operational evidence is **translator productivity** under expert supervision. It is relevant only if Kausay needs languages other than Spanish. Quechua and other Peruvian languages are a possible future need, but no evaluated system covers them for warnings.
- "Plain-language rewriting" by LLMs has no positive end-user evidence for weather warnings. The only user-facing result (CHI 2024) is mixed or negative.

### Gaps
- I found no RCT or survey experiment measuring comprehension, trust or protective action for LLM-rewritten vs. official warning text.
- The NWS "95% accuracy" metric is not described in the press release, and the published paper's human-evaluation details were not visible in the abstract. The social-science evaluation of public response (Callesano) has no published results yet.
- I found no study on rewriting CAP (Common Alerting Protocol) messages with LLMs.

## Q2. Documented failures and risks: hallucination, errors in translation and summaries, chatbot incidents

### Takeaway
The risks are well documented and they match exactly what Kausay must avoid: **altered urgency or severity**, **reversed or garbled instructions**, **confident wrong answers**, and **fabricated content in automatic summaries**. Errors are worse in low-resource languages, and benchmark scores do not predict performance on emergency text.

### Cited Findings
- **Urgency distortion in translation [ES]**: Ticona & Anastasopoulos, "LLM-Powered Automatic Translation and Urgency in Crisis Scenarios". ISCRAM 2026 / arXiv 2602.13452.
  - **Data and systems:** TICO-19, about 70k sentences across about 30 languages; 100 curated urgency scenarios. Systems: NLLB-200, Aya-101, Llama-3.2, X-ALMA.
  - **Translation quality:** mean English-to-target spBLEU was 32.40 (NLLB) vs. 7.42 (Llama3.2-1B).
  - **Human ratings after translation:** 66.7% of "Very Low" scenarios were rated "Low". One "Critical" scenario became "Not Urgent".
  - **LLM urgency labels:** 51.5% of "Medium" scenarios became "High" after translation. One scenario was labelled "Not Urgent" in Chinese, "High" in English and "**Critical" in Latin American Spanish**.
  - **Reliability across languages:** only 14 of 32 languages reached at least 80% classification rate.
  - **Authors' recommendations:** off-the-shelf LLMs are unsuitable for automated triage; evaluate on local language varieties first.
  - [arXiv 2602.13452](https://arxiv.org/html/2602.13452v1); [ISCRAM](https://ojs.iscram.org/index.php/Proceedings/article/view/304)
- **Machine translation of emergency alerts [ES]**: Wilson, Bansal, Lewis (University of Washington). LT4CPR 2026 workshop / arXiv 2610.32842, Oct 2026.
  - **Benchmark:** chrF++ on TICO-19 for Microsoft, Google, GPT-5.4-mini, Gemini and Claude across 24 languages, including Latin American Spanish. The "news and announcements" subset is the closest proxy for alerts, and it scored up to about 13 points lower than overall. Example: Microsoft Hindi 65.62 overall vs. 52.46 on that subset.
  - **No consistent winner:** the best system changed by subset.
  - **Errors cited:**
    - A fluent back-translation that reversed a fire-safety instruction.
    - "Shelter" translated as a noun instead of an imperative.
    - A Critical gas-leak alert downgraded to Low (Marathi) and Not Urgent (Amharic).
  - **Practitioner survey:** 25 alert practitioners, not representative.
    - How translation is done: 55% human only, 27% mixed, 18% automated only.
    - Tools: 90% of tool users use Google Translate; 30% use ChatGPT.
    - Evaluation: only 10% have a formal process, 30% have none.
  - [arXiv 2610.32842](https://arxiv.org/html/2610.32842)
- **LLM accuracy on climate hazards**: Nature *Communications Earth & Environment*, 2024. GPT-4 answers compared with IPCC data. Flood accuracy was about 0.74-0.82 (snippet). The authors say this is not enough to conclude the tool is reliable, and that **false negatives are the more dangerous error** here. [Nature s43247-024-01392-w](https://www.nature.com/articles/s43247-024-01392-w)
- **Chatbot-written disaster-preparedness text**: 2025 study comparing ChatGPT-3.5, Copilot and Gemini on nuclear-disaster prevention material. 48 sentences (5.9%) contained outright errors (snippet). [Radioprotection 2025](https://www.radioprotection.org/articles/radiopro/full_html/2025/03/radiopro240085/radiopro240085.html)
- **Adjacent example (disaster triage)**: GPT-4 applying the START triage protocol to simulated patients was 63.9% accurate, with 32.9% overtriage and 3.1% undertriage (snippet). This is a protocol-application task, not warning communication. [PMC11474136](https://pmc.ncbi.nlm.nih.gov/articles/PMC11474136/)
- **Confident wrong answers**: in the Tow Center study (news attribution, not weather), chatbots rarely admitted uncertainty and gave wrong answers with unwarranted confidence. [Daily Star summary](https://www.thedailystar.net/tech-startup/news/over-60-ai-chatbot-responses-are-wrong-study-finds-3850331)
- **Vulnerable users get worse answers**: an MIT study (Feb 2026) found AI chatbots give less accurate information to vulnerable users. Title-level only; not read in full. [MIT News](https://news.mit.edu/2026/study-ai-chatbots-provide-less-accurate-information-vulnerable-users-0219)
- **Incident: Grok and the Texas floods (July 2025)**:
  - When asked whether cuts at NOAA and NWS caused flood deaths, Grok answered "Yes" and cited funding and staffing cuts.
  - Fact-checkers disputed this. NWS issued flash-flood watches and warnings hours ahead, and Daniel Swain called the claim that NWS failed to foresee the event "simply not true".
  - Grok also correctly debunked cloud-seeding conspiracy theories.
  - Lesson: general chatbots answer causal and accountability questions about disasters with confident, contested claims.
  - [NewsGuard](https://www.newsguardrealitycheck.com/p/no-federal-staffing-cuts-not-responsible); [AOL/AP: "AI chatbots aren't helping"](https://www.aol.com/news/misinformation-already-problem-during-natural-100000326.html); [NPR](https://www.npr.org/2025/07/13/nx-s1-5465092/cloud-seeding-conspiracy-theory)
- **Incident: Apple Intelligence notification summaries (Dec 2024 - Jan 2025)**:
  - On-device LLM summaries of push notifications produced false headlines, including a BBC alert falsely saying a suspect had shot himself, and a darts final "won" before it was played.
  - Errors appeared especially when several notifications were merged into one summary.
  - Apple paused summaries for news apps in iOS 18.3, then marked AI summaries in italics and added an error disclaimer.
  - This is the clearest documented case of **LLM summarization of authoritative short alerts fabricating facts at scale**.
  - [TechCrunch, 16 Jan 2025](https://techcrunch.com/2025/01/16/apple-pauses-ai-notification-summaries-for-news-after-generating-false-alerts); [RNZ](https://www.rnz.co.nz/news/top/539230/apple-pulls-ai-generated-news-notifications-after-generating-fake-headlines)
- **Historical precedent for translation risk [ES]**: in the 1987 Saragosa (Texas) tornado, 151 of 183 residents were injured or killed. A literal Spanish translation failed because "warning" has no direct Spanish equivalent. [Illinois News Bureau](https://news.illinois.edu/researchers-advance-first-of-its-kind-ai-tool-for-translating-life-saving-weather-warnings-across-the-us/)

### Inferences
- Kausay's core value is that the warning level is official and unaltered. Any LLM step that rewrites, summarizes or merges warning text puts that at risk; Ticona 2026 and Apple 2025 are direct evidence of how it fails.
- Severity drift is shown even in Latin American Spanish (Ticona 2026), so "Spanish is high-resource, so it is safe" does not hold for urgency-laden text.
- The Apple failure mode (merging several items into one summary) maps onto a tempting Kausay feature: an AI summary of several districts and warnings. That feature carries the highest risk.

### Gaps
- I found no measured hallucination rate specifically for LLM rewriting of river-level or rain-warning bulletins.
- I found no documented incident in Peru or Latin America of AI giving wrong emergency information. Absence of evidence, not evidence of absence.
- I did not find the full NewsGuard or other audits of how chatbots answered weather-emergency queries in 2025-2026.

## Q3. What WMO, UNDRR, IFRC, NOAA/NWS and GAO recommend (2023-2026)

### Takeaway
No agency has issued a dedicated GenAI warning-communication guideline that I could find. The consistent message from WMO, UNDRR and the AI-for-EW4All group: AI **complements, does not replace**; National Meteorological and Hydrological Services remain the **authoritative source**; **human oversight for life-safety decisions**; **rigorous verification before operational use**; multilingual and accessibility uses are the named opportunity; co-design with communities; design for low connectivity.

### Cited Findings
- **WMO Executive Council, June 2025**: created a Joint Advisory Group on AI. The resolution stresses scientific and ethical standards and keeps NMHSs as the authoritative source of public warnings. [WMO: action plan on AI](https://wmo.int/media/news/wmo-faces-future-action-plan-artificial-intelligence)
- **WMO Extraordinary Congress, Oct 2025**: endorsed AI for forecasts and warnings, saying AI must "complement, not replace" established methods, and local high-impact capability must be "tested and demonstrated" for operational use. It also called for ethical frameworks for responsible AI use. [WMO Congress news](https://wmo.int/news/media-centre/world-meteorological-congress-endorses-actions-promote-ai-forecasts-and-warnings)
- **WMO AI theme page (EW4All Pillar 3)**: AI can support warning dissemination and communication, including multilingual or more accessible warnings. Rigorous verification is essential before operational use. [WMO AI theme](https://wmo.int/themes/artificial-intelligence)
- **AI for EW4All report (UNDRR, WMO, ITU, IFRC; 2025-2026)**: assesses AI across the four early-warning pillars.
  - Calls for national focal points, human oversight for life-safety decisions and clear accountability.
  - For communication, human oversight, authoritative messaging and consistency across channels "remain essential".
  - Recommends co-designing tools with affected communities, and multilingual, low-connectivity design.
  - Warns that automation must not reinforce existing inequities.
  - [UNDRR: Leveraging AI to enhance MHEWS](https://www.undrr.org/quick/103229); [PreventionWeb summary](https://www.preventionweb.net/quick/105392)
- **UNDRR commentary**: human oversight and validation of AI-driven alerts are needed to maintain trust. It also warns that warning receivers and local actors are left behind if tools are not co-designed. [UNDRR news](https://www.undrr.org/news/we-can-and-must-harness-power-ai-tackle-complexity-disaster-risk); [PreventionWeb: 5 ways AI can strengthen early warning](https://www.preventionweb.net/news/5-ways-ai-can-strengthen-early-warning-systems)
- **GAO on NWS AI translation (2026)**: recommends an updated implementation plan, i.e. governance and planning before scale-up. [GAO-26-107680](https://www.gao.gov/products/GAO-26-107680)
- **Practitioner recommendations from alert-translation research**: Wilson et al. 2026 — see Q5 for the full list. [arXiv 2610.32842](https://arxiv.org/html/2610.32842)

### Inferences
- The guidance supports Kausay's current stance: Kausay is a republisher, not the authority, so GenAI must never sit between SENAMHI's level and the user. The guidance-endorsed opportunity is accessibility and multilingual delivery, verified before use.

### Gaps
- I found no FEMA/IPAWS or NWS policy document specifically governing GenAI in public warning text. I found no IFRC-only GenAI guidance. I did not check SENAMHI, INDECI or Peruvian government positions on AI.
- I could not read the full AI-for-EW4All report, so the specific recommendations above are taken from UNDRR and PreventionWeb summaries.

## Q4. Deployments outside Latin America worth studying

### Takeaway
The large deployments use **AI for forecasting**, as with Google Flood Hub, or **supervised AI translation**, as with NWS. None of the documented flagship systems I found lets a GenAI model freely write the public warning text. Gemini's documented role in floods is upstream data mining, not alert writing.

### Cited Findings
- **NWS / NHC AI-translated products [ES]**: production since the 2025 hurricane season; Spanish plus 4 more languages; experimental site weather.gov/translate. See Q1. [Illinois News Bureau](https://news.illinois.edu/researchers-advance-first-of-its-kind-ai-tool-for-translating-life-saving-weather-warnings-across-the-us/); [GAO](https://www.gao.gov/products/GAO-26-107680)
- **Google Flood Hub** (AI hydrology model, not GenAI text):
  - **Reach:** reported coverage varies by source, e.g. 150+ countries and 700M people, or "more than 2 billion". Alerts reach people through Search, Maps and Flood Hub, up to 7 days ahead.
  - **Impact:** the clearest impact claim is from Bihar, India, where alerted communities reportedly had 30% lower post-flood medical costs. This is reported by Google; I did not see the primary study.
  - [Google blog: crisis resilience](https://blog.google/innovation-and-ai/technology/research/technology-global-crisis-resilience/); [Google Research: flash-flood forecasting](https://research.google/blog/protecting-cities-with-ai-driven-flash-flood-forecasting/); [PreventionWeb](https://www.preventionweb.net/quick/96851)
- **Google Groundsource (Gemini)**: Gemini extracted 2.6M+ historical flood events in 150+ countries from news reports to build training data. GenAI is used for data, not public messaging. [Google Research blog](https://research.google/blog/introducing-groundsource-turning-news-reports-into-data-with-gemini/)

### Inferences
- The copyable pattern is "AI behind a human or official gate". Kausay already gets its forecast from SENAMHI, so the transferable piece is the NWS translation workflow, and only if a non-Spanish audience exists.

### Gaps
- I did not find evaluated sources on: India or Bangladesh LLM voice alerts; African WhatsApp warning bots using LLMs; Gemini or ChatGPT built-in weather-assistant accuracy audits. These were not covered within the search budget. Treat them as unverified.
- I found no measured cost per message for LLM-generated warnings.

## Q5. Design patterns and guardrails; fit for Kausay

### Takeaway
The evidence converges on:
- **Template-first, with the official level and facts as fixed fields.** The LLM, if used at all, works only on non-critical wording, or offline, on templates a human approves in advance.
- **Pre-translated or pre-approved templates with placeholders** instead of live generation.
- **Simplify first, then translate**, as separate steps.
- **Mark uncertain output and refuse when unsure.**
- **Round-trip or cross-tool checks** when no human reviewer is available.
- **Per-language, per-domain evaluation**, because general benchmarks mislead.
- **Human-in-the-loop** for anything life-safety.

### Cited Findings
- **Wilson et al. 2026 recommendations** [arXiv 2610.32842](https://arxiv.org/html/2610.32842):
  - Keep humans in the loop.
  - **Prepare translated templates in advance with untranslated placeholders** for event details.
  - Simplify before translating, as a separate step.
  - Do not use LLMs for poorly supported languages.
  - An "[UNCERTAIN]"-marking prompt reduces but does not eliminate hallucination.
  - Keep place names in the original language.
  - Use MQM error categories to find major errors.
  - Use round-trip translation or a two-tool cross-check when formal evaluation is not feasible.
  - Evaluate per language and domain.
- **Ticona & Anastasopoulos 2026** [arXiv 2602.13452](https://arxiv.org/html/2602.13452v1):
  - Evaluate on local language varieties.
  - Use only human translation for low-performing languages.
  - Avoid off-the-shelf LLMs for triage.
  - Beware cascading errors when translating through English.
- **CrisiText 2025** [arXiv 2510.09243](https://arxiv.org/html/2510.09243v1):
  - Fine-tuning on guideline-conformant examples beats zero- and few-shot prompting.
  - Zero-shot output was short, incomplete or panic-inducing; few-shot sometimes described the wrong event.
  - The model should be a drafting aid for experts.
- **Apple incident 2025** [TechCrunch](https://techcrunch.com/2025/01/16/apple-pauses-ai-notification-summaries-for-news-after-generating-false-alerts):
  - Do not merge multiple authoritative items into one generated summary.
  - Visibly mark AI text (Apple added italics and a disclaimer).
  - Make it possible to switch AI text off.
- **WMO and UNDRR**: verify before operational use; human oversight; consistency across channels; co-design; low-connectivity, multilingual design. [WMO AI theme](https://wmo.int/themes/artificial-intelligence); [UNDRR](https://www.undrr.org/quick/103229)
- **NWS** [poster](https://hazards.colorado.edu/uploads/poster_session/TrujilloFalcon_2026NHWPoster_compressed.pdf); [arXiv](https://arxiv.org/abs/2510.14369):
  - Domain adaptation for weather terminology.
  - Automatic back-translation scoring with BLEU, COMET and TER.
  - GIS-driven choice of target languages.
  - Stated "human oversight".

### Inferences
**Low-risk GenAI uses that fit Kausay.** All of them are offline or at design time, keep the official level and numbers as deterministic fields, and have a human approve the output before it ships:
1. **Design-time drafting of fixed message templates** for each warning level, river status and channel (page, plain-text bulletin, widget, SMS-length). The LLM proposes wording, a human edits and freezes it in the repo, and runtime fills placeholders deterministically. The model never runs in production. This matches "pre-approved templates with placeholders" (Wilson 2026).
2. **Offline translation of those frozen templates**, for example into Quechua or English, only with native-speaker review and round-trip checks. Place names stay as-is. Per the evidence, do not trust LLMs for Quechua without human review.
3. **Readability and consistency linting at build time.** An LLM or a classic readability metric flags long sentences or jargon in Kausay-authored helper text, never in SENAMHI's official text, similar to the CHI 2024 best-practice checker. The output is advice to a developer, not published text.
4. **Developer tooling.** For example, generating test fixtures or checking that the official level in JSON, CSV, bulletin and widget agrees. Output is checked by deterministic tests.
5. **Optional, clearly labelled glossary or FAQ answers drawn from a fixed, human-written knowledge base** (retrieval only, with citations). For example, "what does nivel naranja mean?". It must refuse questions about current conditions and point to the official data. Even this needs evaluation before launch, and it is the riskiest item on this list.

**Uses to avoid:**
1. Any runtime LLM rewriting, summarizing or "simplifying" SENAMHI warning text or level. Severity drift is documented, including in Latin American Spanish (Ticona 2026), and fabricated summaries are documented (Apple 2025).
2. An AI-generated multi-district or multi-warning digest that merges several official items into one generated text (the Apple failure mode).
3. A free-form public chatbot answering "is my district in danger now?" or "will the river overflow?". Chatbots show confident errors, false negatives and contested causal claims (Grok 2025; Nature 2024).
4. Live machine translation of warnings into low-resource languages, including Quechua, without human review (Wilson 2026; Ticona 2026).
5. An LLM inferring the warning level, impacts or protective actions not stated by SENAMHI. CrisiText found models adding advice that was not in the source guidelines.
6. Personalized AI-generated alerts. They are not studied; CrisiText explicitly excluded personalization.

### Gaps
- I found no cost-per-message data and no evaluations of LLM voice alerts for low-literacy users.
- I found no Peruvian or Andean-language evaluations (Quechua, Aymara). The only Latin American evidence is Latin American Spanish in Ticona 2026 and Wilson 2026, and the Spanish findings from NWS.
- I found no study testing "retrieval with citations plus refusal" chatbots specifically on hazard warnings.
