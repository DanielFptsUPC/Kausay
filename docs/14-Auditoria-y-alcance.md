# Auditoría y alcance para uso masivo

3 y 4 de diciembre de 2026. Versión auditada: 0.6.0. Versión entregada: 4.0.0.

## Contexto

Piura vive un Niño Costero extraordinario. El ENFEN mantiene la alerta hasta febrero de 2027 ([Infobae, 1 dic.](https://www.infobae.com/peru/2026/12/01/el-enfen-mantiene-alerta-por-el-nino-costero-extraordinario-hasta-febrero-de-2027-y-preve-mas-lluvias/)). SENAMHI emitió el aviso 496 en nivel rojo para Tumbes y Piura entre el 3 y el 5 de diciembre ([Infobae, 2 dic.](https://www.infobae.com/peru/2026/12/02/senamhi-activa-alerta-roja-por-lluvias-extremas-en-tumbes-y-piura-y-advierte-precipitaciones-en-la-sierra/)). Ya hay casi mil damnificados y más de 500 viviendas inhabitables ([Infobae, 3 dic.](https://www.infobae.com/peru/2026/12/03/fenomeno-el-nino-golpea-piura-casi-1000-damnificados-y-mas-de-500-viviendas-inhabitables-tras-las-inundaciones/)), y fallas en el drenaje de la ciudad ([La República](https://larepublica.pe/politica/2026/12/03/ministerio-de-vivienda-recibio-tres-alertas-de-piura-por-fallas-en-los-sare-antes-de-las-inundaciones-hnews-160344)).

## Auditoría

**Qué hace este repositorio:** era una herramienta local para una sola computadora. Consulta los avisos de lluvia de SENAMHI cada 15 minutos, los muestra por provincia y guarda un archivo editable de eventos con sus fuentes. **Carga supuesta:** miles a decenas de miles de personas a la vez en los picos de alerta, casi todas desde el celular. La región tiene 2,1 millones de habitantes ([INEI](https://sistemas.inei.gob.pe/dir-segmentacion-ci/postcensal/prod/adjuntos/publicaciones/Presentacion_resultados.pdf)).

### Debe corregirse

1. **Nadie más podía abrirlo** (`server.mjs`: escucha en 127.0.0.1 y rechaza cualquier otro dominio)
   - **Qué es:** el servidor que entrega la página y los datos.
   - **Problema:** solo responde a la propia computadora, así que no sirve para el público.
   - **Arreglo:** modo público de solo lectura (`--public`). **Hecho en 1.0.**
   - **Si no se hace:** Kausay no llega a nadie.
2. **Las escrituras solo se protegían con la cabecera Origin** (`server.mjs`, POST/PUT `/api/events`)
   - **Qué es:** el formulario del archivo de eventos.
   - **Problema:** un script que no sea un navegador puede falsificar la cabecera Origin. Publicado así, cualquiera podría escribir en el archivo.
   - **Arreglo:** en modo público no existe `/api`. El archivo editable queda solo en la versión local. **Hecho en 1.0.**
   - **Si no se hace:** se corrompe el archivo apenas se publica.
3. **El mapa oficial había dejado de dibujarse** (`senamhi.mjs`, `normalizeWarning`)
   - **Qué es:** la capa de peligro de cada día del aviso.
   - **Problema:** SENAMHI dejó de enviar `wmsUrl` y `wmsLayer` y ahora envía `pmtilesUrl` y `mapNumber`. La capa quedaba vacía sin dar ningún error.
   - **Arreglo:** se arma la capa con número de aviso, mapa del día y año (`qry:496_1_2026`). Comprobado contra el WMS oficial. **Hecho en 1.0.**
   - **Si no se hace:** no hay mapa ni cruce por distrito.
4. **Solo respondía por provincia** (`official-domain.mjs`, `selectDays`)
   - **Qué es:** la lista de provincias que publica SENAMHI con el nivel máximo del aviso.
   - **Problema:** toda la provincia de Piura aparecía en Extrema. Según los polígonos oficiales, Veintiséis de Octubre está en Fuerte. La recomendación mostrada era la del nivel máximo, no la del lugar.
   - **Arreglo:** nivel por distrito a partir de los polígonos oficiales y recomendación de ese nivel. **Hecho en 1.0.**
   - **Si no se hace:** se repite lo que ya publica SENAMHI y se exagera el nivel en algunos distritos.
5. **Más de 20 avisos de lluvia bloqueaban toda la actualización** (`senamhi.mjs`, `rainy.length<=20`)
   - **Qué es:** un control contra cambios de formato.
   - **Problema:** en un evento extremo SENAMHI puede publicar más de 20 avisos en el país. Entonces se detenía toda la consulta.
   - **Arreglo:** límite de 80. **Hecho en 1.0.**
   - **Si no se hace:** Kausay se apaga justo cuando más se necesita.
6. **El intermediario WMS podía usarse para saturar a SENAMHI** (`map-3d-domain.mjs`, `wmsUpstream`)
   - **Qué es:** el servidor pide imágenes a SENAMHI para el mapa 3D.
   - **Problema:** acepta cualquier encuadre. Expuesto al público, cada visitante podría generar consultas nuevas a SENAMHI.
   - **Arreglo:** esa ruta no existe en modo público. **Hecho en 1.0.**
   - **Si no se hace:** se carga a la fuente oficial y puede bloquearse el acceso.
7. **Teselas de OpenStreetMap y 3D por defecto** (`public/live-map.js`, `terrain-map.js`)
   - **Qué es:** el mapa con relieve.
   - **Problema:** la [política de teselas de OSM](https://operations.osmfoundation.org/policies/tiles/) prohíbe el uso intensivo. Además, el 3D descarga mucho en un celular.
   - **Arreglo:** el mapa detallado solo existe en la versión local, se carga bajo demanda y abre en 2D. El público usa un mapa propio en SVG. **Hecho en 1.0 y 3.0.**
   - **Si no se hace:** bloqueo de teselas y páginas lentas en la peor señal.
8. **La consulta dependía de una PC encendida**
   - **Qué es:** el ciclo de consulta cada 15 minutos.
   - **Problema:** la última consulta guardada era del 11 de noviembre. Además, Piura sufre cortes de luz.
   - **Arreglo:** exportación estática para un CDN y un recolector que reescribe los datos después de cada consulta. **Hecho en 4.0.** Falta elegir dónde se ejecuta, que debe estar en Perú.
   - **Si no se hace:** datos viejos en plena emergencia.

### Conviene corregir

9. **Sin caché ni compresión, y cada pestaña consultaba cada 60 s**
   - **Problema:** cada visita pedía el JSON completo con `no-store`.
   - **Arreglo:** gzip (13 KB pasan a 2,4 KB), `max-age=60`, `stale-if-error` y archivos preparados como máximo cada 30 s. **Hecho en 1.0.**
10. **Registros de consultas sin límite** (`senamhi-requests.jsonl`)
    - **Arreglo:** rotación a los 5 MB. **Hecho.** El archivo histórico de versiones sigue creciendo; a ritmo de temporada son unos pocos MB.
11. **Textos de ayuda que van contra AGENTS.md**
    - **Problema:** líneas de estado vacío, pie de figura, «Probabilidad numérica no publicada», lema del pie de página y la captura de Windy.
    - **Arreglo:** eliminados. **Hecho.**
12. **Sin pruebas del modo público ni del cruce por distrito**
    - **Arreglo:** 11 pruebas nuevas. Hay 43 en total. **Hecho.**
13. **Descarga oficial duplicada al sumar otra fuente**
    - **Arreglo:** `fetch-json.mjs` es compartido por los avisos y los ríos. **Hecho.**

### Opcional

14. Agregar `.playwright-mcp/` y `dist/` a `.gitignore`. **Hecho.**

**Veredicto (sobre 0.6.0):** no apto para uso masivo. Había que corregir primero 1, 3 y 4.

**Código sobrante eliminado:** la ruta `/api/official-forecasts`, los selectores CSS sin uso y el bloque de Windy. El mapa detallado ya no carga en el arranque.

**No revisado:** `backups/`, `docs/arquitectura.html`, los scripts del hito 1, el funcionamiento interno del relieve 3D, celulares de gama baja reales y la disponibilidad de SENAMHI durante 7 días seguidos.

### Revisión independiente de 4.0

Dos revisiones automáticas, una de seguridad y otra de lógica de datos, leyeron todo el código nuevo. Todo lo que encontraron quedó corregido, y cada caso tiene su prueba.

15. **Una dirección inválida apagaba el servidor** (`server.mjs`)
    - **Problema:** una visita a `//` lanzaba un error fuera del bloque protegido y cerraba el proceso. Bastaba poner una imagen con esa dirección en cualquier página.
    - **Arreglo:** responde 400. **Hecho.**
16. **Una copia vieja se mostraba como actual** (`public/official-forecasts.js`, `public/widget.js`, boletín, CSV)
    - **Problema:** sin señal, el service worker entrega la última copia, que dice `stale:false`. La página mostraba «Consultado» y «Hoy: Sin aviso» aunque la copia tuviera días. Pasaba lo mismo si faltaba el detalle de un aviso nuevo.
    - **Arreglo:** hay una regla compartida. Si pasaron más de 30 minutos sin consulta, o si hay un aviso listado sin ninguna copia, nunca se afirma «Sin aviso»:
      - las tarjetas muestran «Sin datos recientes» en gris;
      - el estado dice «Sin actualizar desde…»;
      - WhatsApp comparte solo el enlace.
      **Hecho.**
17. **Se ignoraban los avisos con «LLUVIA» en singular** (`senamhi.mjs`)
    - **Problema:** el filtro exigía «LLUVIAS». El índice real ya traía «LLUVIA EN LA SELVA (EXTENSIÓN DEL AVISO 491)», y nunca se descargó.
    - **Arreglo:** acepta singular y plural. **Hecho.**
18. **Si fallaban los avisos de ríos, se perdían las lecturas nuevas** (`rivers.mjs`)
    - **Arreglo:** los avisos hidrológicos tienen su propio manejo de errores. Se conservan los anteriores y la actualización queda como parcial. **Hecho.**
19. **Tendencias de ríos engañosas** (`rivers.mjs`)
    - **Problema:**
      - en un nivel medido en m.s.n.m., subir un metro en 6 h salía como «estable»;
      - de 0 a 400 m³/s no salía «subiendo»;
      - después de un hueco de días se comparaba con un dato viejo.
    - **Arreglo:**
      - banda de ±0,10 m para niveles;
      - toda subida desde cero cuenta;
      - solo se compara con el dato de hace 6 h, con 1 h de margen;
      - los niveles se muestran con dos decimales.
      **Hecho.**
20. **Un aviso de río vigente desaparecía del boletín si la estación dejaba de transmitir** (`official-domain.mjs`)
    - **Arreglo:** el aviso oficial cuenta mientras esté vigente; la lectura vieja, no. **Hecho.**
21. **A las 23:59, «hoy» quedaba sin aviso** (`official-domain.mjs`)
    - **Arreglo:** el minuto 23:59 cuenta como parte del día. **Hecho.**
22. **Salía «Hasta extrema» aunque el nivel fuera exacto.** Ocurría cuando un acierto exacto de nivel 4 coincidía con otro aviso provincial de nivel 3. **Hecho.**
23. **Una respuesta cortada a mitad no se reintentaba** (`fetch-json.mjs`). **Hecho.**
24. **Un corte de luz podía impedir que el recolector arrancara** (`fetch-json.mjs`, `senamhi.mjs`)
    - **Arreglo:** la escritura usa `fsync`. Si el historial queda ilegible, se guarda aparte sin borrarlo y se empieza uno nuevo. También se reconoce «setiembre». **Hecho.**
25. **Otra web podía usar la API local** (solo en la versión local)
    - **Arreglo:** se rechazan las llamadas a `/api/` que vienen de otros sitios. **Hecho.**

## Alcance

**Kausay responde una pregunta: ¿qué nivel oficial de aviso tiene mi distrito hoy y mañana, y cómo están los ríos cerca?**

Para quién:

- **Residentes:** usan el celular con mala señal y comparten por WhatsApp. El 90,7 % se conecta por celular ([Ipsos](https://www.ipsos.com/es-pe/node/724226)).
- **Radios, medios y grupos de Facebook:** boletín de texto y widget.
- **Municipios, COER y voluntariado:** CSV por distrito y día, y enlaces por distrito.

### No objetivos (ya los cubren otros)

| Qué | Quién |
|---|---|
| Reportes ciudadanos de calles y puntos críticos | [Aguaita](https://aguaita.pe/), [FenReport](https://fenreport.netlify.app/) |
| Índice o alertas propias | [Amaru](https://amaruapp.com/) |
| Directorio de emergencias | [Alerta Piura](https://alertapiura.com/) |
| Alertas al celular | SISMATE ([cómo activarlo](https://www.infobae.com/peru/2026/01/09/sismate-alerta-por-lluvias-en-la-costa-como-activar-el-cell-broadcast-para-recibir-los-mensajes-de-emergencia/)) |
| Obras de drenaje y defensa del río | [ANIN](https://www.gob.pe/institucion/anin/noticias/1412429-anin-logra-viabilidad-de-proyecto-de-drenaje-pluvial-para-piura-castilla-veintiseis-de-octubre-y-catacaos) |

Kausay no emite alertas ni pronósticos propios. No recibe reportes ni datos personales.

### Diferenciales

1. **Nivel oficial por distrito (78)** calculado con los polígonos de SENAMHI. La Defensoría pidió mapas de peligro a nivel de sector ([NP 313-2026](https://www.defensoria.gob.pe/wp-content/uploads/2026/06/NP-313-2026.pdf)).
2. **La recomendación oficial del nivel del distrito**, no la del máximo del aviso.
3. **Trazabilidad:** respuestas originales, versiones y huellas SHA-256.
4. **Difusión:** enlace por distrito, mensaje para WhatsApp, boletín para radio y widget.
5. **Datos abiertos:** CSV, JSON y estado, con licencia CC BY.
6. **Liviano y resistente:** 2,4 KB por actualización, funciona sin conexión y se sirve desde un CDN.

### Versiones

| Versión | Qué agrega | Nota |
|---|---|---|
| 1.0 | Aviso por distrito, modo público, caché, compresión y arreglo del mapa oficial | [[15-V1-aviso-por-distrito]] |
| 2.0 | Ríos (PHISIS) y avisos hidrológicos vigentes | [[16-V2-rios]] |
| 3.0 | Mapa propio de distritos, boletín y mensaje para WhatsApp | [[17-V3-mapa-y-difusion]] |
| 4.0 | Exportación estática, service worker, datos abiertos, widget, estado y prueba de carga | [[18-V4-resiliencia]] |

### Después

- **Despliegue:** recolector en Perú y CDN. Requiere tu decisión de proveedor y dominio.
- **Activación de quebradas** por distrito (capa `g_acti_quebrada`).
- **Historial de la temporada** por distrito: los polígonos de avisos pasados siguen disponibles en SENAMHI.
- **Canal de difusión automática** por WhatsApp o Telegram. Tiene costo y exige moderación.
- **Validación de 7 días** de disponibilidad y una prueba con vecinos.
