# V4 — Resiliencia, datos abiertos y ecosistema

Entrega: 4 de diciembre de 2026.

## Exportación estática y CDN

- `npm run build:static -- dist --refresh` genera una copia completa en `dist/`. Las rutas son relativas, así que sirve también en una subcarpeta.
- La copia funciona en Cloudflare Pages, Netlify, GitHub Pages o un bucket. El hosting debe entregar los `.mjs` como `text/javascript`; esos tres ya lo hacen. Comprobado desde una subcarpeta: página, service worker y widget.
- Con `KAUSAY_DIST=dist`, el recolector reescribe `dist/data/v1/` después de cada consulta. Basta sincronizar esa carpeta con el CDN.
- El recolector debe correr en Perú. SENAMHI no responde bien a servidores en el extranjero, según el proyecto observatorio-rio-piura.

## Sin conexión

- `public/sw.js` guarda la página y los últimos datos.
- La página abre al instante desde la copia y se renueva en segundo plano.
- Los datos se piden primero a la red. Sin señal, se muestra la última copia.
- Si la copia tiene más de 30 minutos, el estado dice «Sin actualizar desde…». Donde no había aviso se lee «Sin datos recientes», en gris, nunca «Sin aviso».
- El recolector escribe con `fsync`. Si un corte de luz deja ilegible el historial, lo guarda aparte y arranca igual.

## Datos abiertos

| Archivo | Contenido |
|---|---|
| `avisos.csv` | Un registro por distrito y día: ubigeo, nivel, si es exacto y número de aviso. Con una copia vieja o incompleta, el nivel queda en blanco |
| `avisos.json` | Avisos con nivel por distrito |
| `rios.json` | Estaciones y avisos hidrológicos |
| `boletin.txt` | Boletín de texto |
| `estado.json` | Versión, modo y estado de cada fuente; sirve para monitores de disponibilidad |
| `distritos.json`, `limites.json` | Índice de distritos y límites |

Licencia indicada en la página: CC BY 4.0, citando a SENAMHI y Kausay.

## Widget

`<iframe src="widget.html?d=200101" width="320" height="200" title="Kausay">`. Muestra el distrito con el nivel de hoy y de mañana y se actualiza cada 5 minutos.

## Prueba de carga

`npm run load:test -- URL clientes segundos`. Medido en esta PC, con el servidor público y el generador en la misma máquina:

| Recurso | Clientes | Pedidos por segundo | p95 | Errores |
|---|---|---|---|---|
| `data/v1/avisos.json` | 200 | 6.775 | 41 ms | 0 |
| Página (`/`) | 100 | 6.262 | 24 ms | 0 |

Cada pestaña abierta pide datos cada 60 s. Con un CDN delante, el servidor solo atiende al CDN.

## Archivos

`scripts/build-static.mjs`, `scripts/load-test.mjs`, `public/sw.js`, `public/widget.html`, `public/widget.js` y `test/public.test.mjs`.

## Pendiente

- Elegir el proveedor y el dominio, y desplegar. Necesita tu aprobación: publica contenido.
- Monitor externo sobre `estado.json`.
