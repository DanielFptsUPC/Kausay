# Kausay

Nivel oficial de aviso de lluvia **por distrito** y estado de los ríos en Piura y Tumbes, con datos de SENAMHI.

## Cómo abrirlo

1. Abre una terminal en esta carpeta.
2. Escribe `npm start` y presiona Enter.
3. Abre **http://127.0.0.1:4321** en tu navegador.
4. Mantén la terminal abierta mientras lo uses. Para detenerlo, presiona **Ctrl+C**.

También puedes hacer doble clic en `Iniciar Kausay.cmd`. Necesitas Node.js 20 o superior. No hace falta `npm install`: no hay dependencias externas.

## Qué hace

- **Tu distrito:** nivel de hoy y de mañana (Extrema, Fuerte, Moderada o Sin aviso) según los polígonos oficiales de SENAMHI, con la recomendación oficial de ese nivel. Si SENAMHI no publica polígonos, usa la lista de provincias y muestra «hasta». Con una copia vieja o incompleta nunca dice «Sin aviso»: dice «Sin datos recientes».
- **Compartir:** enlace por distrito (`?d=UBIGEO`) y mensaje listo para WhatsApp.
- **Ríos:** las tres estaciones más cercanas y todas las de Piura y Tumbes, con caudal o nivel, tendencia de seis horas y avisos hidrológicos vigentes.
- **Mapa de distritos:** propio, en SVG, sin teselas externas. Se toca un distrito para elegirlo.
- **Boletín de texto** para radio y grupos: `data/v1/boletin.txt`.
- **Datos abiertos:** `data/v1/avisos.csv` (un registro por distrito y día), `avisos.json`, `rios.json`, `estado.json`.
- **Widget** para medios y municipios: `<iframe src="widget.html?d=200101">`.
- **Sin conexión:** un service worker guarda la página y los últimos datos.
- **Archivo de avisos** (solo versión local): `/api/official-archive` descarga cada aviso con sus versiones originales, en JSON o CSV (`?format=csv`).

## Uso masivo

Una sola consulta a SENAMHI cada 15 minutos, sin importar cuántas personas visiten la página. Las visitas leen archivos ya preparados.

- **Publicación para uso masivo:** el recolector genera una edición privada y una persona aprueba su publicación. Cloudflare Workers Static Assets sirve la edición aprobada por HTTPS sin ejecutar Node.js ni consultar SENAMHI por cada visita. [Flujo de publicación](docs/19-Publicacion-revisada.md).
- **Servidor directo:** `npm run public` (o `KAUSAY_PUBLIC=1`) conserva el modo anterior para pruebas. Es de solo lectura y combina la recolección y la entrega. `npm run build:static -- dist --refresh` conserva la exportación directa para pruebas.
- Ejecuta el recolector en una red probada, preferentemente en Perú. SENAMHI no siempre responde a servidores en el extranjero.
- **Prueba de carga:** `npm run load:test -- http://127.0.0.1:4321/data/v1/avisos.json 200 10`.

## Dónde se guardan los datos

- `data/districts.json`: límites distritales oficiales simplificados (SENAMHI/INEI). Se regeneran con `npm run districts:fetch`.
- `data/senamhi-cache.json`, `data/senamhi-archive.json`: avisos, niveles por distrito y versiones originales.
- `data/rivers-cache.json`: estaciones y avisos hidrológicos.
- `data/*-requests.jsonl`: registro de consultas; rota al pasar 5 MB.
- `data/sources.json`: catálogo de fuentes de la pestaña Fuentes.
- `.kausay/`: datos privados del recolector, candidatos y aprobaciones. Solo el subdirectorio `site/` de una edición aprobada se entrega al CDN.
- `KAUSAY_DATA_DIR` cambia la carpeta de copias y registros (por defecto `data/`).

## Comprobaciones

`npm test` comprueba el dominio de avisos y ríos, los formatos públicos, la exportación, la aprobación de ediciones y la recuperación de la caché.

## Archivos principales

- `server.mjs`: servidor local y público.
- `senamhi.mjs`, `rivers.mjs`, `fetch-json.mjs`: conectores con reintentos, caché y registro.
- `geo.mjs`, `official-domain.mjs`: reglas compartidas entre servidor y navegador.
- `public-data.mjs`: archivos públicos y lista de lo que se publica.
- `public/`: la página. `scripts/`: exportación, prueba de carga y límites. `docs/`: decisiones.

## Versiones

- 0.3–0.6: conexión a SENAMHI, avisos por día, mapa interactivo y relieve 3D.
- 1.0: aviso oficial por distrito, modo público, caché y compresión.
- 2.0: ríos y avisos hidrológicos.
- 3.0: mapa propio de distritos, boletín y mensaje para WhatsApp.
- 4.0: exportación estática, service worker, datos abiertos, widget y prueba de carga.
- 4.1: sin archivo de eventos ni mapa OSM/3D; la página es la misma en local y en público.

Detalle en `docs/14-Auditoria-y-alcance.md` a `docs/18-V4-resiliencia.md`.
