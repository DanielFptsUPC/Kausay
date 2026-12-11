# Repositorios open source que usan IA generativa / LLM para difundir o explicar avisos oficiales de lluvia, inundación o ríos (prioridad América Latina)

Método: `gh search repos` (nombre/descripción y `in:readme`, consultas en es/pt/en), API de GitHub para metadatos (estrellas, fecha del último push, licencia) y README de cada repo, lectura de código fuente puntual (AvisoAndino), API pública de Hugging Face Spaces/Models y WebSearch para Devpost/Space Apps. Fecha de corte: 2026-12-10. "Push" = último push al repo según la API de GitHub. Todo repo listado fue abierto (metadatos + README). No se clonó ni ejecutó código. Se omite el repo propio de Kausay.

Observación general: casi todo lo relevante es de **2026**, es pequeño (0 a 19 estrellas) y nació en hackatones de la temporada El Niño 2026-2027. No hay ningún proyecto maduro ni institucional de LatAm con LLM sobre avisos oficiales. La madurez real es "prototipo de hackatón" o "piloto de una persona".

## 1. ¿Qué repos existen de chatbots/bots con LLM sobre avisos de clima o inundación en LatAm (Perú, Bolivia, Brasil, México, Colombia, Argentina, Uruguay)?

### Takeaway
Hay un grupo de proyectos peruanos de 2026 que leen avisos de SENAMHI y usan un LLM (OpenAI, Gemini, Groq/Llama, Mistral, Bedrock) para redactar, explicar o responder, casi siempre por Telegram. En el resto de LatAm hay prototipos, pero ninguno sobre la fuente oficial de alertas de su país con un LLM en producción. Los mejores (VIGÍA, Paty, Perú al Día, AvisoAndino) comparten un principio: una regla determinista decide el nivel, el LLM solo redacta, y el texto oficial se cita literal.

### Cited Findings

**Perú: con LLM sobre avisos/datos oficiales**

