# Kausay

Nivel oficial de aviso de lluvia **por distrito** y estado de los ríos en Piura y Tumbes, con datos de SENAMHI.

## Cómo abrirlo

1. Abre una terminal en esta carpeta.
2. La primera vez, escribe `npm run setup` (instala la página, que es Angular 21 con Angular Material).
3. Backend: `npm start`. En **http://127.0.0.1:4321** solo muestra «El servicio backend de Kausay está disponible.» y sirve los datos (`/data/v1/…`) y la API (`/api/…`).
4. Página: en otra terminal, `npm run dev` y abre **http://localhost:4200**. Pide los datos al backend por el proxy de `frontend/proxy.conf.json`.
5. Mantén las terminales abiertas mientras lo uses. Para detenerlas, presiona **Ctrl+C**.

`Iniciar Kausay.cmd` hace los pasos 2 a 4: abre el backend en una ventana y la página en otra. Necesitas Node.js 20.19 o superior (22.12+ recomendado). El backend no tiene dependencias externas; solo la página las usa.

El backend (`npm start`, puerto 4321) es solo el servicio: datos y API. Su raíz muestra una HTML simple que confirma que está activo; la página la sirve el frontend (`npm run dev`, o `npm run build` y publicar `frontend/dist`).

## Qué hace

- **Tu distrito:** nivel de hoy y de mañana (Extrema, Fuerte, Moderada o Sin aviso) según los polígonos oficiales de SENAMHI, con la recomendación oficial de ese nivel. Si SENAMHI no publica polígonos, usa la lista de provincias y muestra «hasta». Con una copia vieja o incompleta nunca dice «Sin aviso»: dice «Sin datos recientes».
- **Compartir:** enlace por distrito (`?d=UBIGEO`) y mensaje listo para WhatsApp.
- **Ríos:** las tres estaciones más cercanas y todas las de Piura y Tumbes, con caudal o nivel, tendencia de seis horas y avisos hidrológicos vigentes.
- **Mapa de distritos:** propio, en SVG, sin teselas externas. Se toca un distrito para elegirlo.
- **Boletín de texto** para radio y grupos: `data/v1/boletin.txt`.
- **Datos abiertos:** `data/v1/avisos.csv` (un registro por distrito y día), `avisos.json`, `rios.json`, `estado.json`.
- **Widget** para medios y municipios: `<iframe src="widget.html?d=200101">`.
- **Sin conexión:** un service worker guarda la página y los últimos datos.
- **Asistente «¿Es cierto?»** (botón abajo a la derecha): pregunta por texto o audio. Con internet consulta a SENAMHI en el momento (POST /api/chat, como mucho una vez por minuto) y Gemini redacta solo con esos datos; sin internet contesta con los últimos datos guardados en la página. El audio requiere GEMINI_API_KEY.
- **Archivo de avisos** (solo versión local): `/api/official-archive` descarga cada aviso con sus versiones originales, en JSON o CSV (`?format=csv`).

## Uso masivo

Una sola consulta a SENAMHI cada 15 minutos, sin importar cuántas personas visiten la página. Las visitas leen archivos ya preparados.

- **Publicación para uso masivo:** el recolector genera una edición privada y una persona aprueba su publicación. Cloudflare Workers Static Assets sirve la edición aprobada por HTTPS sin ejecutar Node.js ni consultar SENAMHI por cada visita. [Flujo de publicación](docs/19-Publicacion-revisada.md).
- **Servidor directo:** `npm run public` (o `KAUSAY_PUBLIC=1`) conserva el modo anterior para pruebas. Es de solo lectura y combina la recolección y la entrega. `npm run build:static -- dist --refresh` conserva la exportación directa para pruebas.
- Ejecuta el recolector en una red probada, preferentemente en Perú. SENAMHI no siempre responde a servidores en el extranjero.
- **Prueba de carga:** `npm run load:test -- http://127.0.0.1:4321/data/v1/avisos.json 200 10`.

## Dónde se guardan los datos

