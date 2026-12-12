# Chat: conversación, internet y voz con Gemini

## Qué cambió
- **Conversación**: el widget envía los últimos 6 mensajes (`historial`) y Gemini interpreta preguntas de seguimiento («¿y mañana?»).
- **Portal primero**: responde con los datos del portal (avisos, ríos, nowcasting). Si Gemini marca `suficiente: false`, busca en internet.
- **Internet**: `searchWeb` usa Google Search grounding y devuelve una respuesta que empieza con «Según internet:» y hasta 4 fuentes https, que el chat muestra como enlaces. Solo temas de lluvias, ríos, inundaciones, huaicos, El Niño, salud y preparación en Perú; los datos oficiales del portal prevalecen. Sin fuentes responde «No encontré información confiable en internet sobre eso.».
- **Voz**: el audio del usuario lo entiende Gemini. Si el usuario habló, la respuesta vuelve también como audio (`speak`, Gemini TTS, WAV 24 kHz) y se reproduce sola. Cada respuesta tiene un botón Escuchar/Detener (`POST /api/chat {leer}`); si falla, usa `speechSynthesis` del navegador.

## Configuración (`backend/.env`)
| Variable | Valor por defecto |
|---|---|
| `GEMINI_API_KEY` | obligatoria para audio, internet y voz |
| `KAUSAY_GEMINI_MODEL` | `gemini-2.5-flash` |
| `KAUSAY_GEMINI_TTS_MODEL` | `gemini-2.5-flash-preview-tts` |
| `KAUSAY_GEMINI_VOICE` | `Kore` |
| `KAUSAY_IA=off` | apaga todo Gemini |

Sin clave el chat sigue respondiendo con los datos fijos del portal.

## Verificación
Backend 82 pruebas y frontend 16, con Gemini simulado. No se probó contra la API real (sin clave en esta máquina).

CSP: se agregó `media-src 'self' blob:` en `server.mjs` y `release-edition.mjs` para reproducir el audio.

## Flujo de conversación
- `smallTalk` (shared/chat.mjs): saludo, gracias, despedida y «quién eres» se contestan al instante, en el navegador y en el servidor, sin gastar una consulta al modelo. «Hola, ¿cómo estás?» responde «Hola, ¿cómo estás? ¿Qué necesitas saber el día de hoy?».
- Lo que no se entiende responde «No te entendí bien. ¿Qué necesitas saber el día de hoy?» en vez de repetir el pronóstico de Piura.
- Las opciones (Pronóstico de hoy, Estado de los ríos, Teléfonos de emergencia, Revisar un mensaje) se muestran después de cada respuesta, para que la conversación nunca quede sin salida.
- Había un backend arrancado con el código anterior, que contestaba el mismo pronóstico a todo; hay que reiniciarlo tras cambiar shared/ o backend/.
