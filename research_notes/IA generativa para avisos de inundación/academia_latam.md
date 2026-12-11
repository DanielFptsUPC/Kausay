# Academic studies from Latin America on generative AI / LLMs for disseminating hydro-meteorological early warnings

Scope note: about 20 searches and fetches (Spanish, Portuguese, English) on 2026-12-10. Coverage is thin. The field is very young in Latin America. I found only **3 peer-reviewed LatAm studies that actually use an LLM for warnings or warning assistance** (Ecuador 2026, Brazil 2025, Peru 2025 seismic) and **1 Peruvian non-LLM WhatsApp alert chatbot about the Piura River**, from the same group as the Peruvian LLM paper. Everything else below is adjacent, non-LatAm, or not peer-reviewed, and is labelled as such. I did not search Google Scholar, IEEE Xplore, SciELO, Redalyc, ALICIA or BDTD directly. Results came from general web search, so peer-reviewed items hidden behind those indexes may be missing.

## Q1. Which Latin American universities or research groups have published on LLMs/GenAI for disaster risk communication, early warnings, flood alerts or hydro-meteorological information? (includes the dense study list)

### Takeaway
One cluster is clearly active in Peru: a northern-Peru group led by Oscar Peña-Cáceres (UCV Piura, with UNP, UNTumbes, U. de Guayaquil and U. de València). They published a WhatsApp flood-alert chatbot for the Piura River in 2024, then an LLM-generated seismic warning study in 2025. Outside Peru, the only directly relevant peer-reviewed LLM work I found is from Universidad Técnica de Manabí (Ecuador; LLM data-to-text weather alerts, 2026) and UTFPR (Brazil; Llama-based flood assistance chatbot, 2025). I found no publications from PUCP, UNI, UDEP, UNMSM, UTEC or UPC on LLMs for warnings.

### Cited Findings

