# CercaPerú: situación al 11 de diciembre de 2026

Revisado el 11/12/2026 a las 13:00. Recorrí el sitio en el navegador y consulté su API pública. https://cercaperu.com/

## Qué es

Es una iniciativa ciudadana independiente. Según su propio `llms.txt` la lidera Paul Siccha. Reúne en un mapa:

- **Ayuda local:** puntos de acopio, voluntariado, recursos y donaciones, por departamento, provincia y distrito. Las fichas se publican al enviarse; solo las que llevan la marca «Verificado por Cerca Perú» pasaron por revisión.
- **Riesgos y vías:** reportes ciudadanos de inundaciones, huaicos y estado de vías. Vencen si nadie los confirma.
- **Lluvias y alertas:** avisos de SENAMHI y pronóstico de Open-Meteo.
- **Clima y mar:** El Niño costero con datos del ENFEN, NOAA y Open-Meteo.
- **Minuto a minuto:** cronología de reportes y nuevas fichas.
- **Otros:** una guía de preparación, un bot de WhatsApp («Ali»), la descarga de fichas en CSV para usar sin conexión, una API REST abierta y un servidor MCP con cuatro herramientas de lectura.

Técnica:
- Está hecha en Next.js, detrás de Cloudflare, con service worker.
- Ubica la zona por ubigeo en la dirección: `?prov=2001` abrió directo en la provincia de Piura.
- El repositorio público de su MCP (`paulsiccha/cercaperu-mcp`) se creó el 28/11/2026 y no tiene licencia.
- No encontré cobertura en prensa.

## Estado medido en su API (11/12, 13:04)

| Parte | Estado |
|---|---|
| Avisos de SENAMHI | **No disponibles** (`disponible: false`, `avisos: []`). Aun así, la página dice: «Ningún aviso vigente menciona Piura en su texto». |
| ENFEN | No conectado automáticamente (`enfen: null`); remite a su sitio. |
| Pronóstico Open-Meteo | Conectado: 100,6 mm hoy en Piura, marcado como modelo referencial. |
| Fichas de ayuda | 6 activas en todo el Perú: 4 en Piura y 2 en Lima para Piura. Solo 1 verificada; la última es del 6/12. |
| Reportes de riesgos y vías | 0 vigentes en Piura. |
| Minuto a minuto | 13 entradas: reportes verificados en Paita y Castilla, estado de vías y acopios. |
| Sin conexión | No muestra alertas guardadas «por seguridad». Dos veces mostró la pantalla «Sin conexión» con red disponible. |

Su recolección de SENAMHI corre en la nube. Anoche, Kausay, que recolecta desde una PC en Perú, tenía los avisos 506 y 510 con nivel extremo en 48 distritos de Piura. Coincide con lo que ya habíamos visto: SENAMHI no responde a servidores en la nube.

## Frente a Kausay

| | CercaPerú | Kausay |
|---|---|---|
| Foco | Coordinar ayuda ciudadana y reportes colaborativos | Aviso oficial por distrito, ríos y verificación de rumores |
| Avisos de SENAMHI | Caídos ahora; la zona se deduce del texto del aviso («podría incluir tu zona») | Nivel exacto por distrito con los polígonos oficiales; recolector en Perú |
| Ríos | Sin caudales de SENAMHI | 15 estaciones con su alerta y tendencia |
| Sin conexión | No muestra alertas | Muestra la última edición e indica su antigüedad |
| Pronóstico | Open-Meteo con milímetros (referencial) | Solo el aviso oficial |
| Datos abiertos | NOAA y Open-Meteo | PNDA (INDECI, SUNASS, dengue) y Geo Perú (CENEPRED) |
| IA | Bot de WhatsApp «Ali» (no probé qué hace) y MCP para agentes | Gemini extrae; el código decide; validador de textos |

## Qué significa para Kausay

1. **Se complementan; no compiten.** CercaPerú resuelve *dónde ayudar*; Kausay, *qué dijo SENAMHI para mi distrito y si un rumor es cierto*. Kausay podría darle los avisos por distrito que hoy no logra mostrar, y CercaPerú podría aportar sus fichas de acopio a la página del distrito. Contactar al responsable es decisión tuya.
2. **Evidencia para el pitch.** Una plataforma ciudadana nueva no logra consumir SENAMHI desde la nube y termina diciendo que ningún aviso menciona Piura en plena alerta extrema. Es el riesgo que Kausay evita con el recolector en Perú, «Sin datos recientes» en lugar de «Sin aviso», y los polígonos oficiales.
3. **Ideas que vale tomar:**
   - API abierta y MCP para agentes, que encaja con el track de Agentes.
   - Reportes ciudadanos que vencen solos.
   - La zona por ubigeo en la dirección (Kausay ya usa `?d=`).
   - La descarga en CSV para trabajar sin conexión.
4. **En el jurado:** si CercaPerú también se presenta, la diferencia debe quedar clara en la primera frase. Kausay es la fuente verificable del aviso oficial; CercaPerú, el directorio de ayuda.

## No revisado

- Qué hace el bot «Ali».
- El contenido completo de las fichas: tienen coordinador y teléfono, y no los copié.
- El tráfico del sitio.
- Si el corte de SENAMHI es permanente o de hoy.
