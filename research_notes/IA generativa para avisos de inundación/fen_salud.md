# Salud pública tras lluvias e inundaciones del FEN en Piura/Tumbes, y soluciones de IA generativa (LLM) que la atienden

Fecha de corte: 2026-12-10. Alcance: dengue (principal), leptospirosis, EDA, agua; catálogo de IA generativa con prioridad en América Latina. No se re-investiga la difusión de alertas. Revisión del panorama, no consejo médico.

Nota de método: datosabiertos.gob.pe no resolvió (DNS) y gob.pe devolvió HTTP 418 al intento de lectura directa, así que algunas cifras oficiales se tomaron de fragmentos de búsqueda de esos documentos o de los README de repos que los consumen. Se marca cuando es así.

## 1. Necesidades de salud documentadas en Piura/Tumbes durante el FEN 2017 y 2023 (y 2024–2026)

### Takeaway
El dengue es la necesidad dominante y la más medible: el brote de Piura en 2023 superó al de 2017 (unos 72 mil casos y 134 muertes hasta la SE 31, frente a 53 muertes en 2017). Leptospirosis, EDA e IRA aparecen en ambos eventos, pero con datos más dispersos. En 2026 el dengue y la leptospirosis vuelven a subir con lluvias.

### Cited Findings
**FEN costero 2017**
- La OPS documentó la emergencia del Niño Costero 2017 en Perú. Apoyó con agua, saneamiento y control vectorial, e instaló 21 tanques de agua en Piura. El MINSA declaró emergencia sanitaria en varios departamentos, Piura entre ellos — [OPS Perú](https://www.paho.org/es/peru/emergencia-por-impacto-fenomeno-nino-costero-peru-2017); [PDF OPS](https://www.paho.org/sites/default/files/noticias-web-peru-2017-emergencia-nino-costero.pdf)
- Según el informe de la OPS (fragmento de búsqueda), en la región Piura se confirmaron 6.270 casos de dengue sobre un total de 32.630, y el 87 % de los casos notificados se concentraba en 8 distritos. La frase es ambigua: el total podría ser nacional — [PDF OPS](https://www.paho.org/sites/default/files/noticias-web-peru-2017-emergencia-nino-costero.pdf)
- En abril de 2017, la DIRESA Piura reportaba 812 casos de dengue confirmados, 4.379 probables, 8 muertes, unos 3.000 casos de EDA y unos 29.000 de IRA. Fuente: documento de impacto de inundaciones de la Mesa de Concertación, con base en el Informe de Emergencia 481 del COEN-INDECI — [MCLCP Piura, abr-2017](https://www.mesadeconcertacion.org.pe/sites/default/files/archivos/2017/documentos/04/mclcppiura-impacto_de_inundacionesde_abril_2017.pdf)
- La Red Asistencial Piura de EsSalud describió el brote de 2017 con un aumento de más del 300 % respecto al periodo previo — [EsSalud, repositorio](https://repositorio.essalud.gob.pe/bitstream/handle/20.500.12959/3864/Perfil%20cl%C3%ADnico,%20epidemiol%C3%B3gico%20del%20brote%20epid%C3%A9mico%20de%20dengue.pdf?sequence=1&isAllowed=y)
- La epidemia de dengue de 2017 en Piura dejó 53 fallecidos (dato de prensa) — [Infobae, 2-jun-2023](https://www.infobae.com/peru/2023/06/02/crisis-por-dengue-en-piura-casos-se-disparan-y-muertes-siguen-en-aumento-ante-inaccion-del-minsa-en-la-region/)
- Leptospirosis tras el Niño Costero: la OPS reportó 308 casos a nivel nacional hasta mayo de 2017. Existen estudios específicos sobre leptospirosis y coinfecciones en el norte — [OPS](https://www.paho.org/es/peru/emergencia-por-impacto-fenomeno-nino-costero-peru-2017); [Rev Peru Med Exp Salud Publica (SciELO)](http://www.scielo.org.pe/pdf/rins/v36n1/a24v36n1.pdf); [Leptospirosis después del "Niño Costero" (ResearchGate)](https://www.researchgate.net/publication/320665557_Leptospirosis_despues_del_Nino_Costero_una_vision_actual_del_norte_peruano)

**FEN costero 2023 (con el ciclón Yaku en marzo)**
- El INS alertó sobre dengue ligado a las lluvias del ciclón Yaku — [INS](https://www.gob.pe/institucion/ins/noticias/726720-especialista-del-ins-alerta-sobre-presencia-de-casos-de-dengue-ante-la-llegada-de-las-lluvias-por-el-ciclon-yaku); [Alerta epidemiológica AE 007-2023](https://app.inr.gob.pe:444/media/html/transparencia/Epidemiologia/alertas%20epidemiologicas/2023/AE007_2023.pdf)
- Cronología en Piura: unos 6.000 casos a fines de marzo ([La República, 31-mar](https://larepublica.pe/sociedad/2023/03/31/piura-lambayeque-fallecidos-y-aumento-de-casos-de-dengue-en-piura-y-lambayeque-lrnd-617055)); 21.253 casos y 12 muertes a mediados de mayo ([La República, 12-may](https://larepublica.pe/sociedad/2023/05/12/dengue-en-peru-en-vivo-ultimas-noticias-emergencia-sanitaria-en-piura-lima-y-otras-regiones-por-incremento-de-casos-y-muertes-minsa-588660)), con hospitales colapsados ([Infobae, 15-may](https://www.infobae.com/peru/2023/05/15/dengue-en-piura-hospitales-colapsados-aumento-de-fallecidos-minsa-evalua-vacunas/)); 34.252 casos y 49 muertes al 31 de mayo ([Defensoría NP 355-2023](https://www.defensoria.gob.pe/wp-content/uploads/2023/06/NP-355-2023.pdf)); 41.575 casos y 74 muertes al 12 de junio según el MINSA ([Mongabay](https://es.mongabay.com/2023/06/dengue-en-peru-casos-y-fallecidos-durante-el-brote/)); 42.415 casos y 82 muertes en junio ([El Búho](https://elbuho.pe/2023/06/dengue-continua-imparable-en-piura-82-fallecidos-y-mas-de-42-mil-casos/)). La sala de la DIRESA daba cifras algo distintas en las mismas fechas (75 muertes y 41.847 casos), así que las fuentes no coinciden por día.
- Cifra más cercana a un cierre: un comunicado de la DIRESA Piura de 2025 indica 71.928 casos hasta la SE 31 de 2023 y 134 defunciones en el mismo periodo (tomado de un fragmento de búsqueda; la página devolvió HTTP 418) — [DIRESA Piura, gob.pe](https://www.gob.pe/institucion/regionpiura-diresa/noticias/1224346-piura-mantiene-cero-muertes-por-dengue-y-reduce-casos-en-mas-del-97-en-2025)
- Nacional 2023: 256.641 casos y 444 fallecidos según el CDC-MINSA, citado por Wikipedia, que también recoge otra cifra del MINSA de 228.387 confirmados y 435 fallecidos. Fuente secundaria, con cifras en conflicto — [Wikipedia](https://es.wikipedia.org/wiki/Epidemia_de_dengue_de_2023_en_Per%C3%BA)
- Tumbes 2023: primer fallecido en junio con 1.978 casos (583 confirmados y 1.395 probables) ([Andina](https://andina.pe/agencia/noticia-region-tumbes-reporta-primer-fallecido-dengue-lo-va-2023-942838.aspx)); 2.579 casos a la SE 23 ([Andina](https://andina.pe/agencia/noticia-dengue-tumbes-reportan-2579-casos-hasta-semana-epidemiologica-23-943730.aspx)); 3.308 a la SE 24, con alerta por aumento del serotipo DENV-2 ([Andina](https://andina.pe/agencia/noticia-tumbes-alerta-incremento-casos-dengue-mas-agresivo-945644.aspx)). Las brigadas intervinieron más de 7.000 viviendas ([Andina](https://andina.pe/agencia/noticia-tumbes-brigadas-ejecutan-megacampana-contra-dengue-e-intervienen-mas-7000-casas-943677.aspx))

**2024–2026**
- Piura 2024 (salas de la DIRESA, por fragmentos de búsqueda): 26.987 casos a la SE 20 ([sala diaria SE20-2024](https://cdn.www.gob.pe/uploads/document/file/6372642/5590673-sala-diaria-dengue-semana-20-2024-piura-17-05-2024.pdf)) y 34.183 casos a la SE 40, concentrados en Pariñas y Paita (fragmento de búsqueda; documento SE40 no abierto). La DIRESA publicó salas diarias en PDF durante todo el brote, por ejemplo [SE10](https://cdn.www.gob.pe/uploads/document/file/6021795/5332779-sala-diaria-dengue-semana-10-2024-piura-10-03-2024.pdf) y [SE15](https://cdn.www.gob.pe/uploads/document/file/6200610/5466618-sala_diaria_den_se15_2024-piura_15abr.pdf)
- 2025: la DIRESA Piura reportó cero muertes y 1.615 casos hasta la SE 31, una caída de más del 97 % frente a 2023 (fragmento de búsqueda) — [DIRESA Piura](https://www.gob.pe/institucion/regionpiura-diresa/noticias/1224346-piura-mantiene-cero-muertes-por-dengue-y-reduce-casos-en-mas-del-97-en-2025)
- 2026 (prensa que cita al MINSA): hasta la SE 42, el dengue nacional sube 153 % y la leptospirosis 85,5 % frente a 2025. En la temporada de lluvias, Piura registró 517 casos de leptospirosis hasta la SE 18 (+134 % frente a 2025) — [Macronorte, 5-nov-2026](https://macronorte.pe/2026/11/05/el-nino-aumentan-los-casos-de-dengue-y-leptospirosis-y-crece-el-riesgo-para-la-salud-publica/)

### Inferences
- La secuencia típica es lluvias intensas (feb–abr), luego criaderos y agua almacenada, luego un pico de dengue con desfase de semanas (may–jun en 2023). Por eso un aviso de lluvia de Kausay puede anticipar la ventana de riesgo vectorial, aunque no la predice por sí mismo.
- En 2023, el colapso hospitalario y las muertes por consulta tardía apuntan a dos necesidades de comunicación: signos de alarma y a dónde acudir. Son las mismas que atacan los chatbots del catálogo.
- La leptospirosis (inundación y contacto con agua contaminada) y las EDA (agua segura) son necesidades reales, pero con datos públicos mucho más pobres que el dengue.

### Gaps
- No se obtuvo el cierre anual oficial 2023 de Piura ni de Tumbes (casos y muertes totales del año). Solo cifras parciales o al corte de la SE 31.
- Faltan cifras distritales de leptospirosis y EDA para 2017 y 2023 de una fuente primaria verificada.
- No se pudo abrir el informe completo de la OPS 2017. El dato de 6.270 confirmados sobre 32.630 es ambiguo.

## 2. Proyectos de IA generativa/LLM sobre dengue o arbovirus en América Latina (catálogo)

### Takeaway
Hay pocos despliegues de IA generativa verificados en LatAm. El más claro es **Berta** (Colombia, 2024, WhatsApp). EsSalud (Perú, 2024), Campinas (Brasil) y otros son bots de flujo o de "IA" sin LLM confirmado. Abundan los prototipos académicos 2024–2026: Perú con GPT-3.5, Ecuador con RAG y triaje determinista, Argentina con DENG.IA, Colombia con MedChat. Casi toda la "IA para dengue" operativa en LatAm es predictiva (ML o bayesiana), no generativa.

### Cited Findings
**IA generativa / LLM (o declarada como tal)**
| Nombre | Org / país / año | Qué hace | Modelo / técnica | Evaluación | Código |
|---|---|---|---|---|---|
| Berta | Instituto Colombiano de Medicina Tropical (ICMT) + Botmaker, Colombia, 2024 | Chatbot de WhatsApp que educa sobre dengue en lenguaje natural; desplegado en Urabá (Antioquia); hecho en 45 días | "IA generativa" sobre la plataforma Botmaker (LLM no especificado) | Calificación de usuarios de 4,7/5 (efectividad, rapidez, claridad); sin evaluación clínica independiente | No — [Blu Radio](https://www.bluradio.com/tecnologia/herramienta-de-ia-educa-a-colombianos-para-evitar-propagacion-de-dengue-sirve-en-whatsapp-pr30); [The Standard CIO](https://thestandardcio.com/2024/08/31/berta-chatbot-dengue); [Alta Densidad](https://altadensidad.com/instituto-colombiano-de-medicina-tropical-crea-chatbot-con-ia-para-luchar-contra-el-dengue/) |
| Chatbot con ChatGPT para diagnóstico preliminar de dengue | Jáuregui-Velarde et al., universidades peruanas (Continental / Wiener), Perú, 2024 | Chatbot de cribado preliminar de dengue | GPT-3.5 | Publicado en iJOE vol. 20 n.º 1 (2024), pp. 58–73. Reporta exactitud y sensibilidad, con falsos negativos; no se pudo leer el texto completo | No consta — [Continental CRIS](https://cris.continental.edu.pe/en/publications/evaluation-of-a-chatbot-powered-by-chatgpt-for-the-preliminary-di/); [Wiener CRIS](https://cris.uwiener.edu.pe/handle/001/235); [ResearchGate](https://www.researchgate.net/publication/377368581_Evaluation_of_a_Chatbot_Powered_by_ChatGPT_for_the_Preliminary_Diagnosis_of_Dengue) |
| GuíaVital | UNIANDES, Ecuador, 2026 (trabajo de titulación) | Asistente de orientación sobre dengue y arbovirosis con RAG sobre guías del MSP y la OPS; triaje de signos de alarma en código determinista que siempre deriva al hospital o al ECU-911; directorio de centros de salud | FastAPI + ChromaDB (all-MiniLM-L6-v2) + Gemini Flash con respaldo en Groq; principio "el modelo propone, el código dispone"; el LLM nunca infiere gravedad | Pruebas automatizadas y evaluación de RAG declaradas en el README | Sí — [GitHub rminayacajia-hub/asistente-salud-dengue](https://github.com/rminayacajia-hub/asistente-salud-dengue) |
| DENG.IA | Estudiantes de la UNLZ, Lomas de Zamora, Argentina, 2026 | Chatbot de prevención del dengue; planean un mapa colaborativo de criaderos | "IA" (sin detalle) | No consta | No consta — [InfoRegión, 29-oct-2026](https://www.inforegion.com.ar/2026/10/29/estudiantes-de-la-unlz-crearon-un-chatbot-con-inteligencia-artificial-para-prevenir-el-dengue/); [La Unión](https://launion.com.ar/lomas-zamora/estudiantes-la-unlz-crearon-dengia-un-chatbot-inteligencia-artificial-prevenir-el-dengue-n5447345) |
| MedChat AI | Fundación Universitaria Reformada, Colombia | Prototipo de chatbot con IA para asistir en casos de dengue | No verificado | No consta | No consta — [Repositorio Unireformada](https://repository.unireformada.edu.co/items/46087a64-f4ac-4c26-a0a2-18bc15f5be7a/full) |
| Boti + LLM | Gobierno de la Ciudad de Buenos Aires, Argentina, 2024 | Boti incorporó LLM (Azure OpenAI) en 2024, en principio para turismo. Para dengue, Boti permite **reportar criaderos** (palabra "solicitudes"), pero no consta que use IA generativa para responder sobre dengue | Azure OpenAI | — | No — [Microsoft News](https://news.microsoft.com/es-xl/buenos-aires-una-ciudad-cada-vez-mas-inteligente-con-boti-usando-ia/); [GCBA Boti](https://buenosaires.gob.ar/boti); [Caso Boti PDF](https://static.buenosaires.gob.ar/sites/default/files/2025-07/Caso_Boti.pdf) |

**Bots de dengue con "IA" sin LLM confirmado (útiles como referencia de flujo)**
- **Chatbot "Contra el Dengue"**, EsSalud, Perú, abril de 2024: por WhatsApp o QR explica transmisión y prevención, guía un autodescarte (caso probable, signos de alarma, grave) y deriva al establecimiento que corresponde. La nota oficial lo llama IA pero describe preguntas automatizadas; no dice si usa IA generativa. No reporta resultados — [El Peruano](https://elperuano.pe/noticia/240629-essalud-lanza-aplicativo-con-inteligencia-artificial-para-combatir-el-dengue)
- **Campinas (SP), Brasil**: asistente de IA por WhatsApp que sigue entre el día 2 y el 8 de síntomas a pacientes con diagnóstico o sospecha de dengue, para detectar señales de retorno. La prefeitura reporta 30,2 mil pacientes monitoreados a distancia que no necesitaron volver. También se usó para convocar vacunación incompleta (10–14 años). No consta si es generativo — [Correio Popular](https://correio.rac.com.br/saude/saude-monitora-os-pacientes-com-dengue-por-meio-da-ia-1.1524831); [Jornal do Castelo](https://jornaldocastelo.com.br/saude-comeca-a-usar-inteligencia-artificial-para-ampliar-cobertura-vacinal-contra-dengue-em-campinas/)
- **"Zap da Dengue"**, Mogi das Cruzes y Jacareí, Brasil: preguntas por texto o audio en WhatsApp. Es un producto de un proveedor comercial (Citybox); fuente promocional — [Citybox IA Saúde](https://citybox.tec.br/servicos/ia-saude)
- **Ministério da Saúde (Brasil)**: asistente virtual de WhatsApp lanzado en diciembre de 2023 con información oficial sobre vacunación; no se encontró uso para dengue — [gov.br](https://www.gov.br/saude/pt-br/assuntos/noticias/2023/dezembro/ministerio-da-saude-lanca-assistente-virtual-no-whatsapp-com-informacoes-oficiais-sobre-a-vacinacao)
- **Municipios del este de Córdoba** (Argentina) sumaron un chatbot e IA contra el dengue — [Perfil](https://www.perfil.com/noticias/cordoba/municipios-del-este-cordobes-suman-chatbot-e-inteligencia-artificial-para-la-batalla-contra-el-dengue.phtml). **TuBot** (Miramar, Argentina): cuestionario de síntomas, uso local (según el resumen de búsqueda; nota no abierta) — [La Voz de San Justo](https://www.lavozdesanjusto.com.ar/ia-y-salud-publica-un-chatbot-para-la-prevencion-del-dengue)
- **Intervención por WhatsApp sin IA** en Colombia urbana (estudio de factibilidad para prevenir arbovirosis): sirve de base de evidencia del canal — [UFPS](https://repositorio.ufps.edu.co/handle/ufps/9161)

**IA no generativa en LatAm (predicción, visión, diagnóstico), como contexto**
- **Dengue.AI**, Cali, Colombia (Fundación Rockefeller, Alcaldía de Cali, Univ. Icesi y Univ. del Valle): alerta temprana con clima, mosquitos y brotes previos que predice brotes hasta 3 semanas antes con "93 % de exactitud" (dato propio del financiador) y recomienda intervenciones localizadas. Técnica no especificada; sin código — [Rockefeller Impact Report 2025](https://impactreport.rockefellerfoundation.org/stories/dengue-ai)
- **Provincia de Buenos Aires**: IA bayesiana que predice brotes de dengue y se actualiza a diario — [Ministerio de Salud PBA](https://www.gba.gob.ar/saludprovincia/noticias/la_provincia_ya_utiliza_la_ia_para_controlar_brotes_de_dengue)
- **UNNE** (Argentina, Paraguay y Brasil, 2025): proyecto financiado por el PNUD para modelos predictivos de brotes de enfermedades transmitidas por Aedes — [El Litoral](https://www.ellitoral.com.ar/sociedad/2025-10-21-16-24-0-tecnologia-e-inteligencia-artificial-contra-el-dengue-la-unne-lidera-un-proyecto-internacional-financiado-por-naciones-unidas)
- **EggCountATT**, INSP, México: conteo automático de huevos de Aedes en ovitrampas — [Forbes México](https://forbes.com.mx/mexico-desarrolla-herramienta-basada-en-ia-para-combatir-el-dengue/)
- **Detección de criaderos en Río de Janeiro** con YOLOv5 sobre imágenes satelitales y de Street View (7.578 contenedores etiquetados en 3.979 imágenes). Es visión clásica, no un modelo de visión y lenguaje — [Sci Rep 2024](https://www.nature.com/articles/s41598-024-67914-w)
- **VALERIA** (dotLab, Brasil): apoyo a la decisión para diagnosticar dengue, chikungunya y zika; no consta que sea un LLM — [VALERIA](https://valeria.dotlabbrazil.com.br/). **Techdengue** (Brasil): mapeo de focos con drones e IA (fuente comercial) — [Techdengue](https://techdengue.com/guia-passo-a-passo-para-ia-de-mapeamento-de-focos/)
- **InfoDengue / Mosqlimate** (Brasil): alerta y pronóstico abiertos de arbovirosis, con plataforma de acceso automatizable a datos y modelos, y sprints de pronóstico 2024–2025 — [arXiv 2410.18945 Mosqlimate](https://arxiv.org/pdf/2410.18945); [medRxiv Sprint 2024](https://www.medrxiv.org/content/10.1101/2025.05.12.25327419.full.pdf); [GitHub AlertaDengue/InfoDenguePredict](https://github.com/AlertaDengue/InfoDenguePredict); [GitHub Mosqlimate Dengue-Forecast-Ensemble](https://github.com/Mosqlimate-project/Dengue-Forecast-Ensemble)

**Repos peruanos abiertos (2025–2026) sobre datos de dengue por distrito (sin LLM)**
- **mapa-dengue-peru** (Jmolinaf): mapa por distrito con semáforo. Un script en **Node 20+ sin dependencias** descarga a diario el CSV del MINSA (118 MB, sin CORS), lo valida y lo resume a unos 1 MB de JSON. Además extrae con pdftotext la tabla semanal por departamento del informe del CDC y solo la publica si cuadran los totales — [GitHub](https://github.com/Jmolinaf/mapa-dengue-peru)
- **alerta-dengue-peru** (JamilSec, UPN): predice con una semana de anticipación si un distrito entra en brote. Usa datos MINSA 2000–2025 más clima de NASA POWER. En prueba 2023–2025: GRU con PR-AUC 0,914 y F1 0,806, recall de inicios de brote del 49 %; a 4 semanas, 43 % de recall con 46 % de precisión — [GitHub](https://github.com/JamilSec/alerta-dengue-peru)
- **dengue-peru** (unimauro): seguimiento por región y distrito con la sala diaria y la sala de metaxénicas del CDC más datos abiertos del MINSA (ODC-By). Los niveles son cálculo propio, no alerta oficial — [GitHub](https://github.com/unimauro/dengue-peru)
- Otros: [sidet-dengue-peru](https://github.com/joeldevian/sidet-dengue-peru) (SARIMA, Prophet, LSTM y XGBoost con alertas multinivel), [DengueVisor](https://github.com/Kiara1616/DengueVisor) (dbt, DuckDB y Streamlit), [dengue-peru-analytics](https://github.com/MartinZapanaBerrospi/dengue-peru-analytics) (pipeline validado contra cifras oficiales), [radar-dengue-peru](https://github.com/joseamaya/radar-dengue-peru)

**Fuera de LatAm, directamente reutilizable (etiquetado)**
- **WHO S.A.R.A.H.** (OMS, abril de 2024): "promotora digital de salud" con IA generativa en 8 idiomas, español incluido. La prensa documentó respuestas erróneas o contradictorias y alucinaciones; hoy la OMS la presenta como prototipo de investigación sin despliegue público activo — [OMS anuncio](https://www.who.int/news/item/02-04-2024-who-unveils-a-digital-health-promoter-harnessing-generative-ai-for-public-health); [OMS S.A.R.A.H.](https://www.who.int/campaigns/s-a-r-a-h); [Fortune](https://fortune.com/2024/04/18/who-new-ai-powered-chatbot-sarah-basic-health-information-giving-wrong-medical-answers/); [OECD AI incident](https://oecd.ai/en/incidents/2024-04-18-6a2e)
- **Dengue-LLM** (Bangladesh/India, 2026, licencia MIT, benchmark CC BY 4.0): 128 ítems de opción múltiple tomados de guías nacionales de dengue, en inglés y bengalí. Mide caída por idioma, conflictos entre guías, zero-shot frente a RAG por país y despliegue offline en una GPU T4. Su metodología se puede portar a las guías del MINSA en español — [GitHub ASAbuSayem/Dengue-LLM](https://github.com/ASAbuSayem/Dengue-LLM)
- **Bots RAG de dengue** (asignaciones o demos, sin evaluación): [Dengue-RAG-Telegram](https://github.com/AayeshaNakarmi/Dengue-RAG-Telegram), [denguecare-rag-assistant](https://github.com/Harshitharachapalli/denguecare-rag-assistant) (Amazon Bedrock)

### Inferences
- El patrón técnico más sólido y replicable que se encontró es el de GuíaVital: RAG solo sobre guías oficiales, triaje de signos de alarma en código determinista (no en el LLM), derivación forzada y citas inyectadas desde el código. Responde directamente a los fallos documentados de S.A.R.A.H.
- En LatAm no se encontró ningún proyecto que use un LLM para explicar alertas de riesgo combinadas de clima y casos: es un hueco que Kausay podría ocupar.
- Ningún proyecto peruano de IA generativa para dengue está desplegado en Piura o Tumbes según lo hallado. El bot de EsSalud es nacional y basado en flujos.

### Gaps
- Brasil: no se encontró ningún despliegue federal ni de la Fiocruz con LLM para dengue, ni para el brote argentino de 2024 con LLM. Paraguay y México: no se halló ningún chatbot de dengue generativo.
- No se encontró ningún estudio que use modelos de visión y lenguaje (GPT-4V u otros) para detectar criaderos en fotos ciudadanas en LatAm.
- No se encontró ningún LLM aplicado a la leptospirosis o a la calidad del agua en LatAm.
- El LLM concreto detrás de Berta (Botmaker) y sus métricas de seguridad no son públicos.

## 3. Evaluaciones validadas de LLM que dan consejo de dengue o salud en español/portugués

### Takeaway
No se encontró ninguna evaluación revisada por pares específica de dengue en español o portugués con métricas de seguridad, salvo el chatbot peruano con GPT-3.5 (2024, que reporta falsos negativos). La evidencia general indica que los LLM rinden peor en español que en inglés y que pueden pasar por alto el contexto endémico.

### Cited Findings
- Perú, 2024: chatbot con GPT-3.5 para diagnóstico preliminar de dengue (iJOE 20(1):58–73). Reporta exactitud y sensibilidad y documenta falsos negativos — [Continental CRIS](https://cris.continental.edu.pe/en/publications/evaluation-of-a-chatbot-powered-by-chatgpt-for-the-preliminary-di/); [ResearchGate](https://www.researchgate.net/publication/377368581_Evaluation_of_a_Chatbot_Powered_by_ChatGPT_for_the_Preliminary_Diagnosis_of_Dengue)
- Brasil, 2024: LLM médicos en portugués (ChatBode-7B con QLoRA, InternLM2, DrBode). InternLM2 fue el mejor en exactitud, completitud y seguridad; DrBode sufrió olvido catastrófico; el acuerdo entre evaluadores fue bajo — [arXiv 2410.00163](https://arxiv.org/abs/2410.00163). Un resumen de búsqueda del PDF afirma que, ante fiebre alta, cefalea y dolores, los modelos no señalaron dengue, y advierte del riesgo de los AINE. No se verificó en la página del resumen — [PDF](https://arxiv.org/pdf/2410.00163)
- PeruMedQA (2025): benchmark de LLM en exámenes médicos peruanos; no es específico de dengue — [arXiv 2509.11517](https://arxiv.org/pdf/2509.11517)
- TRINDs-LM (2024–2025, fuera de LatAm): más de 11.000 prompts sobre enfermedades tropicales e infecciosas; el contexto (ubicación, demografía, factores de riesgo) mejora las respuestas de los LLM. Idiomas no indicados en el resumen — [arXiv 2409.09201](https://arxiv.org/abs/2409.09201)
- En español, las respuestas de ChatGPT sobre gastroenterología muestran menor exactitud y fiabilidad que en inglés. En enfermedades crónicas, un estudio halló 70 % de respuestas correctas y 30 % parcialmente correctas — [JMAI (AME)](https://cdn.amegroups.cn/journals/jlpm/files/journals/33/articles/10877/public/10877-PB4-2713-R1.pdf?filename=jmai-09-33.pdf&t=1778845492); [ResearchGate, enfermedades crónicas](https://www.researchgate.net/publication/377149816_Evaluation_of_information_provided_to_patients_by_ChatGPT_about_chronic_diseases_in_Spanish_language)
- WHO S.A.R.A.H.: fallos documentados por la prensa (respuestas contradictorias, datos desactualizados) — [Fortune](https://fortune.com/europe/2024/04/19/whos-ai-powered-chatbot-sarah-is-available-to-talk-24-7in-eight-languages-but-its-blundering-answers/)

### Inferences
- Cualquier demo de Kausay con LLM debe limitar el modelo a redactar o explicar contenido oficial. No debe triar ni recomendar fármacos, y debe evaluarse con un banco de preguntas propio construido sobre la guía del MINSA, siguiendo la metodología de Dengue-LLM.

### Gaps
- No hay benchmark público de dengue en español basado en guías del MINSA o la OPS. No se pudo leer el texto completo del estudio peruano (HTTP 403) para extraer sus métricas.

## 4. Proyectos que combinan pronóstico de lluvia o clima con comunicación de riesgo de enfermedad usando IA

### Takeaway
Existen muchos sistemas de alerta temprana clima → dengue con ML clásico, incluidos Cali, Provincia de Buenos Aires, Brasil y un repo peruano por distrito. **No se encontró ninguno que use un LLM para explicar o comunicar ese riesgo.**

### Cited Findings
- Dengue.AI, Cali: clima más vectores más histórico, hasta 3 semanas de anticipación, con intervenciones recomendadas — [Rockefeller](https://impactreport.rockefellerfoundation.org/stories/dengue-ai)
- Brasil: LSTM con clima rezagado y movilidad que supera a los modelos de referencia en pronóstico y detección de brotes — [medRxiv 2025](https://www.medrxiv.org/content/10.1101/2025.03.02.25323168v1.full); sprint de pronósticos probabilísticos 2024 — [medRxiv](https://www.medrxiv.org/content/10.1101/2025.05.12.25327419.full.pdf); plataforma Mosqlimate — [arXiv](https://arxiv.org/pdf/2410.18945)
- Perú: alerta de brote por distrito con clima de NASA POWER (ver métricas arriba) — [GitHub alerta-dengue-peru](https://github.com/JamilSec/alerta-dengue-peru)
- Comunicar la incertidumbre de los pronósticos de dengue a los usuarios es un problema sin consenso (Vietnam, fuera de LatAm) — [medRxiv](https://www.medrxiv.org/content/10.1101/2020.05.20.20108019.full.pdf)

### Inferences
- La combinación "aviso oficial de lluvia SENAMHI + histórico de dengue por distrito + texto explicativo generado" no tiene precedente encontrado en LatAm. Para una hackatón es una propuesta original y de bajo riesgo si el LLM solo redacta a partir de cifras calculadas en código.

### Gaps
- No se halló ninguna cuantificación pública para Piura del desfase lluvia → casos de dengue (semanas) que pueda usarse como regla sin modelar.

## 5. Datasets públicos para Piura/Tumbes (dengue por distrito, agua), acceso y granularidad

### Takeaway
El dengue tiene buenos datos: un CSV nacional del MINSA a nivel caso con distrito (ubigeo) y semana epidemiológica desde 2000, más salas situacionales semanales y diarias en PDF del CDC y de la DIRESA. No hay API. La calidad del agua no tiene dataset abierto por distrito.

### Cited Findings
- "Vigilancia Epidemiológica de dengue" en datosabiertos.gob.pe (usuario dge_minsa): serie desde 2000 con departamento, provincia, distrito, año, semana, ubigeo, edad y sexo. La ficha decía 2000–2023 según el fragmento de búsqueda; los repos indican que hoy llega hasta 2025 — [datosabiertos.gob.pe](https://datosabiertos.gob.pe/dataset/vigilancia-epidemiol%C3%B3gica-de-dengue); [dge_minsa](https://datosabiertos.gob.pe/users/dgeminsa); [README mapa-dengue-peru](https://github.com/Jmolinaf/mapa-dengue-peru)
- El CSV pesa unos 118 MB y el servidor no envía cabeceras CORS, así que no se puede leer desde el navegador y hace falta un ETL del lado servidor. Licencia ODC-By según los repos — [mapa-dengue-peru](https://github.com/Jmolinaf/mapa-dengue-peru); [unimauro/dengue-peru](https://github.com/unimauro/dengue-peru)
- Año en curso: el informe semanal o sala situacional del CDC-MINSA (PDF) trae la tabla "Dengue según semana epidemiológica y departamentos" y los fallecidos. Se extrae con pdftotext. Existen además la sala diaria de dengue y la sala de metaxénicas del CDC; un repo usa datos de distrito y provincia de las últimas 8 semanas — [mapa-dengue-peru](https://github.com/Jmolinaf/mapa-dengue-peru); [unimauro/dengue-peru](https://github.com/unimauro/dengue-peru); [teleconferencias CDC, ejemplo](https://www.dge.gob.pe/portal/docs/tools/teleconferencia/2025/SE122025/03.pdf)
- DIRESA Piura publica en gob.pe salas situacionales de dengue (semanales y diarias en PDF), con detalle por distrito y redes — [ejemplo SE08-2023](https://cdn.www.gob.pe/uploads/document/file/4220719/Sala%20situacional%20de%20Dengue%20SE%20008-2023.pdf); [SE05-2024](https://cdn.www.gob.pe/uploads/document/file/5847919/5185751-semana-epidemiologica-n-005-2024.pdf)
- Agua: no se encontró ningún dataset abierto de cloro residual de Piura. Existen la directiva sanitaria 161-MINSA/DIGESA-2025 de vigilancia de la calidad del agua por las DIRESA, el umbral mínimo de 0,5 mg/L en red y los reportes de cloro de DATASS (rural, ligados a programas del MEF) — [El Peruano](https://busquedas.elperuano.pe/dispositivo/NL/2382452-1); [MEF ficha 2026](https://www.mef.gob.pe/contenidos/presu_publ/migl/2026_FT_G1_C4_I41.pdf). SUNASS publica indicadores anuales por empresa prestadora (benchmarking); no se verificó un enlace concreto
- Clima por distrito: NASA POWER (MERRA-2) usado como covariable — [alerta-dengue-peru](https://github.com/JamilSec/alerta-dengue-peru)

### Inferences
- Para Kausay, el camino práctico es el de mapa-dengue-peru: un script Node sin dependencias que corre en el build o con cron, descarga el CSV, filtra Piura y Tumbes por ubigeo y publica un JSON pequeño por distrito y semana. Encaja con la arquitectura actual de Kausay (Node ≥20, cero dependencias, salidas JSON/CSV).

### Gaps
- No se pudo confirmar la fecha de última actualización ni la URL directa del CSV, porque datosabiertos.gob.pe no respondió. No hay datos abiertos de leptospirosis o EDA por distrito verificados, aunque la sala de metaxénicas o el boletín del CDC podrían traerlos en PDF.

## 6. Qué es replicable en Kausay (nota breve)

### Takeaway
La demo más viable y original es "lluvia + dengue por distrito con explicación". Kausay ya calcula el nivel de aviso SENAMHI por distrito; se le añade el histórico y el año en curso de dengue (MINSA/CDC) y un texto breve generado por LLM a partir de cifras calculadas en código, con las salvaguardas del patrón GuíaVital.

### Cited Findings
- Ingesta sin dependencias del CSV del MINSA y del PDF semanal del CDC, con validación de totales: patrón probado — [mapa-dengue-peru](https://github.com/Jmolinaf/mapa-dengue-peru)
- Alerta de brote por distrito con clima, con métricas publicadas que sirven de referencia para no prometer de más (recall de inicios del 49 % a 1 semana) — [alerta-dengue-peru](https://github.com/JamilSec/alerta-dengue-peru)
- Arquitectura segura de LLM: RAG sobre guías oficiales, triaje en código, derivación forzada y citas — [GuíaVital](https://github.com/rminayacajia-hub/asistente-salud-dengue)
- Canal WhatsApp con IA generativa aceptado por usuarios en Colombia (4,7/5) — [Blu Radio](https://www.bluradio.com/tecnologia/herramienta-de-ia-educa-a-colombianos-para-evitar-propagacion-de-dengue-sirve-en-whatsapp-pr30). Desde marzo de 2026, Meta cobra el acceso a la API de WhatsApp Business para chatbots de IA en Brasil, tras la disputa con CADE; Perú no se verificó — [TechCrunch](https://techcrunch.com/2026/03/06/after-europe-whatsapp-will-let-rival-ai-companies-offer-chatbots-in-brazil/)
- Riesgo de fallos de los LLM de salud — [WHO S.A.R.A.H. / Fortune](https://fortune.com/2024/04/18/who-new-ai-powered-chatbot-sarah-basic-health-information-giving-wrong-medical-answers/)

### Inferences
- **Replicable ya (sin IA):** cruzar por ubigeo el nivel de aviso de lluvia con los casos de dengue de las últimas 4–8 semanas y del mismo periodo de 2023 por distrito; publicarlo en el JSON/CSV y en el boletín de texto que ya existen. Etiquetarlo como "dato oficial + cálculo propio, no alerta sanitaria oficial", como hace unimauro/dengue-peru.
- **Con IA (demo de hackatón):** (a) un LLM redacta, a partir de cifras ya calculadas, un párrafo por distrito en lenguaje simple ("lluvia fuerte + casos al alza → eliminar agua estancada; signos de alarma → acudir a…"), con texto fijo de la guía del MINSA para signos de alarma y sin diagnóstico; (b) preguntas y respuestas con RAG solo sobre guías del MINSA/OPS y boletines del CDC/DIRESA, con triaje determinista; (c) resumen automático de la sala situacional semanal en PDF de la DIRESA o el CDC para alimentar el boletín.
- **Mejora sobre lo existente:** ninguno de los bots de LatAm hallados (Berta, EsSalud, DENG.IA) conecta la conversación con el aviso meteorológico vigente del distrito. Kausay tiene esa pieza.
- **No recomendable para la demo:** detectar criaderos en fotos con modelos de visión y lenguaje (sin evidencia en LatAm), predecir brotes con ML propio (requiere validación) y cualquier cosa sobre agua o cloro (sin datos abiertos).

### Gaps
- No se verificó el costo ni la política de WhatsApp Business para bots de LLM en Perú. Tampoco hay una evaluación de qué LLM (Gemini, Claude, Llama local) rinde mejor con las guías del MINSA en español.