- `backend/data/districts.json`: límites distritales oficiales simplificados (SENAMHI/INEI). Se regeneran con `npm run districts:fetch`.
- `backend/data/senamhi-cache.json`, `backend/data/senamhi-archive.json`: avisos, niveles por distrito y versiones originales.
- `backend/data/rivers-cache.json`: estaciones y avisos hidrológicos.
- `backend/data/*-requests.jsonl`: registro de consultas; rota al pasar 5 MB.
- `backend/data/sources.json`: catálogo de fuentes de la pestaña Fuentes.
- `backend/.kausay/`: datos privados del recolector, candidatos y aprobaciones. Solo el subdirectorio `site/` de una edición aprobada se entrega al CDN.
- `KAUSAY_DATA_DIR` cambia la carpeta de copias y registros (por defecto `backend/data/`).

## Comprobaciones

`npm test` compila la página y comprueba el dominio de avisos y ríos, los formatos públicos, la exportación, la aprobación de ediciones y la recuperación de la caché. `npm run test:frontend` ejecuta las pruebas de la página (Vitest).

## Base de datos (PostgreSQL con Docker Compose)

Los datos que alimentan la página también están en PostgreSQL. Necesitas Docker Desktop abierto.

**`npm start` (o `Iniciar Kausay.cmd`) se encarga de todo:** levanta el contenedor `kausay-db` si no está corriendo y carga los datos al arrancar. Después los recarga cada 15 minutos, al terminar cada consulta a SENAMHI, así que la base refleja siempre lo último. Si Docker no está disponible, la página funciona igual y la terminal avisa con `[db]`.

Para trabajar sin la base, arranca con `node backend/server.mjs` (sin `--db`) o con `npm run public`.

```powershell
npm run db:psql    # abre psql dentro del contenedor
npm run db:seed    # solo regenera backend/db/init/02-seed.sql, sin tocar la base
npm run db:up      # levanta la base sin arrancar la página
npm run db:reset   # borra el volumen y la vuelve a crear
npm run db:down    # detiene la base (los datos se conservan en el volumen)
```

- Conexión: `postgresql://kausay:kausay_dev@127.0.0.1:5432/kausay`. Se cambia con las variables de `.env.example`.
- Cada carga vacía y reescribe las tablas dentro de una transacción: no se duplican datos y nadie ve una carga a medias.
- Qué tabla sale de qué archivo: [docs/23-Base-de-datos.md](docs/23-Base-de-datos.md). La página y los conectores siguen leyendo los archivos de `backend/data/`; la base es la copia consultable.
## Estructura

```
Kausay/
├── frontend/   La página: Angular 21 + Angular Material (compila a frontend/dist).
├── backend/    Servidor Node, conectores (SENAMHI, ríos, nowcast), verificador, scripts, tests y data/.
├── shared/     Reglas de dominio que usan ambos lados: official-domain.mjs, geo.mjs y chat.mjs, las respuestas del asistente (con sus tipos .d.mts).
└── docs/       Decisiones y documentación.
```

- `frontend/`: `src/app/core` (datos y formato), `src/app/pages` (Avisos, ¿Es cierto?, Fuentes, Proyecto), `src/app/ui` (tarjeta de nivel y leyenda), `src/app/widget` (`widget.html`) y `public/sw.js` (service worker). `npm run build` genera `frontend/dist`, que `npm run build:static` copia a un CDN.
- `backend/`: `server.mjs` (servidor local y público), `senamhi.mjs`, `rivers.mjs`, `nowcasting.mjs`, `fetch-json.mjs` (conectores con reintentos, caché y registro), `public-data.mjs` (archivos públicos y lista de lo que se publica), `verifier*.mjs`, `scripts/` (exportación, prueba de carga, límites) y `test/`.
- `shared/`: el backend la importa directamente y la página la incluye en su paquete (alias `@shared/…`).
- Los comandos `npm` se pueden ejecutar desde la raíz o desde `backend/`. `.env` va en `backend/`.
## Versiones

- 0.3–0.6: conexión a SENAMHI, avisos por día, mapa interactivo y relieve 3D.
- 1.0: aviso oficial por distrito, modo público, caché y compresión.
- 2.0: ríos y avisos hidrológicos.
- 3.0: mapa propio de distritos, boletín y mensaje para WhatsApp.
- 4.0: exportación estática, service worker, datos abiertos, widget y prueba de carga.
- 4.1: sin archivo de eventos ni mapa OSM/3D; la página es la misma en local y en público.
- 5.0: la página migra a Angular 21 con Angular Material (ver `docs/23-Migracion-angular-21.md`).

Detalle en `docs/14-Auditoria-y-alcance.md` a `docs/18-V4-resiliencia.md`.
