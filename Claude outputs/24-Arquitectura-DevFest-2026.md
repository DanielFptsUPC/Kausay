# Kausay en la Hackathon DevFest Lima 2026: arquitectura

10 de diciembre de 2026. La hackatón es el **sábado 12 de diciembre en San Marcos**, en una sola jornada, y la evalúa un panel de expertos. Exige **Gemini o Gemma, GitHub y Kaggle**. También permite usar AI Studio, Gemini API, Hugging Face, Google AI Edge, Python, JavaScript, Flutter, Android, Firebase y Cloud Run.

## La propuesta en una frase

**Kausay es la fuente verificable del aviso oficial de cada distrito de Piura. Gemini lee lo que circula en WhatsApp y lo contrasta con esa fuente. El código decide; la IA lee y explica.**

Esta propuesta reúne tres decisiones previas:
- La investigación del informe 23: Cielo ya conversa, el hueco está en llegar a la gente y en verificar, y la IA no puede tocar el nivel.
- El flujo de edición revisada que ya existe: `collect` → `review` → `approve` → sitio estático.
- Los lineamientos del PDF.

## Tracks

| Track | Qué lo justifica |
|---|---|
| **IA para Impacto Social** (principal) | Datos abiertos del Perú: API de SENAMHI y el dataset de dengue del MINSA en datosabiertos.gob.pe. Se alinea con los ODS 11 (ciudades resilientes), 13 (acción climática), 3 (salud) y 6 (agua). |
| **Aplicaciones de IA Multimodal** | El verificador acepta texto, una captura de WhatsApp o una nota de voz. |
| **IA Local e Inteligencia Edge** | Gemma corre en la laptop del operador como respaldo cuando no hay internet o se agota la cuota de Gemini. |
| Agentes de IA (opcional) | Un agente del COER con llamadas a funciones sobre los datos de la edición. Solo si sobra tiempo. |

## Arquitectura

```mermaid
flowchart LR
  subgraph F["Fuentes oficiales y abiertas"]
    S1["SENAMHI API<br/>avisos + hidrología"]
    S2["Polígonos SENAMHI<br/>(WMS)"]
    S3["datosabiertos.gob.pe<br/>dengue MINSA por distrito"]
  end
  subgraph P["Ruta de publicación · determinista"]
    C["Recolector Node<br/>collect-edition.mjs<br/>PC en Perú · cada 15 min"]
    E["Edición candidata<br/>SHA-256"]
    X["Explicación en lenguaje llano<br/>Gemini Flash → validador → plantilla<br/>respaldo: Gemma local"]
    R["Revisión humana<br/>release review/approve"]
  end
  subgraph G["Google Cloud / Firebase"]
    H["Firebase Hosting (CDN)<br/>páginas por distrito · edicion.json<br/>boletin.txt · widget · service worker"]
    V["Cloud Run · /api/verificar<br/>Gemini multimodal: extrae<br/>código: compara y da veredicto"]
  end
  subgraph K["Evidencia abierta"]
    KG["Kaggle<br/>dataset de ediciones + banco de mensajes<br/>notebook Gemini vs Gemma"]
    GH["GitHub<br/>código + node --test + banco"]
  end
  S1 & S2 & S3 --> C --> E --> X --> R --> H
  U["Vecina de Castilla<br/>radio · municipalidad · COER"] --> H
  U -- "texto, captura o audio viral" --> H -- "rewrite same-origin" --> V
  V -- "lee la última edición" --> H
  R -. "ediciones aprobadas" .-> KG
```

Hay tres rutas, y cada una puede fallar sin arrastrar a las otras:

1. **Lectura pública.** Va del CDN al teléfono, sin servidor ni base de datos. Si cae todo lo demás, sigue visible la última edición aprobada, y el service worker la conserva sin conexión.
2. **Publicación.** Recolectar, revisar y publicar ocurre una vez cada 15 minutos, como mucho. La IA solo entra al armar la edición y nunca en la página.
3. **Verificación.** Es la única ruta dinámica y la única con costo variable. Si falla, la página muestra el aviso oficial y el enlace a SENAMHI.

## Componentes