- **Perú al Día / atlas-el-nino-peru** (Jccv26). JS, Node 24, sin licencia declarada, creado 2026-11-26, push 2026-12-10, 0★. Avisos SENAMHI y boletines PDF del COEN (con `pdftotext`). **OpenAI** explica cada aviso "en castellano cotidiano": el publicador extrae primero lugares, mediciones, fechas y niveles del documento oficial, y OpenAI "redacta una explicación o selecciona una de las interpretaciones revisadas para ese tipo de aviso". La ficha dice qué método se usó y enlaza la fuente. Hay boletines narrados (audio/TTS) a las 07:00, 13:00 y 19:00, y "el publicador contrasta el guion con la transcripción antes de guardar la narración". Si la voz no se puede verificar, queda solo el texto. Tiene un modo `--sin-ia`, un tope de gasto de USD 6/mes, la IA solo corre en el publicador (GitHub Actions) y el resultado se cachea para todos los visitantes. Madurez: piloto ciudadano activo. — [GitHub](https://github.com/Jccv26/atlas-el-nino-peru)
- **VIGÍA** (jessicasb20/SLAY-HACK-VIGIA). Python, sin licencia, creado 2026-12-01, push 2026-12-10, 0★, SLAY HACKS 2026. Lurigancho-Chosica (Lima): exposición a huaicos/inundación a 48 h por sector. **Gemini** "never answers from memory": tiene 9 herramientas (`alerta`, `aviso_vigente`, `pronostico_lluvia`, `que_hacer`…) y redacta solo desde sus resultados. "Qué hacer" es "the official text published on gob.pe, quoted word for word". Antes de llamar a Gemini se borran teléfonos, correos y DNI. Si falla, reintenta con un modelo de respaldo y, si nadie responde, lo dice y muestra los números de emergencia. Evaluación con 30 preguntas (herramientas esperadas, qué debe y qué no debe decir): 29/30 el 2026-12-07, con chequeo por palabras clave. También tiene bot de Telegram (`/riesgo` sin Gemini), reportes con foto clasificados por Gemini Vision y aviso aguas abajo. Quechua y aimara excluidos a propósito: "a mistranslated warning is worse than none". — [GitHub](https://github.com/jessicasb20/SLAY-HACK-VIGIA)
- **Paty** (settt28/hackathon). TypeScript (React+Vite) con backend `src/ElNino.*`, sin licencia, creado 2026-11-05, push 2026-11-06, 3★, hackatón UPN. Asistente de chat y llamada de voz sobre El Niño con recomendaciones oficiales (MINSA, MIDAGRI, INDECI, ENFEN) y datos SENAMHI. LLM: **Groq `openai/gpt-oss-20b`** o **Ollama `llama3.1:8b`** local. STT con Whisper y TTS con Fish Audio, o la voz del navegador. Salvaguardas: (1) prompt con reglas fijas: solo El Niño, no inventa números, cita la fuente; (2) "si la pregunta no tiene relación con ningún contenido oficial, la IA ni se consulta"; (3) las emergencias graves nunca las redacta la IA: el triaje por palabras clave corre antes y el número a llamar lo pone el backend. Sin clave funciona con los consejos oficiales sin IA. — [GitHub](https://github.com/settt28/hackathon)
- **Aviso Andino** (adletgamer/AvisoAndino). TypeScript, AWS CDK (Lambda, SQS, DynamoDB), **MIT**, creado 2026-09-28, push 2026-09-29, 0★. Toma el aviso SENAMHI (WFS, con INDECI ArcGIS como respaldo), cruza punto-en-polígono con colegios rurales y manda **un SMS GSM-7 de 160 caracteres** (o Telegram). "La IA no decide": quién, cuándo y qué nivel lo deciden reglas con tests. **Amazon Bedrock (Nova Micro)**, opcional, solo simplifica el texto, y "un validador lo descarta si inventa algo". El código del validador (`packages/core/src/rewriteValidator.ts`) exige GSM-7, longitud máxima y que el texto contenga "SENAMHI", el COLOR y las fechas exactas. Rechaza URLs, frases prohibidas ("no hay peligro", "cancelado", "tranquilo", "sin peligro") y **cualquier número que no esté en los datos del aviso** (`invented_number`). Si falla, usa la plantilla fija de `templates.ts`, p. ej. `"SENAMHI {COLOR}: lluvias fuertes {fechas} en {lugar}. Cuidado con huaicos y rios. Confirme: {link}"`. — [GitHub](https://github.com/adletgamer/AvisoAndino); [rewriteValidator.ts](https://github.com/adletgamer/AvisoAndino/blob/HEAD/packages/core/src/rewriteValidator.ts)
- **meteo-warnings-university-of-piura** (edcisa). Node.js 18, sin licencia, creado y push 2026-04-10, 0★. Cooperación UC3M–Universidad de Piura para apoyo periodístico. Hace scraping de avisos SENAMHI vigentes, muestra el enlace oficial y genera titulares breves con **OpenAI `gpt-4o-mini`** con límite de caracteres "a partir del contenido oficial del aviso". Los sismos del IGP usan una plantilla fija sin IA. Es didáctico (incluye ejemplos zero-, one- y few-shot). El README advierte que el scraping se rompe si SENAMHI cambia el HTML. — [GitHub](https://github.com/edcisa/meteo-warnings-university-of-piura)
- **Sistema de Alerta Temprana de Huaicos** (paul0610/hackaton-indies-prediccion-huaicos). TypeScript/Next.js, Supabase, **MIT**, creado 2026-05-16, push 2026-10-04, 1★, hack@latam 2026. Quebrada Quirio (Chosica). "La regla decide, el ML contextualiza, el LLM entiende y comunica, Telegram opera". **Mistral AI** estructura señales, tría reportes (texto, foto, voz) y redacta alertas. Lluvia de Open-Meteo. El aviso SENAMHI o un reporte ciudadano corroboran y escalan a EVACUACIÓN. Voz con la Web Speech API. Madurez: el README dice que el scaffold de la app "se añade a continuación" y solo describe `db/schema.sql` y el seed, así que puede estar incompleto. — [GitHub](https://github.com/paul0610/hackaton-indies-prediccion-huaicos)
- **Chaski Guardian** (fenyx144). Next.js 14, **MIT**, creado 2026-11-04, push 2026-11-05, 0★, Meta AI Developer Hackathon. "WhatsApp-first" para quebradas de Arequipa. El modelo Meta `muse-spark-1.3` analiza fotos y redacta acciones y borradores de misión. "A human always approves crew missions". Interfaz en es/en/**qu**. Aclara que los puntajes son "illustrative estimates, not official SENAMHI/INDECI alerts". WhatsApp Cloud API con respaldo simulado. — [GitHub](https://github.com/fenyx144/chaski-guardian)
- **AMARU** (carlosmba12Peru/amaru-climate). Python, sin licencia, creado 2026-09-06, push 2026-09-08, 0★, WFP AFCIA LAC 2026 y AWS "Agents for Humans". Plataforma multiagente sobre **Bedrock (Nova Lite, Claude 3 Haiku)** con notificador de Telegram por UBIGEO. Cada mensaje lleva la etiqueta "[OFFICIAL NOTICE: REPORT GENERATED BY ARTIFICIAL INTELLIGENCE]" invocando la Ley peruana 31814, con "Human Sovereignty", allowlist de fuentes validadas y un descargo de no ser entidad oficial. El README promete mucho para dos días de commits. Tratar como prototipo. — [GitHub](https://github.com/carlosmba12Peru/amaru-climate)
- **Perú Monitor Core** (Thonii/peru-monitor-core). Python, sin licencia, push 2026-06-23. Scraper SENAMHI. **Gemini 2.5 Flash** filtra noticias y devuelve JSON estructurado (severidad, coordenadas). Alertas por Telegram. No reescribe avisos oficiales. — [GitHub](https://github.com/Thonii/peru-monitor-core)
- **Garúa** (danyneyra/garua). Python, **MIT**, 9★, creado 2025-05-15, push 2026-11-29, en PyPI. CLI y **servidor MCP** (Claude Desktop, VS Code, Codex) para buscar estaciones SENAMHI y descargar o analizar series históricas. No trata avisos. Abre un navegador local para pasar la verificación Cloudflare Turnstile de SENAMHI. — [GitHub](https://github.com/danyneyra/garua)
- (Tangencial) **Terraquipu API**: RAG con Gemini y "citas obligatorias" a manuales INIA/SENAMHI para rotación de cultivos, con motor determinista "sin alucinaciones". Sin licencia, push 2026-11-16. — [GitHub](https://github.com/TerraQuipu/terraquipu-api)

**Perú: mismo nicho que Kausay, sin LLM (útiles como referencia o competencia)**

- **osrcmap** (suite El Niño 2026-2027, TypeScript, licencia NOASSERTION, creada 2026-10-17, push 2026-12-05, 0★):
  - **avisos-pe**: avisos SENAMHI en JSON, GeoJSON y **CAP 1.2 validado contra el esquema OASIS**, con un CLI "agent-first" y `SKILL.md` para agentes de IA. Lema: "Reproduce avisos oficiales sin modificar su nivel, vigencia ni zonas". Con `FUENTE_NO_DISPONIBLE` o `FORMATO_INESPERADO` "**No** se puede afirmar que no haya avisos". Los días sin polígono van a `no_evaluables` ("nunca se omite en silencio"). Toda respuesta trae `obtenido_en` y un aviso legal que "Muestra el aviso al usuario final". Advierte: "senamhi.gob.pe no responde a conexiones desde servidores en el extranjero o en la nube (por ejemplo, GitHub Actions)". — [GitHub](https://github.com/osrcmap/avisos-pe)
  - **riesgo-bot**: bot de Telegram (Bun + SQLite) que responde con el `mensaje` de riesgo-punto "tal cual: texto plano, igual que serviría para WhatsApp o SMS". Si SENAMHI no responde durante 2 h, avisa a los suscriptores ("el silencio no debe parecer 'todo bien'"). — [GitHub](https://github.com/osrcmap/riesgo-bot)
  - **riesgo-punto** (avisos SENAMHI + zonas críticas INGEMMET para un punto, "mensaje listo para enviar") — [GitHub](https://github.com/osrcmap/riesgo-punto). **igp-huaicos** (quebradas del IGP) — [GitHub](https://github.com/osrcmap/igp-huaicos)
- **Observatorio Río Piura** (LuisEduardoValverdeRamos). JS, **MIT**, creado 2026-11-30, push 2026-12-10. Caudal de los ríos Piura y Chira con umbrales SENAMHI y lo que significan para el Bajo Piura. Publica `data/boletin.txt` "listo para pegar en WhatsApp" y una imagen del boletín. "No es una fuente de alerta oficial". Datos derivados CC BY 4.0. Competidor directo de Kausay en Piura. — [GitHub](https://github.com/LuisEduardoValverdeRamos/observatorio-rio-piura)
- **alertas-fen** (inberninzon). HTML, sin licencia, creado 2026-12-06. Avisos de lluvia SENAMHI para ciudades del norte, actualizados a diario, más la lluvia de Open-Meteo marcada como "referencial y no oficial". — [GitHub](https://github.com/inberninzon/alertas-fen)

**Bolivia**

- **El Río Suena** (NeckHurtttt/birria-tech). JS, **MIT**, 1★, creado 2026-11-18, push 2026-11-22, Abstracthon 2026. Río Piraí (Santa Cruz). Lluvia de Open-Meteo en la cuenca alta y caudal **GloFAS** (umbral ajustado con 42 años de datos GloFAS), con cuenta regresiva por barrio y "vecino guardián". README en español, inglés, chino, **guaraní, runasimi (quechua) y ayoreo**. El README menciona Llama/Ollama, pero no verifiqué qué papel cumple el LLM. — [GitHub](https://github.com/NeckHurtttt/birria-tech)
- **PACHA-AGRO / AgroBolivia** (mvjg2005). TypeScript, **MIT**, push 2026-11-22. Asistente agroclimático con **Groq `gpt-oss-120b`** y respaldo de "motor local". WhatsApp solo como SIMULADOR. Avisos oficiales de SENAMHI Bolivia "No integrados". Quechua y aimara "pendientes de revisión lingüística". — [GitHub](https://github.com/mvjg2005/PACHA-AGRO)

**Brasil**

- **MIRC** (Raullize/Hackathon2025). TypeScript, sin licencia, 1★, push 2026-11-05. Chatbot con **Gemini 2.5 Pro** (`@ai-sdk/google`). El envío por SMS o WhatsApp "não foi implementado". — [GitHub](https://github.com/Raullize/Hackathon2025)
- **agentes-enchente** (tcpassos). Notebook, push 2026-06-10. Una CNN detecta inundación y los agentes LLM (Ollama/LiteLLM, Qwen) generan un boletín. La asignación de recursos es determinista y "O LLM só narra e justifica a decisão". Sin LLM cae a versiones basadas en reglas. — [GitHub](https://github.com/tcpassos/agentes-enchente)
- **API-OpenAI-Python-Assistente-Desastres-Naturais** (RafaelLVaz). Push 2025-07-12. Chatbot GPT-4o mini para víctimas de desastres, de juguete o didáctico. — [GitHub](https://github.com/RafaelLVaz/API-OpenAI-Python-Assistente-Desastres-Naturais)
- Sin LLM: **Nimbus** (ProjetoNimbuss/nimbus-platform, **Apache-2.0**, 8★, push 2026-11-27, monitoreo pluviométrico en Pernambuco) — [GitHub](https://github.com/ProjetoNimbuss/nimbus-platform). **Alerta Seguro** (Davi-Pereira2z, 4★, académico, complemento a la Defesa Civil/SMS 40199 que "não emite alertas oficiais") — [GitHub](https://github.com/Davi-Pereira2z/Alerta-Seguro). **Vale Alerta SC** (junior-ramos-dev/valealerta-core: Gemini se usó para desarrollar, no en runtime, y la validación sigue siendo humana) — [GitHub](https://github.com/junior-ramos-dev/valealerta-core). Extensión AstrBot para desastres del sur de Brasil (h0ffmann, MPL-2.0, "not an official warning") — [GitHub](https://github.com/h0ffmann/astrbot_dw_ext_br_south_disaster)

**México / Colombia**

- **hack-conciencia** (SantiagoArias07). HTML/Vercel, **MIT**, 2★, creado 2026-06-05. Simulador de inundación urbana en CDMX. **Groq (Llama 3.3)** redacta los mensajes para la ciudadanía y para autoridades desde una función serverless. Sin la función se ven plantillas. Un agente Claude normalizó CSV y PDF de CONAGUA/SMN a JSON Schema. — [GitHub](https://github.com/SantiagoArias07/hack-conciencia)
- **Bluai** (DiegoCM1). TypeScript, 1★, push 2026-11-08. App de huracanes con LLaMA en el dispositivo (ExecuTorch) y chat RAG. — [GitHub](https://github.com/DiegoCM1/Bluai)
- **Terra Smart** (JesusHeriberto-TitoAlvarez/cloud-terra-smart). Flask, push 2026-01-15, país no indicado (README en español). Webhook de WhatsApp más **OpenAI** y monitor de inundación con Open-Meteo. No usa fuente oficial. — [GitHub](https://github.com/JesusHeriberto-TitoAlvarez/cloud-terra-smart)

**Argentina / Uruguay (sin LLM, pero leen feeds CAP oficiales)**

- **costasur-alertas-smn** (tiagotorres-mkt): una GitHub Action baja cada 30 min las alertas CAP del SMN y los avisos a corto plazo a `smn-alerts.json`, el mismo patrón que la edición estática de Kausay. — [GitHub](https://github.com/tiagotorres-mkt/costasur-alertas-smn)
- **ha-smn-cap** (alenielsen): feed CAP del SMN en Home Assistant. Advierte que expone la severidad CAP, "**no** color de alerta del SMN". — [GitHub](https://github.com/alenielsen/ha-smn-cap)
- **AlertaTemprana** (Hanzzel-corp): bot de Telegram con Open-Meteo y SMN. — [GitHub](https://github.com/Hanzzel-corp/AlertaTemprana). **inumet-bot** (Publicker, creado en 2019, README de 100 bytes, mínimo) — [GitHub](https://github.com/Publicker/inumet-bot)

### Inferences
- En Perú el ecosistema tiene dos mitades: los "republicadores fieles" sin IA (osrcmap, Observatorio Río Piura, alertas-fen, Kausay) y los "asistentes con LLM" de hackatón. Solo Perú al Día y VIGÍA combinan las dos cosas con salvaguardas medibles.
- El canal dominante es Telegram, porque es gratis y fácil. WhatsApp casi siempre está simulado, por los costos y la verificación de la Cloud API. Ningún repo de LatAm tiene un bot de WhatsApp en producción sobre avisos oficiales.
- La advertencia de avisos-pe sobre el bloqueo de SENAMHI a IPs de la nube o el extranjero importa para cualquier generador de Kausay que corra en GitHub Actions o Cloudflare.

### Gaps
- No encontré repos con LLM sobre IDEAM (Colombia), CEMADEN (Brasil), CONAGUA/SMN (México, salvo la normalización de datos en hack-conciencia), SMN Argentina, INUMET, Ecuador (INAMHI) ni Centroamérica. Las búsquedas `in:readme` para esos términos no devolvieron proyectos de este tipo.
- No pude verificar el papel del LLM en El Río Suena ni si Paty y Perú al Día tienen pruebas automatizadas de sus salvaguardas (no leí su código).
- El chatbot de WhatsApp con IA de Columbia Global Center Rio (Acari / Jardim Maravilha) existe como programa ([Columbia](https://globalcenters.columbia.edu/node/12093)), pero no encontré código público.

## 2. ¿Qué repos resumen o traducen alertas CAP (Common Alerting Protocol) con LLM?

### Takeaway
No hay ninguno en LatAm. Hay tres referencias no latinoamericanas reutilizables como patrón: un gateway CAP de Node.js que traduce sin tocar el original, una app que explica alertas de más de 25 agencias verificando cada número, y un gateway que resume alertas de ECCC/NWS con chequeo de anclaje y plantilla de respaldo.

### Cited Findings
- **cap-gateway** (andreibesleaga). JavaScript/Node.js, **MIT**, **archivado** ("Archived proof of concept (2024, deprecated)"), 3★, push 2026-10-21. Recibe CAP 1.2 en XML, lo valida contra `cap.xsd` (sin DOCTYPE) y, si no hay bloque `<info>` en inglés, **añade** una copia en `en-US` con los campos libres traducidos. "The original alert is never changed". Devuelve la cabecera `X-Translation: passthrough | translated | failed`, y en `failed` entrega la alerta tal como llegó. Motores: LibreTranslate, **LLM vía OpenRouter (cualquier API compatible con OpenAI, `LLM_MODEL`)**, DeepL, Microsoft, Yandex, MyMemory o stub. No es LatAm: reutilizable como patrón. — [GitHub](https://github.com/andreibesleaga/cap-gateway)
- **Moby** (Xlient). Python, **GPL-3.0**, 2★, push 2026-10-30. Reúne avisos de NWS, USGS, GDACS, JMA, MeteoAlarm y "national Common Alerting Protocol feeds", y los explica "in plain words with NVIDIA Nemotron". "The agency's own words are one tap away". Traduce a 17 idiomas y "Every number is checked against the original". Las etiquetas **Official** y **Unverified** separan avisos de agencias y reportes ciudadanos, que nunca tienen el estilo de un aviso oficial. El asistente cita fuentes y, si no cubren la pregunta, "Moby says so instead of guessing". No es LatAm. — [GitHub](https://github.com/Xlient/Moby)
- **weather-alert-llm-gateway** (manishreddy998). Python, sin licencia, creado y push 2026-11-03. Resume alertas reales de ECCC (GeoMet) y NWS con **Qwen2.5 3B en Ollama**. Lleva caché, timeout de 12 s, chequeo de anclaje ("Names the region?") y **plantilla de respaldo construida desde el texto oficial**. Resultado medido: las llamadas directas nombraban la región solo el **54 %** de las veces y el gateway el 100 %, pero 46 de 100 respuestas salieron por la plantilla. El autor reconoce que el chequeo "only checks the place name, not times or amounts". No es LatAm. — [GitHub](https://github.com/manishreddy998/weather-alert-llm-gateway)
- Kausay ya tiene la otra mitad del problema: **avisos-pe** genera CAP 1.2 validado a partir de SENAMHI, sin LLM — [GitHub](https://github.com/osrcmap/avisos-pe). El SMN argentino publica CAP oficial, que consumen costasur-alertas-smn y ha-smn-cap — [GitHub](https://github.com/alenielsen/ha-smn-cap).

### Inferences
- El patrón común "aditivo" (añadir una versión explicada o traducida junto al original, nunca reemplazarlo, y declarar si pasó, se tradujo o falló) es la forma más segura de meter un LLM en la cadena de un aviso oficial.
- El dato del 54 % de weather-alert-llm-gateway es la única cifra pública que encontré sobre cuántas veces un LLM pequeño se desvía del lugar oficial al resumir alertas. Aun con N chico, justifica no publicar resúmenes LLM sin validación.

### Gaps
- No encontré ningún repo que resuma CAP con LLM en español o portugués, ni que lo haga para SENAMHI, SMN, INUMET o CEMADEN.

## 3. Proyectos de hackatón de LatAm que usaron IA generativa para alerta temprana: ¿qué construyeron y el código es público?

### Takeaway
El código público de hackatón está en GitHub, no en Devpost ni en Space Apps: hack@latam 2026, SLAY HACKS 2026, hackatón UPN, Meta AI Developer Hackathon, WFP AFCIA LAC / AWS Agents for Humans, Abstracthon 2026 y Hackathon Concienc.IA (México). No verifiqué ningún proyecto de NASA Space Apps de LatAm con IA generativa para alerta de inundaciones con código público.

### Cited Findings
- hack@latam 2026, track Environment & Climate Risk: alerta de huaicos con Mistral + Telegram (Quebrada Quirio), MIT. — [GitHub](https://github.com/paul0610/hackaton-indies-prediccion-huaicos)
- SLAY HACKS 2026: VIGÍA (Gemini con herramientas + Telegram, Chosica), con evaluación de 30 preguntas. — [GitHub](https://github.com/jessicasb20/SLAY-HACK-VIGIA)
- Hackatón UPN (nov. 2026): Paty (Groq/Ollama, voz, consejos oficiales). — [GitHub](https://github.com/settt28/hackathon)
- Meta AI Developer Hackathon: Chaski Guardian (WhatsApp, Arequipa, es/en/qu). — [GitHub](https://github.com/fenyx144/chaski-guardian)
- WFP AFCIA LAC 2026 + AWS Agents for Humans: AMARU (Bedrock, Telegram, etiqueta IA por Ley 31814). — [GitHub](https://github.com/carlosmba12Peru/amaru-climate)
- AWS (Aviso Andino, SMS con Bedrock opcional y validador; el hackatón exacto no se nombra en lo que leí). — [GitHub](https://github.com/adletgamer/AvisoAndino)
- Abstracthon 2026 (Bolivia): El Río Suena (GloFAS + Open-Meteo, multilingüe con lenguas indígenas). — [GitHub](https://github.com/NeckHurtttt/birria-tech)
- Hackathon Concienc.IA (México): hack-conciencia (Groq Llama 3.3 para recomendaciones de inundación en CDMX). — [GitHub](https://github.com/SantiagoArias07/hack-conciencia)
- Devpost: "FloodWatch" (IA + WhatsApp para predecir inundaciones; no confirmé país ni repo) — [Devpost](https://devpost.com/software/floodwatch-dax703); "Floppy Guardian IA" (push, SMS y WhatsApp; sin país confirmado) — [Devpost](https://devpost.com/software/floppy-guardian-ia).
- NASA Space Apps: la búsqueda solo encontró un evento local 2025 en Ica sin detalle de proyectos ([Space Apps Ica](https://www.spaceappschallenge.org/2025/local-events/ica)) y un proyecto de 2020 para la costa peruana (TensorFlood, sin LLM) ([Space Apps 2020](https://2020.spaceappschallenge.org/challenges/confront/flood-ideas/teams/tensorflood-1)). Los proyectos peruanos de Space Apps 2026 que aparecieron en GitHub (muyuy, fieldshift-cajamarca, aynuqa-field-shift) son de rotación de cultivos, no de alertas.
- Hugging Face Spaces: casi vacío. `Azadeh/FloodGPT` (Gradio, MIT, último cambio 2024-07-29, solo `app.py`, función no verificada) — [HF](https://huggingface.co/spaces/Azadeh/FloodGPT). `eniniguez/alerta-inundaciones-camu` es un Space estático con el README por defecto — [HF](https://huggingface.co/spaces/eniniguez/alerta-inundaciones-camu). No hay Spaces sobre "senamhi" ni "cap-alert".

### Inferences
- La temporada El Niño 2026-2027 disparó una ola de prototipos peruanos con LLM, casi todos de 1 o 2 días de commits y sin mantenimiento después del hackatón. Sirven como catálogo de patrones, no como dependencias.

### Gaps
- No revisé galerías de Devpost proyecto por proyecto (Google Solution Challenge, UN-Habitat, Copernicus/ESA, WMO). Puede haber proyectos de LatAm con código que no aparecen en búsquedas de GitHub por nombre o README.

## 4. ¿Hay proyectos que usen quechua u otras lenguas indígenas con LLM/TTS para alertas?

### Takeaway
Ninguno difunde avisos oficiales en quechua con TTS o LLM de forma verificada. Hay interfaces traducidas a mano (Chaski Guardian, El Río Suena) y modelos TTS abiertos de quechua (Meta MMS, Hinantin). Los proyectos más cuidadosos excluyen el quechua a propósito hasta tener revisión de hablantes nativos.

### Cited Findings
- Chaski Guardian ofrece una interfaz en quechua (`qu` en `lib/i18n.tsx`), no en el texto de los avisos. — [GitHub](https://github.com/fenyx144/chaski-guardian)
- El Río Suena tiene el README en guaraní, runasimi (quechua) y ayoreo, y cita que en Asunción del Quiquibey (Beni) las alertas llegaron por WhatsApp y se difundieron por altavoces. — [GitHub](https://github.com/NeckHurtttt/birria-tech)
- VIGÍA: "Quechua and Aymara are not included… a mistranslated warning is worse than none, so they need review by native speakers first". PACHA-AGRO: quechua/aimara "pendientes de revisión lingüística". — [VIGÍA](https://github.com/jessicasb20/SLAY-HACK-VIGIA); [PACHA-AGRO](https://github.com/mvjg2005/PACHA-AGRO)
- Modelos TTS abiertos: **facebook/mms-tts-quz** (quechua cusqueño) y **mms-tts-quy** (ayacuchano), entre otras variantes (`qub`, `quf`, `quh`, `qul`, `quw`) y K'iche' (`quc`, Guatemala). La licencia de `mms-tts-quz` es **CC-BY-NC-4.0** (no comercial). — [HF](https://huggingface.co/facebook/mms-tts-quz); [HF búsqueda](https://huggingface.co/models?search=mms-tts-qu)
- `kawazZzaki/tts-quechua-cusquito`: Space con un servidor Flask que convierte texto en audio con `facebook/mms-tts-quz` (MIT). — [HF](https://huggingface.co/spaces/kawazZzaki/tts-quechua-cusquito)
- **hinantin/QuechuaTTS**: TTS de quechua (Raku), 6★, actualizado 2025-12-01. — [GitHub](https://github.com/hinantin/QuechuaTTS)
- Investigación: una tesis PUCP sobre sintetizadores de quechua chanka (Tacotron2, FastPitch, VITS, XTTS v2, unas 2.300 grabaciones) — [PUCP](https://tesis.pucp.edu.pe/items/0b935052-100f-4cd5-b63d-3c94b48259f4); un pipeline quechua-español con XTTS v2 y F5-TTS — [arXiv](https://arxiv.org/html/2604.13288v1).

### Inferences
- Un camino seguro para Kausay en quechua: frases fijas por nivel y por tipo de aviso, traducidas y validadas una vez por hablantes nativos, más audio pregrabado o generado offline con MMS y revisado. No conviene traducir en vivo con un LLM. La licencia NC de MMS es compatible con un servicio público no comercial, pero conviene revisarla.

### Gaps
- No verifiqué la calidad de MMS-TTS para la variedad del norte (Cajamarca o Lambayeque son las más cercanas a Piura). En Piura y Tumbes el quechua es minoritario, así que la prioridad es baja.

## 5. ¿Qué patrones usan para mantener intacto el mensaje oficial (plantillas, guardrails, citas, revisión humana)? ¿Qué podría reutilizar Kausay?

### Takeaway
Los patrones convergen: (1) la decisión de nivel es determinista y el LLM solo redacta; (2) el texto oficial se cita literal y queda a un clic; (3) cada salida del LLM pasa por un validador estricto (números, lugar, color, fechas) y, si falla, se usa una plantilla; (4) si falla la IA o la fuente, el sistema lo dice explícitamente; (5) se etiqueta qué es IA, oficial o no verificado; (6) hay humano en el circuito para acciones. Kausay ya cumple (1), (4) y (5) sin LLM. El salto con mejor relación valor/riesgo es un validador estilo AvisoAndino más un texto llano pregenerado y cacheado, sin dependencias.

### Cited Findings
- **Regla decide, LLM comunica**: AvisoAndino ("La IA no decide") — [GitHub](https://github.com/adletgamer/AvisoAndino); huaicos hack@latam ("La regla decide… el LLM entiende y comunica") — [GitHub](https://github.com/paul0610/hackaton-indies-prediccion-huaicos); agentes-enchente ("O LLM só narra") — [GitHub](https://github.com/tcpassos/agentes-enchente).
- **Validador post-LLM y plantilla de respaldo**: AvisoAndino (`invented_number`, `missing_color`, `missing_dates`, frases prohibidas, sin URLs, GSM-7/160) — [rewriteValidator.ts](https://github.com/adletgamer/AvisoAndino/blob/HEAD/packages/core/src/rewriteValidator.ts); weather-alert-llm-gateway (chequeo de región y plantilla desde el texto oficial) — [GitHub](https://github.com/manishreddy998/weather-alert-llm-gateway); Moby ("Every number is checked against the original") — [GitHub](https://github.com/Xlient/Moby).
- **Cita literal y original a un clic**: VIGÍA ("quoted word for word"), Moby ("agency's own words one tap away"), Perú al Día (la ficha indica el método y enlaza la fuente), cap-gateway ("original alert is never changed"). — [VIGÍA](https://github.com/jessicasb20/SLAY-HACK-VIGIA); [Moby](https://github.com/Xlient/Moby); [Perú al Día](https://github.com/Jccv26/atlas-el-nino-peru); [cap-gateway](https://github.com/andreibesleaga/cap-gateway)
- **Interpretaciones revisadas precompuestas**: Perú al Día deja que OpenAI "selecciona una de las interpretaciones revisadas para ese tipo de aviso" en lugar de redactar libremente, y reutiliza la explicación mientras la información siga vigente. — [GitHub](https://github.com/Jccv26/atlas-el-nino-peru)
- **No llamar al LLM cuando no hace falta**: Paty no consulta la IA si la pregunta no tiene relación con contenido oficial, y las emergencias salen siempre de una plantilla del backend. — [GitHub](https://github.com/settt28/hackathon)
- **Herramientas en vez de memoria**: VIGÍA da a Gemini 9 herramientas y prohíbe respuestas de memoria. Tiene evaluación con preguntas que incluyen "lo que no debe decir" (29/30). — [GitHub](https://github.com/jessicasb20/SLAY-HACK-VIGIA)
- **Verificar el audio**: Perú al Día contrasta el guion con la transcripción del audio TTS antes de publicarlo y, si no verifica, queda solo el texto. — [GitHub](https://github.com/Jccv26/atlas-el-nino-peru)
- **El silencio no es "todo bien"**: riesgo-bot avisa cuando SENAMHI lleva 2 h caído. avisos-pe distingue "fuente no disponible" de "no hay avisos" y lista `no_evaluables`. — [riesgo-bot](https://github.com/osrcmap/riesgo-bot); [avisos-pe](https://github.com/osrcmap/avisos-pe)
- **Etiquetado**: AMARU marca cada mensaje como generado por IA (Ley 31814) — [GitHub](https://github.com/carlosmba12Peru/amaru-climate). Moby separa Official de Unverified — [GitHub](https://github.com/Xlient/Moby).
- **Humano en el circuito**: Chaski Guardian ("A human always approves crew missions") — [GitHub](https://github.com/fenyx144/chaski-guardian).
- **Privacidad**: VIGÍA elimina teléfonos, correos y DNI antes de enviar a Gemini y no guarda fotos. — [GitHub](https://github.com/jessicasb20/SLAY-HACK-VIGIA)
- **Coste acotado**: Perú al Día limita el gasto (USD 6/mes), corre la IA solo en el publicador y sirve una copia pública cacheada. — [GitHub](https://github.com/Jccv26/atlas-el-nino-peru)

### Inferences

**Evaluación para Kausay (Node ≥20 ESM, cero dependencias npm, `node --test`)**

Reutilizable casi tal cual, sin dependencias (solo el patrón o el código, respetando licencias):
1. **Validador de reescritura de AvisoAndino (MIT)**: unas 50 líneas TS sin dependencias, salvo su helper GSM-7. Portable a un `.mjs` que valide cualquier texto llano generado: debe contener "SENAMHI", el nivel/color, el distrito y la vigencia exacta; no puede traer números fuera de los del aviso, URLs ni frases prohibidas ("no hay peligro", "cancelado"…). Esto vale incluso sin LLM, como test de regresión de las plantillas de `boletin.txt` y del widget.
2. **Plantillas fijas por tipo de aviso y nivel** (AvisoAndino `templates.ts`, MIT), con un test de longitud para SMS/WhatsApp. Kausay ya genera `boletin.txt`: se puede añadir una variante de 160 caracteres.
3. **Patrón aditivo de cap-gateway (MIT)**: si Kausay añade un texto llano generado por IA, publicarlo como campo aparte (p. ej. `explicacion_ia` con `metodo: "plantilla" | "llm-validado"`, modelo y fecha) junto al texto oficial intacto, con estado `passthrough/translated/failed`. Si Kausay publica CAP (avisos-pe muestra que es posible), añadir un `<info>` extra en lugar de modificar el original.
4. **Explicación pregenerada y cacheada en build** (patrón de Perú al Día): llamar al LLM solo en el script de edición (`scripts/collect-edition.mjs` / `release-edition.mjs`) con `fetch` nativo a una API compatible con OpenAI (sin SDK), una vez por aviso y por distrito y nivel distintos. Validar y, si falla, usar la plantilla. Guardarla en `data/v1/*.json`. La web y el widget nunca llaman al LLM, así que el coste es acotado y el sitio estático sigue funcionando. Mejor aún: "elegir entre interpretaciones revisadas" (un catálogo fijo y revisado por tipo y nivel) en lugar de redacción libre.
5. **Avisar el fallo de la fuente** (riesgo-bot / avisos-pe): Kausay ya muestra frescura y fuente. Verificar que distinga "SENAMHI no respondió" de "sin avisos" en la página, el JSON y `boletin.txt`.

Adaptable con más esfuerzo o fuera del alcance de cero dependencias:
- Bot de Telegram (riesgo-bot, VIGÍA): con `fetch` nativo y long polling es viable sin dependencias, pero necesita un proceso siempre encendido y en Perú (bloqueo de SENAMHI a IPs de la nube según avisos-pe), lo que choca con la edición estática. WhatsApp Cloud API exige plantillas aprobadas y verificación de negocio.
- Chat con herramientas al estilo VIGÍA: es el patrón correcto si algún día hay chat (el LLM solo con herramientas sobre `data/v1`, sin respuestas de memoria, con un set de evaluación tipo `preguntas.csv`), pero añade un backend, una clave y abuso que gestionar.
- TTS: la voz del navegador (Web Speech API, cero dependencias, usada por Paty y el proyecto de huaicos) puede leer `boletin.txt` sin IA generativa. El audio en quechua con MMS (CC-BY-NC) requiere un pipeline offline y revisión nativa.

No recomendado: traducción o reescritura en vivo con LLM sin validador, porque el gateway medido nombró mal la región en el 46 % de las llamadas directas. Tampoco conviene que el LLM decida o module el nivel.

Diferenciación de Kausay frente a lo encontrado: ningún repo calcula el nivel de aviso por distrito con polígonos oficiales para Piura y Tumbes y lo publica como JSON/CSV/widget abiertos. Los más cercanos son avisos-pe (por punto, todo el Perú, CLI), alertas-fen (por ciudad) y el Observatorio Río Piura (ríos). Ninguno de esos tres usa IA generativa.

### Gaps
- No leí el código de Paty, Perú al Día ni VIGÍA para confirmar que sus salvaguardas están implementadas y probadas como dice el README. En AvisoAndino sí verifiqué el código del validador y de las plantillas.
- No encontré evaluaciones públicas, más allá de los dos casos citados (VIGÍA 29/30 y gateway 54 % frente a 100 %), sobre la tasa de error de LLMs reescribiendo avisos en español.
- No verifiqué si SENAMHI tiene una política sobre la reproducción de avisos o su reescritura con IA, ni cómo aplica la Ley 31814 a un servicio ciudadano como Kausay.
