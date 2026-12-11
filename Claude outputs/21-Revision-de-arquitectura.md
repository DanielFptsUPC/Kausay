# Revisión de arquitectura de Kausay 4.0

10 de diciembre de 2026. Esta revisión no cambia código.

## Veredicto

No es un HTML monolítico. El archivo grande, `docs/arquitectura.html` (14.657 líneas), es un diagrama generado con archify de la **versión 0.6**: ya está desactualizado y no forma parte de la app.

La app tiene unas 1.850 líneas de JavaScript en 22 módulos, sin dependencias externas. La página `public/index.html` tiene 218 líneas.

El problema real son dos acoplamientos:

1. **Un solo proceso hace cuatro trabajos:** recolector de SENAMHI, servidor web, armado de los datos públicos y API local del archivo con intermediario WMS (`server.mjs`).
2. **Una sola página tiene dos productos:** el aviso público y el archivo editable local, que viene de la versión 0.3.

## Cómo está hoy

```
SENAMHI (avisos, hidrología)
   │  cada 15 min
   ▼
server.mjs ──────────────────────────────┐
 ├ senamhi.mjs, rivers.mjs (conectores)   │ data/*-cache.json, archive, logs
 ├ public-data.mjs → data/v1/*.json, csv, boletín
 ├ /api/* (solo local): archivo, WMS      │ data/store.json
 └ archivos de public/
   ▼
index.html + app.js
 ├ official-forecasts.js  → aviso por distrito, ríos, mapa SVG   (producto público)
 ├ app.js, forecasts.js   → archivo de eventos y editor          (solo local)
 └ live-map.js, terrain-map.js + vendor → mapa OSM/3D             (solo local)

Compartido servidor ↔ navegador: official-domain.mjs, geo.mjs, forecast-rules.mjs
scripts/build-static.mjs --refresh: consulta una vez y escribe dist/ (recolector de una sola pasada)
```

| Capa | Archivos | Líneas | Usa el público |
|---|---|---|---|
| Conectores | senamhi, rivers, fetch-json | 271 | sí, vía data/v1 |
| Dominio compartido | official-domain, geo | 167 | sí |
| Servidor y datos públicos | server, public-data | 199 | sí |
| Página pública | official-forecasts, district-map, icons, widget, sw | 272 | sí |
| Archivo de eventos (v0.3) | model, forecast-rules, app.js, forecasts.js, parte de index.html | ~270 | **se descarga, pero no se usa** |
| Mapa OSM/3D (v0.5–0.6) | live-map, terrain-map, live-map-domain, map-3d-domain, map-wms-proxy, vendor | ~310 + vendor | no |
| Scripts del hito 1 | collect-hito1, official-report | 97 | no |

## Lo que está bien

- **El dominio se comparte entre servidor y navegador.** `official-domain.mjs` y `geo.mjs` calculan el nivel por distrito una sola vez, con las mismas reglas en ambos lados.
- **Los datos se preparan una vez por consulta, no por visita.** Ya existe la exportación estática para un CDN.
- **No tiene dependencias.** Las escrituras son atómicas, hay reintentos con `Retry-After`, los registros rotan y pasan 43 pruebas.
- **El modo público elimina la escritura y el intermediario WMS.** El CSP es estricto.

## Problemas, por orden de impacto en P0 (publicar) y V5

### 1. El recolector vive dentro del servidor web
- **Dónde:** `server.mjs`, `refreshAll` y `setInterval`.
- **Problema:** para publicar en un CDN igual hay que dejar `server.mjs` encendido. El recolector y la web se caen juntos.
- **Arreglo:** el recolector ya existe: `build-static --refresh`. Hay que correrlo cada 15 minutos en una máquina en Perú con disco persistente (el caché, el historial de versiones y el contador de fallos viven en `data/`) y sincronizar `dist/` con el CDN. `server.mjs` queda para uso local. Un runner efímero como GitHub Actions no sirve: corre fuera del Perú y pierde `data/` en cada corrida.
- **Si no se hace:** la publicación depende de que esta PC esté encendida.

