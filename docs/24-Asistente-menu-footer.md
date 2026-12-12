# Rediseño: menú, footer y asistente «¿Es cierto?» (2026-12-12)

## Qué cambió
- **Menú superior:** Inicio, ¿Quiénes somos? y Contactos de emergencia (en rojo). En celular es un menú desplegable. «Nosotros» y «¿Quiénes somos?» eran lo mismo: quedó una sola página.
- **Footer:** banda oscura con Fuentes y Datos: SENAMHI. «Fuentes» ya no está en el menú superior.
- **Inicio:** encabezado verde con el selector de distrito y el estado de la consulta.
- **Contactos de emergencia:** página propia (115, 116, 106, 105) con los mismos teléfonos del asistente.
- **«¿Es cierto?»:** ya no es una página. Es un asistente flotante abajo a la derecha, con texto o audio. Las direcciones `#/verificar`, `#/avisos` y `#/proyecto` redirigen.

## Cómo responde el asistente
1. **Con internet:** `POST /api/chat`. El servidor pide una consulta nueva a SENAMHI (avisos, ríos y próximas 2 horas; como mucho una por minuto y con tope de 15 s) y responde con esa edición. La respuesta muestra «En vivo · SENAMHI hh:mm» o «Última consulta».
2. **Sin internet o si el servidor falla:** responde en el navegador con los datos guardados (`shared/chat.mjs`), marcada «Sin conexión · datos guardados».
3. **Gemini** redacta solo con un contexto armado por el servidor (niveles por distrito de hoy y mañana, ríos cercanos, emergencias). `validator.mjs` (`validateFree`) descarta la respuesta si trae enlaces, frases tranquilizadoras o cifras que no estén en los datos; entonces responde la versión fija.
4. **Audio:** el navegador graba, lo convierte a WAV mono de 16 kHz (máx. 60 s) y Gemini lo escucha; la burbuja muestra lo que entendió. Necesita internet y `GEMINI_API_KEY`; sin eso el asistente lo dice.
5. **Revisar un mensaje:** contrasta un texto que circula con los avisos de SENAMHI (`verifier.mjs`); el veredicto lo decide el código, no Gemini.

## Flujo de la conversación
1. Solo un saludo («hola», «hola cómo estás», «buenas tardes») → «Hola, ¿cómo estás? ¿Qué necesitas saber el día de hoy?» y los botones Revisar un mensaje, Pronóstico de hoy, Estado de los ríos, Teléfonos de emergencia.
2. Saludo con pregunta («hola, ¿va a llover?») → se contesta la pregunta, sin botones.
3. Un botón o una pregunta → solo eso. Los tres botones de consulta se contestan con los datos, sin modelo; si la respuesta sería igual a la anterior dice «Sin cambios…».
4. Sin entender, o fuera del Fenómeno El Niño → «No te entiendo tu pregunta, recuerda nosotros respondemos a preguntas relacionadas al Fenómeno del Niño. En el Norte del Perú. ¿Qué necesitas saber el día de hoy?» y otra vez los botones (`NOT_UNDERSTOOD` en `shared/chat.mjs`).
5. Saludo, botones y «no te entendí» funcionan sin internet y sin clave de IA (`shared/chat.mjs`). Con IA, además, una respuesta de Gemini igual a la anterior se reemplaza por los datos fijos.

## Voz con Gemini
- **Clave:** `GEMINI_API_KEY` en `backend/.env` (ignorado por Git). Solo la lee el servidor; no está en el paquete del navegador ni en los registros.
- **Flujo:** el micrófono graba hasta 60 s (descartar o enviar) → WAV 16 kHz → Gemini lo escucha, la burbuja muestra lo que entendió → responde con texto y con la voz de Gemini (TTS).
- **Saludo por voz:** si lo que Gemini entendió es un saludo, un sí/no o un botón, la respuesta sale del texto fijo (saludo exacto y opciones), no del modelo.
- **Seguimiento:** el historial viaja con el audio; «¿y mañana?» se entiende con el tema y el distrito anteriores.
- **Fallos:** sin clave → «Ahora no puedo escuchar audios. Escribe tu pregunta.»; Gemini caído → «No pude escuchar el audio…»; sin micrófono o sin permiso → aviso con «Escribe tu pregunta». El campo de texto siempre queda disponible.
- **Antes de publicar:** `npm run gemini:check` lista los modelos que la clave puede usar y marca los del chat y la voz; con `-- --probe` hace una llamada mínima a cada uno. Los límites de uso se ven en aistudio.google.com/usage (pestaña Rate limit).

## Conversación (sin bucles)
- **Primera vez:** el chat abre con el saludo y los botones. Se guarda `kausay.chat.used` en el navegador; después abre vacío. Los botones vuelven solo bajo un saludo o un «no te entendí». «Revisar un mensaje» queda además como botón fijo en la cabecera.
- **Historial completo:** el cliente envía las últimas respuestas enteras (hasta 1200 caracteres); recortadas a 300 perdían la pregunta final y la comparación con la respuesta anterior.
- **Memoria:** el cliente envía los últimos turnos (`historial`). Con eso entiende «y mañana?», «y los ríos?», «y en Castilla?» y recuerda el distrito y el tema.
- **Preguntas de cierre:** cada respuesta termina con una pregunta distinta a las 3 últimas. «Sí» ejecuta lo ofrecido, «no» cierra con una frase breve.
- **Sin repetir:** si la respuesta sería igual a la anterior dice «Sin cambios…»; saludos, gracias y despedidas rotan sus variantes. Se muestra solo el día pedido (hoy o mañana).
- **Alcance:** todo lo que no sea el Fenómeno El Niño (lluvias, ríos, inundaciones, huaicos, emergencias) recibe la misma respuesta de «no te entiendo» con el menú. Aplica en el servidor, en el prompt de Gemini y sin conexión.

## Archivos
- `shared/chat.mjs` (+ `.d.mts`): distrito e intención de la pregunta, respuestas fijas, teléfonos.
- `backend/chat.mjs`: `POST /api/chat`, contexto para Gemini, límite por IP (12/min). `backend/gemini.mjs`: `chatReply` (acepta audio). `backend/validator.mjs`: `validateFree`.
- `backend/server.mjs`: ruta local y consulta en vivo. `backend/verifier-server.mjs`: misma ruta en Cloud Run (sin consulta en vivo: usa la última edición publicada). Firebase reenvía `/api/chat`; `Dockerfile` y `.gcloudignore` incluyen los archivos nuevos.
- `frontend/src/app/ui/chat-widget.*`, `core/chat.service.ts`, `core/audio.ts`; `ui/emergency-grid.ts`; páginas `emergencia` y `quienes-somos`.

## Pruebas
- Backend: `backend/test/chat.test.mjs` (distrito, respuestas, Gemini válido o inventando cifras, audio, consulta en vivo, límite de tamaño). Frontend: `chat.service.spec.ts` (con y sin internet) y `audio.spec.ts` (WAV).
- Probado en navegador con datos reales: «cual es el pronostico de piura hoy» respondió «En vivo · SENAMHI»; con la red cortada respondió con los datos guardados y el audio explicó que requiere internet.
- No probado con la API real de Gemini (no hay clave en este equipo): el audio está probado con un Gemini simulado.
