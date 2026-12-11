# Institutional and government GenAI initiatives for weather, rain, flood and river warnings in Latin America

Research date: 2026-12-10. Scope: public and multilateral initiatives in LatAm, 2023-2026. Every claim has a link. Anything I could not verify is marked "UNVERIFIED" or listed under Gaps.

Overall finding: I found only one public, verifiable case of a national hydromet service putting a GenAI-style conversational assistant in front of citizens for official warnings: SENAMHI's "Cielo" (Peru). Brazil's and Mexico's large systems are cell broadcast, SMS or WhatsApp menu bots, with no generative component. The multilateral and Big Tech work (Google Flood Hub, CONAGUA-Google) applies AI to forecasting, not to generating warning text.

## 1. SENAMHI's "Cielo" assistant (Peru)

### Takeaway
Cielo is a chat assistant on SENAMHI's Observatorio Nacional del Tiempo, Agua y Clima (observatorio.senamhi.gob.pe), and reportedly also in the SENAMHI app. It answers questions about weather, climate, warnings and water (rivers) for any district in Peru. Press describe it as AI that accepts text or voice. SENAMHI discloses no vendor, model, launch date or usage figures.

### Cited Findings
- The public page calls Cielo "asistente virtual del SENAMHI" and says it helps with "el tiempo, el clima, los avisos y el agua de cualquier distrito del Perú". The chat opens by asking the user's name, with a "Continuar sin nombre" option, so a name is optional. — [Asistente Cielo, SENAMHI](https://observatorio.senamhi.gob.pe/asistente-cielo)
- Official disclaimer on the page: "Cielo responde con datos oficiales del SENAMHI y puede equivocarse. Ante una emergencia, sigue los avisos oficiales." — [Asistente Cielo, SENAMHI](https://observatorio.senamhi.gob.pe/asistente-cielo)
- The page names no AI, LLM, vendor or model and mentions no voice. The interface comes in six languages (es, en, fr, zh, de, pt-BR). The home page greeting reads "¡Hola! Soy CIELO Tu asistente virtual del Tiempo, Clima y Agua". The page shows SENAMHI and MINAM logos. — [Asistente Cielo](https://observatorio.senamhi.gob.pe/asistente-cielo); [Observatorio home](https://observatorio.senamhi.gob.pe/)
- RPP (updated 2026-10-28; embedded images dated 2026-10-27) calls Cielo an "asistente virtual con inteligencia artificial". The article says it appears as a floating chat on the website and in the mobile app, and accepts "preguntas escritas u orales". Example uses: the daily rain forecast for a district, active huaico (debris-flow) alerts in a province, current river flow. It "returns a summary immediately". The article names no vendor or model and gives no launch date. — [RPP](https://rpp.pe/peru/actualidad/como-usar-el-observatorio-del-senamhi-para-consultar-alertas-en-tiempo-real-noticia-1714782)
- RPP also reports that SENAMHI head Grinia Ávalos described the Observatorio as offering temperature and rain reports, color-coded warnings (yellow, orange, red), a satellite viewer, radar, river flows, agricultural risk, and forest fire and drought information. She also said: "Lo mejor que se puede hacer para los tomadores de decisiones es consultar las fuentes oficiales". — [RPP](https://rpp.pe/peru/actualidad/como-usar-el-observatorio-del-senamhi-para-consultar-alertas-en-tiempo-real-noticia-1714782) (republished by [GeniosTV](https://geniostv.pe/noticias/actualidad/conoce-como-usar-el-observatorio-del-senamhi-enterate-de-las-alertas-y-emergencias-en-tiempo-real-desde-la-web-o-tu-celular))
- The companion app "SENAMHI PERÚ Móvil" (Android and iOS) uses GPS to show a 3-day district forecast, pushes alerts for extreme rain, frost and cold spells, and can read content aloud. — [RPP](https://rpp.pe/peru/actualidad/como-usar-el-observatorio-del-senamhi-para-consultar-alertas-en-tiempo-real-noticia-1714782)
- UNVERIFIED: a search-engine summary says a MINAM news release on the SENAMHI app mentions "mecanismos de inteligencia artificial" for weather queries. The gob.pe page returned HTTP 418 to my fetch, so I could not read the text or the date. — [MINAM news 1277561](https://www.gob.pe/institucion/minam/noticias/1277561-minam-y-senamhi-lanzan-aplicativo-movil-para-que-la-poblacion-acceda-con-inmediatez-a-pronosticos-del-tiempo-y-clima)
- Other SENAMHI and Peru AI work is forecasting, not GenAI dissemination. Examples: AI models for storm nowcasting at Huascarán National Park (Meteo-Huascarán), and an IGP-SENAMHI project combining weather radar, AI and hydraulic modeling for flood warnings (PROCIENCIA-funded). — [Andina](https://andina.pe/agencia/noticia-senamhi-usara-inteligencia-artificial-para-monitorear-tiempo-y-clima-el-huascaran-990032.aspx); [IGP on gob.pe](https://www.gob.pe/institucion/igp/noticias/1426173-igp-fortalece-la-gestion-del-riesgo-de-desastres-con-tecnologia-que-mejora-el-monitoreo-de-lluvias-e-inundaciones)

### Inferences
- "Responds with official data and may be wrong", together with free-text and voice input and "summaries", strongly suggests an LLM over SENAMHI data (retrieval or tool calls). This is an inference: SENAMHI has not confirmed it.
- Cielo covers the same content as Kausay (district warnings plus rivers), but only for people who reach observatorio.senamhi.gob.pe or install the app. That fits the reach problem observed on 2026-12-10.
- Cielo appears to have launched in 2026, around the October 2026 press coverage. The exact date is not confirmed.

### Gaps
- Launch date, vendor or model, hosting, whether it calls live warning and river APIs or uses scraped text, usage numbers, any evaluation: none found in any official source.
- No reports of errors or hallucinations, and no criticism, found (the only caveat is SENAMHI's own disclaimer).
- Whether Cielo is offered on WhatsApp, Telegram or any channel beyond the web and app: not found.
- Whether Cielo's code or prompts are open: no evidence that they are.

## 2. Other Peruvian public initiatives (INDECI, COEN/COER Piura, CENEPRED, GORE Piura, PCM/SGD, MINAM)

### Takeaway
I found no GenAI component in any other Peruvian warning channel. SISMATE (cell broadcast, run by INDECI with MTC) is the main mass channel. In May 2026 it was hit by unauthorized access that sent a false earthquake alert.

### Cited Findings
- Official documents describe a "Plataforma Inteligente de Alertas (PIA)", the system where INDECI writes messages and defines alert areas. "Inteligente" is the platform's name and does not indicate AI. — [El Peruano legal norm](https://busquedas.elperuano.pe/dispositivo/NL/1992554-1)
- May 2026: the Ministry of Justice opened an investigation after a false SISMATE message, attributed to INDECI's COEN, warned of a large earthquake. Press report that MTC confirmed "unauthorized access". — [La República](https://larepublica.pe/sociedad/2026/05/21/ministerio-de-justicia-inicia-investigacion-tras-reporte-de-hackeo-al-sismate-y-falsa-alerta-de-terremoto-de-87-en-peru-1988868); [Peru Retail](https://www.peru-retail.com/reportan-presunto-hackeo-al-sismate-el-grupo-defaceperu-habria-vulnerado-la-plataforma/)
- INDECI has clarified that SISMATE does not warn of earthquakes before they happen. — [América TV](https://www.americatv.com.pe/noticias/amp/actualidad/indeci-aclara-que-sismate-no-alerta-temprana-sismos-n488234)
- Context for the Kausay area: PAHO reported record rain of 143 mm in 24 h in Piura city on 2026-11-29. Above-normal flows are expected in Jan-Feb 2027 for the Tumbes, Chira and Piura rivers. — [PAHO, 30 Nov 2026](https://www.paho.org/es/monitoreo-amenazas-naturales/monitoreo-amenazas-naturales-30-noviembre-2026)

### Inferences
- The Peruvian state's mass channel (SISMATE) is push-only, with no conversation and no per-district lookup. Cielo is pull-only and lives on one site. Nothing connects them.

### Gaps
- No search results on GenAI chatbots from INDECI, CENEPRED, COER Piura, Gobierno Regional Piura, PCM/Secretaría de Gobierno Digital (GOB.PE) or MINAM for warnings. Absence of evidence, not proof of absence.
- Did not check whether gob.pe has a general GenAI assistant that answers weather questions.

## 3. Other LatAm met/hydro services and civil protection agencies

### Takeaway
No national met service or civil protection agency outside Peru shows a verifiable GenAI chatbot for official warnings. The big systems (Brazil's Defesa Civil Alerta, Mexico's planned cell alerts, Chile's SAE) are broadcast channels. Brazil's WhatsApp channel (2022) is a rule-based menu bot.

### Cited Findings
- Brazil, WhatsApp: since 2022 Defesa Civil has sent disaster alerts through an official WhatsApp account, built with Robbu (a licensed WhatsApp provider). Its chatbot has "análise de inteligência" to recognize some user terms. — [TI Inside, 2022-11-14](https://tiinside.com.br/14/11/2022/brasil-sera-o-primeiro-pais-do-mundo-a-enviar-alertas-de-desastres-da-defesa-civil-pelo-whatsapp/); [Tecnoblog](https://tecnoblog.net/noticias/2022/06/29/whatsapp-sera-usado-por-defesa-civil-para-enviar-alertas-de-desastres/). The bot registers postal codes (CEPs) and offers safety tips and emergency numbers. — [Canaltech](https://canaltech.com.br/governo/como-se-cadastrar-e-receber-informacoes-da-defesa-civil-na-sua-regiao/)
- Brazil, Defesa Civil Alerta (mobile broadcast, launched December 2024): 2,103 alerts by 2026-03-30, including 924 heavy rain, 370 storm, 203 flooding and 195 landslide alerts. No registration needed. SMS, pay TV, WhatsApp, Telegram and Google Public Alerts complement it. No AI mentioned. — [Agência Gov, 2026-03-30](https://agenciagov.ebc.com.br/noticias/202603/desde-que-foi-criado-em-2024-defesa-civil-alerta-enviou-2-1-mil-alertas-sobre-riscos-como-tempestades-e-deslizamentos)
- Brazil, known problem: on 2025-10-25 the national alert platform (IDAP) went temporarily offline, which also took down WhatsApp delivery. — [Agência Gov, 2025-10](https://agenciagov.ebc.com.br/noticias/202510/alertas-da-defesa-civil-nacional-estao-temporariamente-fora-do-ar)
- Brazil, generative media: Defesa Civil of Espírito Santo used AI-generated animations, joining a social-media trend, for rain awareness posts. This is awareness content, not a warning channel. — [Folha Vitória](https://www.folhavitoria.com.br/cotidiano/defesa-civil-do-es-entra-na-trend-das-animacoes-por-ia-para-alertar-sobre-chuvas/) (headline-level only; I did not read the full article)
- Brazil, scams: Rio Grande do Sul warns that WhatsApp messages in Defesa Civil's name asking for personal data or payment are fake. This is a risk for any chatbot-based warning channel. — [Gov. RS](https://www.estado.rs.gov.br/e-fake-que-a-defesa-civil-do-estado-entra-em-contato-via-whatsapp-para-solicitar-informacoes-a-populacao)
- Mexico: Conagua/SMN signed a 4-year technical cooperation agreement with Google to evaluate AI forecasting tools, with early access to Google models. Mexico keeps ownership of its data. Reported on 2026-09-29: the release "no describe cambios en los canales empleados para distribuir las alertas a la población". No GenAI dissemination. — [TeleSemana](https://www.telesemana.com/blog/2026/09/29/google-firmo-un-convenio-con-mexico-para-reforzar-las-alertas-meteorologicas-tempranas/); [Mexico Business News](https://mexicobusiness.news/tech/news/conagua-google-sign-agreement-enhance-flood-forecasting)
- Mexico: the Coordinación Nacional de Protección Civil is preparing mobile alerts for hurricanes, heavy rain and tsunamis, planned for the 2027 season, with a first test at the 2027-03-19 national drill. No AI component reported. — [El Financiero, 2026-07-09](https://www.elfinanciero.com.mx/nacional/2026/07/09/pc-prepara-alerta-por-lluvias-y-huracanes-para-celular-cuando-estara-lista/); [N+](https://www.nmas.com.mx/clima/nueva-alerta-celulares-mexico-huracanes-lluvias-tsunami-erupcion-volcanica-emergencias/)
- Colombia: the "Melisa" chatbot (Alliance Bioversity-CIAT, a CGIAR research center, not a government agency) delivers agroclimatic forecasts from AClimate Colombia over WhatsApp, Facebook and Telegram. It is a farming advisory tool, not an official warning service, and I could not confirm whether it is generative. — [Alliance Bioversity-CIAT](https://alliancebioversityciat.org/tools-innovations/melisa-chatbot); [CGIAR](https://cgiar.org/news-events/news/melisa-chatbot-the-oracle-for-colombian-farmers-2)
- Chile: the Sistema de Alerta de Emergencia (SAE) is cell-based and multi-hazard. GSMA cites it as a regional model. No AI. — [GSMA](https://www.gsma.com/solutions-and-impact/connectivity-for-good/mobile-for-development/blog/early-warning-systems-in-latin-america/)
- Ecuador: in early 2026, during red alerts for rain and floods in six provinces (SGR), press pointed citizens to Google Flood Hub, a Google tool, not a state assistant. — [Primicias](https://www.primicias.ec/ciencia-tecnologia/google-flood-hub-ecuador-inundaciones-lluvias-116837/)

### Inferences
- "WhatsApp chatbot" in LatAm government warnings today means a rule-based menu (Brazil). Answering in free text, grounded in official data per locality, is new ground, and SENAMHI's Cielo is the only official example I found.

### Gaps
- IDEAM/UNGRD (Colombia), INMET/CEMADEN (Brazil), DMC/SENAPRED (Chile), SMN/INA (Argentina), INAMHI/SNGR (Ecuador), INUMET (Uruguay): no GenAI assistant for warnings found in my searches. I did not search each agency's site individually, so a quiet launch could have been missed.
- Brazil SMS 40199 subscriber numbers: not retrieved.

## 4. Multilateral and Big Tech programs (EW4All, UNDRR, CAF, IDB, World Bank, Google, Microsoft)

### Takeaway
I found no multilateral program in LatAm using GenAI to disseminate warnings. EW4All work in the region (with GSMA) focuses on cell broadcast and SMS. Google's role is AI flood forecasting (Flood Hub) and forecasting agreements (Conagua). The academic literature flags GenAI dissemination as underexplored and risky.

### Cited Findings
- GSMA works under the EW4All dissemination pillar (EW4All launched by the UN Secretary-General in 2022). It stresses mobile operators and cell broadcast for LatAm. No GenAI mentioned. — [GSMA](https://www.gsma.com/solutions-and-impact/connectivity-for-good/mobile-for-development/programme/mobile-for-humanitarian-innovation/early-warning-systems-in-latin-america/)
- A peer-reviewed review on AI for early warning systems says AI's role across the four EW4All pillars "remains underexplored". It flags limited internet access and warnings not adapted to local languages and cultures as risks. — [PMC12637242](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC12637242/)
- An arXiv paper on a GenAI "reliability layer" for disaster resilience argues that dissemination alone rarely produces protective action, so content must be specific and credible. — [arXiv 2601.18308](https://arxiv.org/pdf/2601.18308)
- IDB technical cooperation RG-T4762, "Supporting the Advancement of AI in Latin America and the Caribbean", is indexed by an early-warning tracker. I could not read the PDF body to confirm any warning-dissemination component. — [EWS data, IADB-RG-T4762](https://ewsdata.rightsindevelopment.org/projects/IADB-RG-T4762/pdf)
- Google Flood Hub: in 2023 Google announced expansion to 80 countries, including Chile, Argentina and Mexico. — [T13, 2023-06-02](https://www.t13.cl/noticia/tendencias/google-alertara-ia-sobre-posibles-inundaciones-chile-como-funciona-2-6-2023). Peruvian press at the time asked when Peru would be added. — [Infomercado](https://infomercado.pe/google-usara-ia-para-pronosticar-inundaciones-en-argentina-chile-y-mexico-cuando-en-peru-flood-hub-04062023-ja). Flood Hub forecasts riverine floods up to 7 days ahead. — [Primicias](https://www.primicias.ec/ciencia-tecnologia/google-flood-hub-ecuador-inundaciones-lluvias-116837/)
- Chilean press reported Google's AI flagging flood zones during a frontal system. — [Chilevisión](https://www.chilevision.cl/noticias/alerta-climatica/ia-de-google-alerta-zonas-desbordes-inundaciones-lluvias-sistema-frontal/)

### Inferences
- Flood Hub is predictive AI, not GenAI, and it is not an official warning. For Piura and Tumbes it would at best be a second opinion next to SENAMHI.

### Gaps
- Whether Flood Hub currently covers the Piura, Chira or Tumbes basins: not confirmed by any source. Check sites.research.google/floods directly.
- WMO, UNDRR, CAF, World Bank and Microsoft: no LatAm GenAI warning-dissemination project found. I did not read WMO EW4All country reports for Peru.

## 5. Gaps Kausay could fill and possible partnerships

### Takeaway
SENAMHI already covers "ask about your district" (Cielo), and the state covers mass push (SISMATE, cell broadcast). What is missing is reach and openness: putting the official per-district level where people already are, in a verifiable, deterministic form that others can reuse. GenAI should not be the core of that.

### Cited Findings
- Cielo states that it "puede equivocarse" (may be wrong). — [Asistente Cielo](https://observatorio.senamhi.gob.pe/asistente-cielo). Brazil's WhatsApp channel shows the scam risk of chat-based warning channels. — [Gov. RS](https://www.estado.rs.gov.br/e-fake-que-a-defesa-civil-do-estado-entra-em-contato-via-whatsapp-para-solicitar-informacoes-a-populacao). Brazil's IDAP outage shows the single-point-of-failure risk. — [Agência Gov](https://agenciagov.ebc.com.br/noticias/202510/alertas-da-defesa-civil-nacional-estao-temporariamente-fora-do-ar). Peru's SISMATE false alert shows the integrity risk. — [La República](https://larepublica.pe/sociedad/2026/05/21/ministerio-de-justicia-inicia-investigacion-tras-reporte-de-hackeo-al-sismate-y-falsa-alerta-de-terremoto-de-87-en-peru-1988868)

### Inferences (recommendations, not sourced facts)
- Kausay should not try to beat Cielo as a chatbot. Its advantage is deterministic, rule-computed per-district levels with open JSON/CSV, a plain-text bulletin and an embeddable widget. A GenAI assistant (Cielo or any other) could cite these instead of paraphrasing.
- Reach gaps Kausay can fill: (a) shareable static pages and plain-text bulletins that search engines index and that work on WhatsApp and local radio; (b) a widget for municipal and regional sites (GORE Piura, municipalities, COER); (c) a stable per-district URL and open data, which neither Cielo nor SISMATE provides.
- If GenAI is added, keep it to a narrow, checkable job: rewriting the official bulletin into plain language or Quechua or other languages, or into a voice script for radio, always alongside the original text and a link to SENAMHI. Never let it generate the warning level itself.
- Possible partners: SENAMHI Dirección Zonal Piura/Tumbes (link back to Cielo and the Observatorio, or ask them to link to Kausay's open data); COER Piura and municipalities (widget embedding); community radio (bulletin text); GSMA/EW4All Peru for the dissemination pillar.

### Gaps
- No evidence that SENAMHI exposes Cielo through an API or welcomes third-party reuse.
- No usage data for Cielo, the Observatorio or the SENAMHI app with which to size the reach gap.