### 2. Dos productos en una sola página
- **Dónde:** `public/index.html` (vista `#events-view`, `editor-dialog` y el formulario de unas 55 líneas), `app.js` (unas 120 de sus 141 líneas son del archivo), `forecasts.js` y `forecast-rules.mjs`, que están en `PUBLIC_ASSETS`.
- **Problema:** cada visitante descarga el editor y además hace un pedido a `api/data` que siempre falla en público. El rediseño V5 (estado grande, pestañas) tendría que esquivar ese código.
- **Arreglo:** dos entradas. `index.html` queda solo con aviso, ríos, mapa y emergencias. `archivo.html` queda solo local, con el archivo, los dialogs y el mapa OSM/3D. Así `app.js` pasa a ser solo del archivo.
- **Si no se hace:** V5 se construye encima de código que el público no usa.

### 3. Código heredado de la versión 0.x
- **Qué:** el archivo de pronósticos (v0.3) y el mapa OSM/3D con su intermediario WMS (v0.5–0.6), con Leaflet y MapLibre en `vendor/`.
- **Problema:** unas 580 líneas y librerías de terceros que el producto público no usa, con sus pruebas (`events`, `forecasts`, `live-map`, `map-3d`).
- **Decisión pendiente (Daniel):** conservarlos como herramienta local en `archivo.html` o borrarlos. Si el archivo de eventos no entra en la demo, borrarlos simplifica todo. Git los conserva.

### 4. Código muy denso
- **Dónde:** `senamhi.mjs` está escrito sin espacios, como minificado, con líneas de hasta 618 caracteres. En `app.js` hay plantillas HTML de hasta 1.601 caracteres en una sola línea. Más de 140 líneas superan los 160 caracteres.
- **Problema:** cuesta revisar y cambiar justo el conector más crítico.
- **Arreglo:** formatear `senamhi.mjs` y `official-domain.mjs` una vez, antes de V5 F1, y en un commit aparte para que el cambio de lógica se lea limpio.

### 5. `official-domain.mjs` mezcla todo
- **Qué:** fechas, niveles, ríos, mensaje de WhatsApp, boletín y CSV en 111 líneas densas (unos 10 KB).
- **Arreglo:** cuando entren `riverStatus` y `riverFact` (V5 F1), crear `river-domain.mjs` con `riverLevel`, `riverLine`, `nearestStations` y las funciones nuevas. El resto se queda donde está.

### 6. Fallos menores
- `public-data.mjs` toma `fuentes.json` de `data/store.json`, el archivo local editable. Los datos públicos dependen del archivo local. Basta con leer las fuentes de `seed.json`.
- `app.js:141` esconde el error del service worker. En el navegador de la app no se registró. Hay que comprobarlo en un celular antes de anunciar el modo sin conexión.
- Documentación vieja: `docs/arquitectura.html` y `docs/06-Mapa-del-sistema.md` describen la 0.6 y la 0.3. Hay que regenerarlas o borrarlas.

## Cómo debería quedar

```
Máquina en Perú (cada 15 min)                    CDN
build-static --refresh ──► dist/ ──sincroniza──► index.html, widget.html, sw.js
  └ data/ persistente                            data/v1/*.json, boletin.txt, avisos.csv

Esta PC (opcional): server.mjs local → archivo.html (archivo de eventos, mapa 3D)
```

## Orden sugerido

1. Decidir si el archivo de eventos y el mapa 3D se conservan. Lo decide Daniel.
2. Separar `index.html` de `archivo.html`, o borrar el código heredado. Medio día.
3. Formatear `senamhi.mjs` y `official-domain.mjs` en un commit aparte. Una hora.
4. V5 F1 con `river-domain.mjs`.
5. P0: recolector programado y CDN.
