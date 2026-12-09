# V1 — Aviso oficial por distrito y modo público

Entrega: 4 de diciembre de 2026. Kausay 4.0.0 incluye V1 a V4.

## Qué cambia para la persona

La pantalla inicial pregunta por el distrito, no por la provincia. Muestra dos tarjetas, Hoy y Mañana, cada una con:

- el nivel (Extrema, Fuerte, Moderada o Sin aviso);
- el horario;
- la recomendación oficial de ese nivel;
- el número del aviso.

El distrito se recuerda en el celular y viaja en el enlace (`?d=200104`). Con «Usar mi ubicación», el distrito se elige solo.

Ejemplo real del 3 de diciembre (aviso 496): Piura, Castilla, Sullana y Tumbes están en Extrema. Veintiséis de Octubre y Huancabamba están en Fuerte, aunque sus provincias figuran en la lista del aviso.

## Cómo se calcula

1. SENAMHI ya no envía la capa WMS en el detalle del aviso. Kausay la arma con número, mapa del día y año: `viewparams=qry:496_1_2026`.
2. Para cada día de cada aviso de lluvia (título con «precipitación», «lluvia» o «tormenta», en singular o plural) pide los polígonos oficiales por WFS (`g_aviso:view_aviso`), recortados a Piura y Tumbes, sin los de «Nivel 1» (unos 300 KB).
3. Cruza esos polígonos con los 78 límites distritales oficiales (`data/districts.json`, fuente SENAMHI/INEI, 9.000 vértices). Cada distrito toma el nivel más alto que lo toca. El cruce tarda unos 250 ms por día.
4. Guarda el resultado por día. Solo lo vuelve a pedir si cambia el aviso o si pasaron 3 horas.
5. Si no hay polígonos, usa la lista de provincias y muestra «Hasta» el nivel del día. Nunca muestra «Sin aviso» antes de la primera consulta completa, con una copia de más de 30 minutos ni cuando falta el detalle de un aviso nuevo. En esos casos muestra «Sin datos recientes».

## Modo público

Se activa con `npm run public` o con `KAUSAY_PUBLIC=1`.

- Solo lectura. No existen `/api`, el formulario, el intermediario WMS ni el mapa con teselas.
- Responde con cualquier dominio. Escucha en `HOST`, que por defecto es `0.0.0.0`.
- Sirve los datos en `data/v1/` con compresión gzip y caché: `max-age=60, stale-while-revalidate=300, stale-if-error=86400`.
- Los archivos se preparan una vez por consulta y como máximo cada 30 s, nunca por visita.
- Seguridad de contenido sin dominios de teselas. Solo `widget.html` se puede insertar en otras webs.

## Archivos

`geo.mjs`, `fetch-json.mjs`, `public-data.mjs`, `scripts/fetch-districts.mjs` y `data/districts.json`. Cambian `senamhi.mjs`, `official-domain.mjs`, `server.mjs`, `public/index.html`, `public/official-forecasts.js` y `public/app.js`.

## Límites

- Un distrito apenas rozado por un polígono toma ese nivel. El criterio es conservador: puede exagerar en un borde, pero no omite.
- Los límites distritales están simplificados a unos 90 m.

## Verificación

- 43 pruebas correctas.
- Consulta real: 1 aviso, 3 días y 78 distritos por día, en 3 s.
- Comprobado en escritorio (1280 px) y celular (390 px): sin desbordes ni errores de JavaScript.