**S1. "Generación automática de alertas climáticas mediante modelos de lenguaje grande (LLMs)". Ecuador, 2026. Most directly relevant.**
- Authors: José Tuárez Bravo (Maestría en Ciencia de Datos, Facultad de Posgrado) and Gabriel Cotera Ramírez (Facultad de Ciencias Informáticas), Universidad Técnica de Manabí, Portoviejo, Ecuador. *Dominio de las Ciencias* 12(3), Jul–Sep 2026, pp. 3735–3756. DOI 10.23857/dc.v12i3.5017 — [Dominio de las Ciencias](https://dominiodelasciencias.com/ojs/index.php/es/article/view/5017)
- Problem: turning raw meteorological observations into natural-language alerts (data-to-text). — [same](https://dominiodelasciencias.com/ojs/index.php/es/article/view/5017)
- Technique and models: GPT-4o-mini, LLaMA 3.1-8B and Qwen 2.5-7B, with 3 prompting strategies × 2 context variants in a fractional factorial design. — [same](https://dominiodelasciencias.com/ojs/index.php/es/article/view/5017)
- Data: 25 meteorological cases from the university's own Meteonet station in Portoviejo. The abstract does not mention INAMHI. — [same](https://dominiodelasciencias.com/ojs/index.php/es/article/view/5017)
- Evaluation: compared against reference alerts written by 2 meteorologists, using ROUGE-L, BERTScore and numerical factual consistency. — [same](https://dominiodelasciencias.com/ojs/index.php/es/article/view/5017)
- Results: no model wins on every dimension. GPT-4o-mini is best on semantic similarity, Qwen 2.5-7B on numerical fidelity and LLaMA 3.1-8B on latency. **There was a systematic conservative bias: no model assigned NARANJA (orange) when the experts did.** I did not see the per-metric numbers; they are in the PDF only. — [same](https://dominiodelasciencias.com/ojs/index.php/es/article/view/5017)
- Code/data: not stated on the landing page. Limitations: small sample (25 cases), one station, no user comprehension test. (Inferred from the design described.)
- Caution: the journal page footer carried unrelated spam links, which is a signal about the venue's quality. The journal is a Spanish-language OA journal, not indexed in top-tier databases as far as I know (unverified).

**S2. "Chatbot Baseado em LLM para Assistência em Situações de Alagamento". Brazil, 2025.**
- Authors: Eduardo A. Reolon, Ricardo Lüders, Luiz Gomes-Jr., UTFPR (Universidade Tecnológica Federal do Paraná). 20th Escola Regional de Banco de Dados (ERBD), Florianópolis, SBC, 2025, pp. 90–99. DOI 10.5753/erbd.2025.6862 — [SBC OpenLib](https://sol.sbc.org.br/index.php/erbd/article/view/35408)
- Problem: give people in flood-prone urban areas personalised real-time advice (move safely, stay home, seek shelter). — [same](https://sol.sbc.org.br/index.php/erbd/article/view/35408)
- Technique: an LLM agent that combines weather forecasts, geospatial data and urban infrastructure data. The references cite Ollama Llama 3.2 (1B/3B) and LangChain, which suggests a local small-model stack. The abstract does not confirm the model. — [same](https://sol.sbc.org.br/index.php/erbd/article/view/35408)
- Evaluation: questionnaire with emergency scenarios. The authors report "positive performance" but give no sample size and no numbers on the landing page. — [same](https://sol.sbc.org.br/index.php/erbd/article/view/35408)
- Code: not stated. City: not stated in the abstract.

**S3. "LLMs in the Generation of Seismic Alert Communiqués". Peru, 2025. Seismic, not hydro, but the same group and region as Kausay.**
- Authors: Oscar Peña-Cáceres (UCV, Peru / U. de València), Henry Silva-Marchan (UN Tumbes), Rudy Espinoza-Nima and Manuel More-More (UN Piura), Mariela Chauca-Claros (U. de València), Jorge Yánez-Palacios (U. de Guayaquil). *Qubahan Academic Journal* 5(2), 2025, pp. 339–363. DOI 10.48161/qaj.v5n2a1400 — [Qubahan](https://journal.qubahan.com/index.php/qaj/article/view/1400)
- Problem: generate seismic warnings tailored to different geographic areas of a Peruvian locality. Technique: an LLM (ChatGPT per the keywords; version not given). — [same](https://journal.qubahan.com/index.php/qaj/article/view/1400)
- Evaluation: controlled setting, 47 participants "of diverse ethnographic backgrounds", questionnaire. **Results: 76% easy to understand, 81% useful, 71% acceptable quality.** — [same](https://journal.qubahan.com/index.php/qaj/article/view/1400)
- Code: not mentioned. Limitations: controlled setting only, no accuracy or hallucination audit reported, no comparison against official human-written warnings (per the abstract).

**S4. "WhatsApp: An Autonomous Alert System for Emergencies and Disasters". Peru, 2024. Flood alerts for the Piura River. Not an LLM.**
- Authors: Oscar Peña Cáceres, Elmer Chunga Zapata, Henry Silva Marchan, Rudy Espinoza-Nima et al. (UCV Piura, UN Tumbes, UN Piura, UPAO, U. de Guayaquil, U. de València; author list extracted from a garbled PDF, approximate). 22nd LACCEI Multi-Conference, San José, Costa Rica, 2024. DOI 10.18687/LACCEI2024.1.1.1587 — [LACCEI PDF](https://proceedings.laccei.org/index.php/laccei/article/download/6253/6137/9681)
- Problem: inform residents about rising levels of the Piura River. Reference event: the overflow of March 2017. — [same](https://proceedings.laccei.org/index.php/laccei/article/download/6253/6137/9681)
- Tech: conversational agent on WhatsApp + ManyChat + Google Sheets/Apps Script + PHP. The visible text mentions no ML or LLM, so it appears to be rule or flow based. — [same](https://proceedings.laccei.org/index.php/laccei/article/download/6253/6137/9681)
- Evaluation: questionnaire with 35 citizens of Piura and Castilla. **94.28% satisfied; 91.42% highlighted clarity and accessibility.** — [same](https://proceedings.laccei.org/index.php/laccei/article/download/6253/6137/9681)
- Code: not stated. Data source: "technical-scientific entities". The visible text does not explicitly name SENAMHI. The authors propose adding SMS as future work.

**S5. UCV research project: "Solución integral de Chatbot para la gestión eficiente de incidencias y respuesta ante emergencias o desastres". Peru, project record, not a paper.**
- A Universidad César Vallejo CRIS project record for a WhatsApp chatbot linking local authorities and residents in Piura during emergencies. I could not verify dates, status, PIs or whether it uses an LLM; the page returned 403. — [UCV CRIS](https://cris.ucv.edu.pe/en/projects/soluci%C3%B3n-integral-de-chatbot-para-la-gesti%C3%B3n-eficiente-de-inciden/) (summary via search snippet only)

**Adjacent LatAm items (not GenAI, or not peer-reviewed)**
- Thesis, Universidad Nacional de Tumbes: "Determinación de umbrales de alerta ante inundaciones en costa norte peruana a partir de simulaciones hidrológicas de escala nacional, 1981-2023". It uses SENAMHI's PISCO_HyD_ARNOVIC daily flows for 352 river reaches in Tumbes, Piura and Lambayeque (POT vs AM thresholds), validated against SENAMHI products. **No GenAI**, but it is directly relevant as a source of per-reach thresholds in Kausay's region. — [Repositorio UNTumbes](https://repositorio.untumbes.edu.pe/items/f8c8260b-5b8a-43b8-8a0e-38d0f9890b4f)
- Springer chapter "Artificial Intelligence for Predicting Climate and Natural Disasters in Peru" (2025): about AI for prediction (floods, droughts, El Niño), not GenAI communication. — [Springer](https://link.springer.com/chapter/10.1007/978-981-97-3859-5_17)
- GitHub student/academic projects, Brazil, **not peer-reviewed, not verified beyond search snippets**:
  - "Alerta inteligente" (Itabuna-BA, Rio Cachoeira). Gemini 2.5 Flash writes a plain-language alert when predicted risk is medium or high, RAG over 24 guidance documents in MongoDB Atlas vector search, and **a validator checks that the numbers in the generated text match the model's computed values**. It carries a disclaimer that it does not replace Defesa Civil (199). — [GitHub Marcos-Vinny](https://github.com/Marcos-Vinny/Alerta-inteligente-) / [GitHub DiegoZarpok](https://github.com/DiegoZarpok/alerta-inteligente)
  - "Radar de Enchentes POA" (Porto Alegre). Geospatial ML + RAG restricted to official Defesa Civil and Ministério da Saúde guidance, with source citations. — [GitHub Vitorkp](https://github.com/Vitorkp/Radar-de-Enchentes-Poa)
- Cemaden FloodcastingXAI (Brazil, 2026) is explainable ML for flash-flood nowcasting (1–4 h lead time), **not an LLM**. News source only. — [Mixvale](https://www.mixvale.com.br/2026/11/13/ia-do-cemaden-antecipa-alertas-de-enchentes-em-ate-4-horas-para-a-defesa-civil/)

**Non-LatAm but directly reusable (clearly labelled NON-LATAM)**
- NON-LATAM, Germany: Karimanzira, Rauschenbach, Ritzau, Hellmund (Fraunhofer IOSB), "Improved Flood Management and Risk Communication Through Large Language Models", *Algorithms* 18(11):713, 2025. DOI 10.3390/a18110713 — [MDPI](https://www.mdpi.com/1999-4893/18/11/713)
  - RAG + Neo4j flood knowledge graph + hydrological and hydraulic models. Case study in Baden-Württemberg. Baseline: GPT-4 zero-shot. — [MDPI](https://www.mdpi.com/1999-4893/18/11/713)
  - Evaluation: 120 operational queries (including public warnings) scored by 3 experts on a 5-point rubric (Cohen's κ = 0.82). **Reported hallucination rate down 78.6%** and factual inconsistency down more than 75% vs a text-only LLM. Expert validation adds 90–120 s latency per critical output. Data proprietary; no code. Internal inconsistency: KGE is reported as both 0.87 and 0.78. — [MDPI](https://www.mdpi.com/1999-4893/18/11/713)
- NON-LATAM, USA: Trujillo-Falcon et al. (NOAA National Weather Service, with LILT), "From Binary to Bilingual: How the National Weather Service is Using AI to Develop a Comprehensive Translation Program", arXiv 2510.14369, 2025. LLM-adapted NMT trained on weather terminology translates warnings into Spanish, Simplified Chinese, Vietnamese and others, with human oversight. The abstract gives no quantitative metrics. — [arXiv](https://arxiv.org/abs/2510.14369)
- NON-LATAM: Belu Ticona and Antonis Anastasopoulos, "LLM-Powered Automatic Translation and Urgency in Crisis Scenarios", arXiv 2602.13452, ISCRAM 2026. LLM urgency classification of identical crisis scenarios "varies widely across languages", sometimes from Not Urgent to Critical, and translation degrades for low-resource languages. Humans stay consistent. — [arXiv](https://arxiv.org/abs/2602.13452). A search-engine summary claimed Spanish showed "extreme inter-model inconsistency", but the abstract I fetched does not mention Spanish, so that claim is **unverified**.

### Inferences
- The only Peruvian group publishing in this niche is in Piura and Tumbes, the same region as Kausay. It is a natural academic partner or comparator, and its work is not open source as far as visible.
- LatAm work is mostly prototype-level, with questionnaire satisfaction metrics. None of it measures warning accuracy against official SENAMHI, INAMHI or Cemaden levels with real users.

### Gaps
- I did not query Google Scholar, IEEE Xplore (INTERCON, LACCI), SciELO, Redalyc, La Referencia or BDTD directly. Peer-reviewed items indexed only there may exist.
- I found no output from PUCP, UNI, UDEP, UNMSM, UTEC or UPC, or from Colombia, Mexico, Chile or Argentina, on LLMs for hydro-met warnings. This is absence of evidence from web search, not proof of absence.
- Exact numeric metrics for S1 and S2 are in their PDFs, which I did not read.

## Q2. Are there theses in institutional repositories on chatbots or GenAI for weather/flood warnings, El Niño costero, or SENAMHI data?

### Takeaway
I found no thesis (pregrado or posgrado) in Peruvian or Brazilian repositories that applies chatbots or GenAI to flood, rain, huaico or El Niño warnings. Repository hits for "chatbot" are about customer service, education and help desks. The closest Peruvian items are a UNTumbes hydrology thesis on SENAMHI-based flood thresholds (no AI) and a UCV project record.

### Cited Findings
- RENATI/ALICIA chatbot theses found are unrelated: RAG help-desk chatbot at a services company (RENATI record), chatbot usability at a Lima financial entity (2025), and chatbots in PUCP education. — [RENATI RAG chatbot](https://renati.sunedu.gob.pe/item/019ed849-879d-7eaf-aaa0-af44dc31edea); [ALICIA financial chatbot](https://alicia.concytec.gob.pe/vufind/Record/AUTO_d6ff4bba3bf4bd51a1097e00aa4e951d/Details); [PUCP education chatbot](https://tesis.pucp.edu.pe/repositorio/handle/20.500.12404/20996)
- UNTumbes thesis on SENAMHI-based flood alert thresholds for the northern coast (no GenAI). — [Repositorio UNTumbes](https://repositorio.untumbes.edu.pe/items/f8c8260b-5b8a-43b8-8a0e-38d0f9890b4f)
- Brazil: an IFSC dissertation (Chronocast, Random Forest) evaluated Defesa Civil alert effectiveness in Santa Catarina and reports **30.54% average assertiveness of issued alerts**. No LLM, but useful evidence that official alerts themselves have accuracy problems. — [Repositorio IFSC](https://repositorio.ifsc.edu.br/items/5f0a7f05-8828-4450-991d-19a174df1248)
- SBC/SEMISH paper on landslide time series from Defesa Civil records (Jaboatão dos Guararapes) to reduce false alarms. No LLM. — [SBC SEMISH](https://sol.sbc.org.br/index.php/semish/article/download/36818/36604/)

### Inferences
- The thesis gap is an opportunity. A UNP, UDEP or UNTumbes thesis evaluating LLM-rewritten SENAMHI warnings per district would be novel in Peru.

### Gaps
- I did not search pirhua.udep.edu.pe, repositorio.unp.edu.pe, repositorio.uni.edu.pe or BDTD with their native search engines. Theses from late 2026 may not be indexed yet.

## Q3. Any studies on generating warnings in indigenous languages (Quechua, Aymara, Guaraní) or plain language / easy-read with LLMs?

### Takeaway
I found no study generating disaster or weather warnings in Quechua, Aymara or Guaraní with LLMs. The building blocks exist separately: a Quechua→English LLM translator (non-LatAm authors) and a Spanish plain-language and easy-read LLM shared task (Spain). Neither is about warnings.

### Cited Findings
- QueEn (University of Georgia, USA; NON-LATAM), arXiv 2412.05184: RAG + LoRA for **Quechua→English**, BLEU 17.6 vs 1.5 for GPT-4o and LLaMA 405B baselines. The direction is the reverse of what warnings need, and the content is not about emergencies. — [arXiv](https://arxiv.org/abs/2412.05184)
- CLEARS @ IberLEF 2025 (Spain; NON-LATAM, but in Spanish): shared task on LLM rewriting of Spanish texts into plain language and easy-to-read, scored with semantic similarity + the Fernández-Huerta readability index. — [CLEARS overview](http://journal.sepln.org/sepln/ojs/ojs/index.php/pln/article/download/6762/4134)
  - CardiffNLP found Gemma-3 best at format adherence and language accuracy, especially when prompted directly in Spanish. — [CardiffNLP paper](https://arxiv.org/pdf/2508.03240)
  - HULAT-UC3M reported that the trade-off between readability and fidelity remained challenging. — [HULAT-UC3M paper](https://ceur-ws.org/Vol-4098/CLEARS_paper6.pdf)
- NWS LLM-assisted translation of warnings into Spanish (USA; NON-LATAM). — [arXiv 2510.14369](https://arxiv.org/abs/2510.14369)
- Crisis translation shifts perceived urgency across languages and degrades in low-resource languages (relevant to Quechua). — [arXiv 2602.13452](https://arxiv.org/abs/2602.13452)

### Inferences
- LLM output in Quechua for life-safety messages is high risk: low-resource translation quality plus urgency distortion. The safer path is fixed, human-translated Quechua templates per warning level, with the LLM never generating Quechua freely.

### Gaps
- I found no LatAm evaluation of LLM easy-read rewriting of official warnings, and no Aymara or Guaraní warning work.

## Q4. What evaluation results exist (comprehension, accuracy, hallucination rates, user trust)?

### Takeaway
LatAm evidence is limited to small satisfaction questionnaires (35–47 people) and one automatic-metric study with 25 cases. The most important finding for Kausay is S1's: **LLMs systematically under-assigned the orange alert level**, which is a safety-critical failure. Hallucination numbers come only from non-LatAm work: −78.6% with RAG + knowledge graph vs a plain LLM.

### Cited Findings
- Comprehension and usefulness (Peru, seismic, LLM): 76% easy to understand, 81% useful, 71% acceptable quality, n=47. — [Qubahan](https://journal.qubahan.com/index.php/qaj/article/view/1400)
- Satisfaction (Peru, Piura River, non-LLM chatbot): 94.28% satisfied, 91.42% clarity and accessibility, n=35. — [LACCEI 2024](https://proceedings.laccei.org/index.php/laccei/article/download/6253/6137/9681)
- Accuracy (Ecuador, LLM data-to-text): no model dominates. Qwen 2.5-7B was best at numerical fidelity, and all models missed NARANJA when experts assigned it. — [Dominio de las Ciencias](https://dominiodelasciencias.com/ojs/index.php/es/article/view/5017)
- Brazil LLM flood chatbot: "positive" questionnaire results, no numbers on the landing page. — [SBC ERBD 2025](https://sol.sbc.org.br/index.php/erbd/article/view/35408)
- Hallucination (NON-LATAM, Germany): −78.6% hallucination, more than 75% less factual inconsistency with RAG + KG vs GPT-4 zero-shot; κ=0.82 among 3 experts. — [MDPI Algorithms](https://www.mdpi.com/1999-4893/18/11/713)
- Trust and urgency (NON-LATAM): LLM urgency judgments vary across languages from Not Urgent to Critical for the same scenario. — [arXiv 2602.13452](https://arxiv.org/abs/2602.13452)

### Inferences: which ideas Kausay can replicate or improve
- **Kausay already avoids the core failure.** Kausay computes the warning level deterministically from SENAMHI's API. S1 shows that letting an LLM decide the level leads to under-warning (orange missed). Rule: the level and all numbers must never come from the LLM.
- **Replicable, low cost, zero dependencies:** an optional build-time step can rewrite the existing plain-text bulletin per district into plain Spanish. A post-generation validator rejects any output whose level, district, dates or numbers (mm, m³/s) differ from the deterministic data, using the same pattern as the Itabuna project's number validator. On failure, Kausay falls back to the current template text. This works offline with templates, and an LLM can be called only in the release script (scripts/release-edition.mjs), not at runtime.
- **Better than an LLM for indigenous languages:** pre-translated Quechua templates per level and per action, reviewed by native speakers, filled with district name and level. No LLM generation in Quechua.
- **Improve on the LatAm literature:** run a small comprehension test (n≈30–50, like S3 and S4) in Piura and Tumbes comparing the original SENAMHI wording vs the Kausay template vs the LLM plain-language version. Measure correct recall of level, river and action, not just satisfaction. No LatAm study I found measures this.
- **Partnership:** the UCV/UNP/UNTumbes group (Peña-Cáceres et al.) already works on Piura River WhatsApp alerts and LLM warnings. Kausay's public JSON/CSV could feed their WhatsApp bot. The UNTumbes thresholds thesis could inform per-reach river thresholds.
- **Skip for now:** RAG chatbots (S2, MDPI) need runtime LLM hosting, contradict the zero-dependency design, and add latency and hallucination risk for little gain over a static per-district page.

### Gaps
- I found no LatAm study measuring hallucination rates, user trust over time, or behavioural response (evacuation) to LLM-written hydro-met warnings.
- I found no evaluation of LLM rewriting of SENAMHI warnings specifically.