| # | Componente | Tecnología | Estado | Regla que lo protege |
|---|---|---|---|---|
| 1 | Recolector | Node 20 sin dependencias (`collect-edition.mjs`), Programador de tareas de Windows | **Existe** | SENAMHI no responde a servidores en la nube ni del extranjero, según avisos-pe. Por eso recolecta una PC en Perú. Cloud Run Job + Cloud Scheduler quedan como destino cuando se compruebe acceso desde GCP. |
| 2 | Nivel por distrito, ríos y boletín | `official-domain.mjs`, `geo.mjs` | **Existe** | Nunca pasa por un LLM. |
| 3 | Dengue por distrito | CSV del MINSA (datosabiertos.gob.pe) reducido sin conexión, con el patrón de `mapa-dengue-peru` | Nuevo, opcional | El portal bloquea scripts (HTTP 418), así que se descarga a mano antes del evento. Se etiqueta como «dato oficial + cálculo propio, no es alerta sanitaria». |
| 4 | Explicación en lenguaje llano | Gemini Flash vía `fetch` con salida estructurada (JSON schema), en `release-edition.mjs` | Nuevo | Elige de un catálogo revisado por nivel y peligro. Debe pasar el validador. Si falla, usa la plantilla. Se guarda como campo aparte con `metodo`, `modelo` y fecha. La revisión humana aprueba la edición con ese texto incluido. |
| 5 | Validador de textos | `.mjs` portado de `rewriteValidator.ts` de AvisoAndino (MIT) | Nuevo | Exige «SENAMHI», el nivel, el distrito y la vigencia. Rechaza números que no estén en los datos, URLs y frases como «no hay peligro». También corre sobre `boletin.txt` y el widget. |
| 6 | Respaldo local | Gemma (variante pequeña E2B/E4B) en la laptop con Ollama o llama.cpp. Variante Edge: MediaPipe LLM Inference de Google AI Edge | Nuevo | Se usa con la misma interfaz que Gemini y pasa por el mismo validador. Corre en la laptop del operador y **no** se descarga al teléfono del vecino: pesa gigas y en Piura falta señal. |
| 7 | Revisión humana | `npm run release -- review/approve` | **Existe** | La aprobación queda ligada al SHA-256. Una edición nueva exige otra aprobación. |
| 8 | Entrega | **Firebase Hosting**: el mismo `site/` que hoy va a Cloudflare, más `firebase.json` | Cambio pequeño | Se agregan páginas por distrito (`/d/<ubigeo>`) y un `sitemap.xml` para que Google las encuentre, que es el hueco que no resuelve el Observatorio. Se mantienen las cabeceras de seguridad de `release-edition.mjs`. |
| 9 | Verificador «¿Es cierto?» | Cloud Run (Node, sin dependencias), Gemini multimodal con JSON schema, rewrite `/api/verificar` desde Hosting | Nuevo | Ver la sección siguiente. |
| 10 | Banco de evaluación | 30–50 mensajes reales con su veredicto esperado: `node --test` en GitHub Actions y dataset y notebook en Kaggle | Nuevo | El pitch muestra cifras medidas, no promesas. |
| 11 | Agente COER (opcional) | Gemini con llamadas a funciones: `nivel_distrito`, `rio`, `dengue_distrito` | Opcional | Escribe un borrador del parte diario en el que cada cifra viene de una herramienta y lleva su enlace. Una persona lo revisa antes de difundirlo. |

## El verificador «¿Es cierto?», paso a paso

1. **Entrada.** La persona pega un texto, sube una captura de WhatsApp o graba una nota de voz de hasta 30 s.
2. **Limpieza.** El código borra teléfonos, correos y DNI antes de enviar nada a Gemini (patrón de VIGÍA). No se guarda la entrada del usuario.
3. **Extracción con Gemini.** Una sola llamada con `responseSchema` devuelve `{afirmaciones:[{distrito, rio, cifra, unidad, fecha, fuente_atribuida, tipo}]}`. Gemini no emite juicios.
4. **Veredicto en código.** El código compara cada afirmación con la última edición (`edicion.json`) y elige una de cuatro plantillas fijas:
   - **Coincide**, con el aviso o la estación y su hora.
   - **No hay aviso oficial que lo diga.**
   - **Contradice**: muestra el dato oficial con estación y hora.
   - **No pude leerlo**: remite al aviso oficial del distrito.
5. **Salida.** El veredicto, el enlace al distrito y un texto listo para reenviar por WhatsApp.

Se apaga con `KAUSAY_IA=off` y tiene un tope de instancias. Limita las consultas por IP y usa caché por hash de la afirmación, porque el mismo rumor llega miles de veces. Se prueba con estos casos reales:
- «SENAMHI anuncia 50 mm para Piura» (PerúCheck lo desmintió).
- «El río Piura llegó a 1.267», de Andina el 9 de diciembre, frente a 728 m³/s de SENAMHI sin estación ni hora.
- El video de la vía Piura–Chiclayo de 2017.

## Por qué escala

- **Lectura:** es estática en un CDN. Un pico de visitas solo mueve transferencia, sin cómputo. En el plan gratuito de Firebase, pasar la cuota de transferencia puede suspender el sitio. Para un piloto real se activa la facturación con una alerta de presupuesto.
- **Publicación:** una edición inmutable cada 15 minutos, sin importar cuántas personas la lean.
- **IA:** el costo crece con las verificaciones, no con las visitas. Cloud Run escala a cero y tiene techo. La caché por hash absorbe el rumor repetido.
- **Territorio:** agregar Tumbes, Lambayeque o todo el Perú es cuestión de configuración (polígonos y departamentos), no de código nuevo.
- **Canales, después de la hackatón:** Pub/Sub reparte cada edición aprobada a WhatsApp Business, SMS o radio, con consumidores idempotentes. El histórico de ediciones va a Cloud Storage con una regla de retención.

