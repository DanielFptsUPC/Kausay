# Reporte de afectación (estilo noticia)

## Qué hace
Preguntas como «¿cuál es la ciudad o distrito más afectado por las lluvias hasta la fecha?», «reporte de las lluvias», «cuántos casos de dengue hay» o «pistas malogradas» devuelven una nota con titular:

- Departamento más golpeado y total de afectados y damnificados del año, con el mes de corte del registro.
- Los tres distritos con más afectados.
- Kilómetros de carretera dañada o destruida, por distrito.
- Casos de dengue del año y los distritos que lideran.
- Hoy: distritos con aviso fuerte o extremo de SENAMHI y ríos en alerta naranja o roja.
- Una línea de fuentes.

Si la pregunta nombra un lugar («reporte hasta la fecha de Sullana»), se agrega su puesto. El botón **Zona más afectada** del chat hace la misma consulta.

## Portal primero, internet después
1. `shared/report.mjs` arma la nota solo con `antecedentes.json` y la edición de SENAMHI. Funciona sin modelo y sin conexión (el navegador usa los antecedentes ya descargados).
2. Con modelo, el servidor agrega un párrafo «Según internet:» con lo que medios y fuentes oficiales cuentan y el portal no trae (desbordes recientes, pistas inundadas), más hasta 4 enlaces de fuentes. Si la búsqueda falla, no encuentra fuentes o responde «Sin información adicional», queda solo la nota del portal.
3. Por voz o con «Escuchar», se lee el titular y el inicio de la nota.

## Corrección de datos
- `BD_2026_Semestre_I.csv` llama al distrito `COD_UBIGEO` y no `COD. DISTRITO`: todo lo de 2026 quedaba fuera de `antecedentes.json`. Ahora se leen las dos columnas (69 distritos con daños en 2026).
- Nuevos campos por distrito y año: `carreteraKm` (destruida + afectada) y `puentes`. Un reporte con más de 150 km de carretera en un distrito se descarta como error de digitación (Corrales 2026: 264,9 km).
- Nuevo `emergenciasCorte` (`2026-06`): hasta qué mes llega el balance de daños.
- No se usan las viviendas de 2026: en ese archivo «destruidas» supera a los afectados.
- Para actualizar: `npm run datasets` y `node db/generate-seed.mjs`.

## Archivos
- `shared/report.mjs` (+ `.d.mts`): la nota. `shared/chat.mjs`: tema `reporte` y la opción del chat.
- `backend/chat.mjs`: complemento de internet (`REPORT_SEARCH_SYSTEM`), titular y fuentes en la respuesta (`titular`, `fuentes`).
- `backend/server.mjs` y `backend/verifier-server.mjs`: pasan los antecedentes al chat.
- `backend/scripts/import-datasets.mjs`: lectura de 2026 y campos nuevos.
- `frontend/src/app/core/chat.service.ts` y `ui/chat-widget.*`: titular sobre el mensaje y fuentes bajo cualquier respuesta que las traiga.

## Verificación
Backend 98 pruebas y frontend 24. La búsqueda en internet se probó con Gemini simulado; con la clave real devolvió 429 (cuota agotada) y la nota quedó solo con datos del portal.
