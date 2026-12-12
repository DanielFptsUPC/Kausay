# Base de datos PostgreSQL (2026-12-12)

PostgreSQL 16 en Docker Compose (`docker-compose.yml`). El esquema está en `backend/db/init/01-schema.sql` y la semilla la genera `backend/db/generate-seed.mjs` (sin dependencias) leyendo `backend/data/`.

## Qué alimenta la página y dónde queda

| Origen en `backend/data/` | Lo usa | Tablas |
|---|---|---|
| `districts.json` | mapa y asignación de distrito (`loadDistricts`) | `distritos` |
| `sources.json` | pestaña Fuentes (`loadSources`) | `fuentes_catalogo` |
| `antecedentes.json` | historial por distrito (`loadDistricts`) | `emergencias_anuales`, `decretos_emergencia`, `dengue_casos`, `metadatos_datos` |
| `senamhi-cache.json` | avisos y nivel por distrito (`avisos.json`, `edicion.json`) | `avisos`, `aviso_dias`, `aviso_dia_areas`, `aviso_cobertura`, `aviso_cobertura_dias`, `aviso_leyendas`, `aviso_nivel_distrito`, vista `v_nivel_distrito_dia` |
| `senamhi-archive.json` | archivo de versiones originales (`/api/official-archive`) | `avisos_archivo`, `aviso_versiones` |
| `rivers-cache.json` | estado de los ríos (`rios.json`) | `estaciones_rio`, `lecturas_rio`, `avisos_hidrologicos` |
| `nowcast-cache.json` | lluvia en curso (`ahora`) | `nowcast_reportes`, `nowcast_horizontes`, `nowcast_distritos`, `nowcast_consejos` |
| `cercaperu-cache.json` | puntos de ayuda (`ayuda.json`) | `acopios` |
| `explicaciones.json` | textos llanos por nivel | `explicaciones` |
| `senamhi-requests.jsonl`, `rivers-requests.jsonl` | registro de consultas | `registro_consultas`, `conectores_estado` |
| los seis cachés y `banco/edicion.json` | copia íntegra | `snapshots_crudos` (jsonb) |
| `banco/mensajes.json`, `banco/resultados-cadena-gemini.json` | evaluación del verificador (`npm run eval`) | `banco_mensajes`, `banco_corridas`, `banco_resultados` |
| `hito1/documents.json`, `latest.json`, `corpus.json`, `review-notes.json` | corpus documental | `hito1_documentos`, `hito1_corridas`, `hito1_capturas`, `hito1_revisiones` |

## Lo que no se cargó, y por qué
- `data/hito1/runs/`: HTML y texto originales (2 MB). `hito1_capturas.ruta_cruda` y `sha256` apuntan a ellos.
- `data/research/hydrology-2026-11-10.json` y `inventory.csv`: ningún código de la página los lee; el CSV repite `latest.json` y `corpus.json`.
- `senamhi-cache.json › receipts`: respuestas crudas de la API; quedan completas en `snapshots_crudos` y en `aviso_versiones.original`.

## Decisiones
- Horas de SENAMHI sin zona (`lastDate` de los ríos) se guardan como hora de Lima (`-05:00`).
- Los polígonos distritales quedan en `jsonb`, sin PostGIS.
- La semilla se vacía y recarga con `TRUNCATE … RESTART IDENTITY`, así que se puede ejecutar de nuevo sin duplicar.
- **Carga automática:** `npm start` arranca el servidor con `--db` (o `KAUSAY_DB=1`). `backend/db/sync.mjs` levanta el contenedor con `docker compose up -d --wait db` y envía la semilla a `psql` al iniciar y al terminar cada consulta. Si ya hay una carga en curso, las nuevas se funden en una sola pendiente. Sin Docker, avisa una vez y el servidor sigue.
- El healthcheck del contenedor usa `127.0.0.1`: durante la carga inicial, PostgreSQL solo escucha por socket y `--wait` terminaría antes de tiempo.
- Falta: que los conectores escriban en la base en lugar de los archivos JSON.