## Lo que rescato de la investigación

| De | Qué tomo | Qué dejo fuera |
|---|---|---|
| AvisoAndino (Perú, MIT) | Validador y plantillas de 160 caracteres | Su despliegue en Bedrock |
| VIGÍA (Perú) | Herramientas en lugar de memoria, limpieza de datos personales, banco de preguntas con respuestas prohibidas | El chat libre |
| Perú al Día (Perú) | IA solo al publicar, catálogo revisado, modo `--sin-ia`, tope de gasto | La narración en audio (fase 2) |
| avisos-pe y riesgo-bot (Perú) | Decir «SENAMHI no respondió» en vez de «todo bien»: Kausay ya muestra «Sin datos recientes» | CAP 1.2 (fase 2) |
| cap-gateway, Moby (fuera de LatAm) | La IA agrega texto sin tocar el original, y se comprueba cada número | — |
| GuíaVital (Ecuador) | Texto de salud fijo del MINSA y triaje en código | Cualquier diagnóstico |
| mapa-dengue-peru (Perú) | Leer el CSV del MINSA con Node sin dependencias | — |
| Estudio de Manabí, ISCRAM 2026, Apple | **Ningún LLM asigna el nivel**, nada de traducción en vivo, nada de resúmenes que mezclen distritos | Quechua generado |

## Plan para que se pueda probar en la hackatón

La hackatón permite llegar con código. Se construye todo antes del sábado y el evento sirve para probar con datos en vivo, medir y presentar.

**Jueves 10 y viernes 11: construir.**

| Bloque | Entregable | Prueba que lo demuestra |
|---|---|---|
| 1 | URL pública en Firebase Hosting con la edición aprobada; empieza la grabación de la crecida, una edición cada 15 min | La URL abre en Android; `publicacion.json` avanza |
| 2 | Validador y sus pruebas | Rechaza «80 mm» (`invented_number`) y pasa sobre `boletin.txt` |
| 3 | Banco de 30 mensajes reales con su veredicto esperado | Está en `node --test` y en Kaggle |
| 4 | Verificador en Cloud Run con Gemini y rewrite en Hosting | Veredicto correcto en ≥ 90 % del banco y **cero «coincide» falsos** |
| 5 | Captura y audio en el verificador | 5 capturas reales y 3 audios del banco |
| 6 | Explicación llana en la edición, con el validador en vivo | Si el texto falla, se publica la plantilla |

**Sábado 12: probar y presentar.**

| Bloque | Entregable | Prueba que lo demuestra |
|---|---|---|
| 1 | Gemma local como respaldo | El mismo banco con Gemma; la tabla Gemini vs Gemma va al notebook de Kaggle |
| 2 | Corrida con los avisos y caudales del día | El verificador responde con rumores nuevos que circulen ese día |
| 3 | Pitch | 3 minutos: rumor → veredicto → página del distrito sin conexión |

**Pruebas transversales:**
- `npm test` en verde.
- Android con el modo avión activado después de una visita.
- `load:test` contra la URL de Firebase.
- La medición del tiempo entre el aviso de SENAMHI y la edición publicada.

**Si falta tiempo, se corta en este orden:**
1. El agente COER.
2. El dengue.
3. Gemma.
4. El audio.

El mínimo que no se corta es la URL pública, el verificador con texto y el validador.

## Riesgos

| Riesgo | Mitigación |
|---|---|
| SENAMHI bloquea a Cloud Run | El recolector se queda en la PC de Piura. La nube solo sirve y verifica. |
| Wi-Fi del evento o cuota de Gemini | Resultados del banco precalculados, Gemma local y la edición en caché del teléfono |
| Los textos de IA se confunden con lo oficial | Campo aparte, etiqueta mínima y el texto oficial a un toque |
| Datos personales en capturas | Limpieza antes de Gemini, nada persistido, sin cuentas para el vecino |

## Texto para inscribir el proyecto (gdglima@gmail.com)

- **Nombre:** Kausay.
- **Tracks:** IA para Impacto Social (principal), Aplicaciones de IA Multimodal, IA Local e Inteligencia Edge.
- **Problema:** en Piura, los avisos oficiales de lluvia y caudal existen pero no llegan. gob.pe no enlaza el Observatorio de SENAMHI, los buscadores no muestran sus páginas y por WhatsApp circulan cifras falsas atribuidas a SENAMHI.
- **Solución:** una web estática por distrito, publicada desde datos abiertos de SENAMHI y del MINSA, que funciona sin conexión. Incluye un verificador en el que Gemini lee un mensaje, una captura o un audio, y el código lo contrasta con el aviso oficial vigente. La IA nunca decide el nivel.
- **Tecnologías:** Gemini API (multimodal, salida estructurada), Gemma local, Google AI Studio, Firebase Hosting, Cloud Run, Node.js, GitHub y Kaggle (dataset y notebook de evaluación).
