-- Esquema de Kausay en PostgreSQL.
-- Se ejecuta una sola vez, al crear el volumen de la base (docker-entrypoint-initdb.d).
-- Los datos los carga 02-seed.sql, que genera backend/db/generate-seed.mjs desde backend/data/.
-- Las horas de SENAMHI sin zona horaria son hora de Lima (UTC-5, sin horario de verano) y se guardan con -05:00.

-- ───────────────────────── Territorio y catálogos ─────────────────────────

CREATE TABLE distritos (
  ubigeo        char(6) PRIMARY KEY,
  nombre        text NOT NULL,
  provincia     text NOT NULL,
  departamento  text NOT NULL,
  centro_lat    double precision NOT NULL,
  centro_lon    double precision NOT NULL,
  poligonos     jsonb NOT NULL            -- MultiPolygon simplificado: [polígono][anillo][[lon, lat]]
);
COMMENT ON TABLE distritos IS 'Límites distritales de Piura y Tumbes (SENAMHI IDESEP, fuente INEI). Origen: data/districts.json';

CREATE TABLE fuentes_catalogo (
  id            text PRIMARY KEY,
  nombre        text NOT NULL,
  rol           text NOT NULL,
  tipo          text NOT NULL,
  prioridad     text NOT NULL,
  cobertura     text NOT NULL,
  url           text NOT NULL,
  descripcion   text NOT NULL,
  acceso        text NOT NULL,
  integracion   text NOT NULL,
  orden         integer NOT NULL
);
COMMENT ON TABLE fuentes_catalogo IS 'Catálogo de la pestaña Fuentes. Origen: data/sources.json';

CREATE TABLE metadatos_datos (
  conjunto      text PRIMARY KEY,
  origen        text,
  obtenido_en   timestamptz,
  detalle       jsonb NOT NULL DEFAULT '{}'::jsonb
);
COMMENT ON TABLE metadatos_datos IS 'Procedencia, licencia y fecha de cada conjunto cargado.';

-- ───────────────────────── Antecedentes por distrito ─────────────────────────

CREATE TABLE emergencias_anuales (
  ubigeo               char(6) NOT NULL REFERENCES distritos,
  anio                 smallint NOT NULL,
  eventos              integer NOT NULL,
  fallecidos           integer NOT NULL,
  damnificados         integer NOT NULL,
  afectados            integer NOT NULL,
  viviendas_destruidas integer NOT NULL,
  viviendas_afectadas  integer NOT NULL,
  PRIMARY KEY (ubigeo, anio)
);
COMMENT ON TABLE emergencias_anuales IS 'Emergencias por año y distrito (INDECI, datosabiertos.gob.pe). Origen: data/antecedentes.json';

CREATE TABLE decretos_emergencia (
  id        bigserial PRIMARY KEY,
  ubigeo    char(6) NOT NULL REFERENCES distritos,
  decreto   text NOT NULL,
  inicio    date,
  fin       date,
  motivo    text
);
CREATE INDEX decretos_emergencia_ubigeo_idx ON decretos_emergencia (ubigeo);

CREATE TABLE dengue_casos (
  ubigeo    char(6) NOT NULL REFERENCES distritos,
  anio      smallint NOT NULL,
  casos     integer NOT NULL,
  PRIMARY KEY (ubigeo, anio)
);

-- ───────────────────────── Avisos meteorológicos de SENAMHI ─────────────────────────

CREATE TABLE avisos (
  id                  text PRIMARY KEY,                  -- id de SENAMHI
  numero              integer NOT NULL,
  titulo_original     text,
  titulo              text NOT NULL,
  descripcion         text,
  inicio              timestamptz,
  fin                 timestamptz,
  emitido_en          timestamptz,
  nivel_max_codigo    smallint,
  nivel_max_nombre    text,
  recomendacion       text,
  peligro             text,
  probabilidad        jsonb,
  fuente              text,
  fuente_url          text,
  api_url             text,
  recuperado_en       timestamptz,
  visto_en            timestamptz,
  error               jsonb
);
CREATE UNIQUE INDEX avisos_numero_idx ON avisos (numero);
COMMENT ON TABLE avisos IS 'Avisos vigentes o recientes. Origen: data/senamhi-cache.json (items)';

CREATE TABLE aviso_dias (
  aviso_id            text NOT NULL REFERENCES avisos ON DELETE CASCADE,
  fecha               date NOT NULL,
  inicio              timestamptz,
  fin                 timestamptz,
  descripcion         text,
  nivel_codigo        smallint,
  nivel_nombre        text,
  color_fondo         text,
  color_texto         text,
  mapa_url            text,
  mapa_capa           text,
  mapa_parametros     jsonb,
  mapa_viewparams     text,                              -- une con aviso_nivel_distrito.viewparams
  PRIMARY KEY (aviso_id, fecha)
);
CREATE INDEX aviso_dias_viewparams_idx ON aviso_dias (mapa_viewparams);

CREATE TABLE aviso_dia_areas (
  aviso_id            text NOT NULL,
  fecha               date NOT NULL,
  area_id             text NOT NULL,
  nombre              text NOT NULL,
  caja                jsonb,                             -- [sur, oeste, norte, este] tal como la publica SENAMHI
  provincias          jsonb,
  PRIMARY KEY (aviso_id, fecha, area_id),
  FOREIGN KEY (aviso_id, fecha) REFERENCES aviso_dias ON DELETE CASCADE
);

CREATE TABLE aviso_cobertura (
  aviso_id            text NOT NULL REFERENCES avisos ON DELETE CASCADE,
  region_id           text NOT NULL,
  nombre              text NOT NULL,
  provincias          text[] NOT NULL,
  PRIMARY KEY (aviso_id, region_id)
);

CREATE TABLE aviso_cobertura_dias (
  aviso_id            text NOT NULL,
  region_id           text NOT NULL,
  fecha               date NOT NULL,
  descripcion         text,
  PRIMARY KEY (aviso_id, region_id, fecha),
  FOREIGN KEY (aviso_id, region_id) REFERENCES aviso_cobertura ON DELETE CASCADE
);

CREATE TABLE aviso_leyendas (
  aviso_id            text NOT NULL REFERENCES avisos ON DELETE CASCADE,
  codigo              smallint NOT NULL,
  nombre              text NOT NULL,
  consejo             text,
  peligro             text,
  PRIMARY KEY (aviso_id, codigo)
);

CREATE TABLE aviso_nivel_distrito (
  viewparams          text NOT NULL,                     -- p. ej. qry:510_1_2026 (aviso, día, año)
  ubigeo              char(6) NOT NULL REFERENCES distritos,
  nivel               smallint NOT NULL,                 -- 1 sin aviso … 4 extrema
  digest              text,
  calculado_en        timestamptz,
  PRIMARY KEY (viewparams, ubigeo)
);
COMMENT ON TABLE aviso_nivel_distrito IS 'Nivel por distrito y día, calculado cruzando los polígonos oficiales con los de los distritos.';

CREATE TABLE avisos_archivo (
  aviso_id            text PRIMARY KEY,
  primera_vez         timestamptz,
  ultima_vez          timestamptz,
  presencia           text,
  desaparecido_en     timestamptz
);

CREATE TABLE aviso_versiones (
  id                  bigserial PRIMARY KEY,
  aviso_id            text NOT NULL REFERENCES avisos_archivo ON DELETE CASCADE,
  recibido_en         timestamptz NOT NULL,
  sha256              text NOT NULL,
  aviso               jsonb NOT NULL,                    -- aviso normalizado
  original            jsonb,                             -- respuesta original de SENAMHI
  UNIQUE (aviso_id, sha256)
);
COMMENT ON TABLE aviso_versiones IS 'Cada versión original de un aviso. Origen: data/senamhi-archive.json';

-- Vista de consulta: nivel por distrito y día, con el aviso que lo origina.
CREATE VIEW v_nivel_distrito_dia AS
SELECT d.ubigeo, d.nombre AS distrito, d.provincia, d.departamento,
       a.numero AS aviso, ad.fecha, n.nivel, ad.nivel_nombre AS nivel_max_dia
FROM aviso_nivel_distrito n
JOIN aviso_dias ad ON ad.mapa_viewparams = n.viewparams
JOIN avisos a ON a.id = ad.aviso_id
JOIN distritos d ON d.ubigeo = n.ubigeo;

-- ───────────────────────── Ríos (SENAMHI hidrología) ─────────────────────────

CREATE TABLE estaciones_rio (
  codigo              text PRIMARY KEY,
  nombre              text NOT NULL,
  rio                 text,
  lat                 double precision NOT NULL,
  lon                 double precision NOT NULL,
  variable            text NOT NULL CHECK (variable IN ('FLOW', 'LEVEL')),
  unidad              text,
  umbral_amarillo     double precision,
  umbral_naranja      double precision,
  umbral_rojo         double precision
);
COMMENT ON TABLE estaciones_rio IS 'Estaciones hidrológicas y umbrales. Origen: data/rivers-cache.json (stations)';

CREATE TABLE lecturas_rio (
  codigo              text NOT NULL REFERENCES estaciones_rio,
  medido_en           timestamptz NOT NULL,
  valor               double precision,
  nivel               smallint,                          -- 0 normal, 1 amarillo, 2 naranja, 3 rojo
  tendencia           text,
  ultima_fecha        timestamptz,
  error               text,
  PRIMARY KEY (codigo, medido_en)
);

CREATE TABLE avisos_hidrologicos (
  id                  text PRIMARY KEY,
  numero              integer,
  titulo              text,
  estacion            text,
  estacion_nombre     text,
  rio                 text,
  nivel               smallint,
  nivel_nombre        text,
  inicio              timestamptz,
  fin                 timestamptz,
  emitido_en          timestamptz
);

-- ───────────────────────── Lluvia en curso (nowcasting) ─────────────────────────

CREATE TABLE nowcast_reportes (
  archivo             text PRIMARY KEY,
  emitido_en          timestamptz NOT NULL
);

CREATE TABLE nowcast_horizontes (
  archivo             text NOT NULL REFERENCES nowcast_reportes ON DELETE CASCADE,
  tipo                text NOT NULL,                     -- ahora, 1h, 2h
  valido_en           timestamptz NOT NULL,
  PRIMARY KEY (archivo, tipo)
);

CREATE TABLE nowcast_distritos (
  archivo             text NOT NULL,
  tipo                text NOT NULL,
  ubigeo              char(6) NOT NULL REFERENCES distritos,
  nivel               smallint NOT NULL,
  PRIMARY KEY (archivo, tipo, ubigeo),
  FOREIGN KEY (archivo, tipo) REFERENCES nowcast_horizontes ON DELETE CASCADE
);

CREATE TABLE nowcast_consejos (
  archivo             text NOT NULL REFERENCES nowcast_reportes ON DELETE CASCADE,
  nivel               smallint NOT NULL,
  texto               text NOT NULL,
  PRIMARY KEY (archivo, nivel)
);

-- ───────────────────────── Ayuda y textos explicativos ─────────────────────────

CREATE TABLE acopios (
  id                  text PRIMARY KEY,
  ubigeo              char(6) REFERENCES distritos,
  nombre              text NOT NULL,
  verificado          boolean NOT NULL DEFAULT false,
  direccion           text,
  referencia          text,
  horario             text,
  recibe              text[] NOT NULL DEFAULT '{}',
  hasta               date,
  actualizado_en      timestamptz,
  enlace              text
);
COMMENT ON TABLE acopios IS 'Centros de acopio de CercaPerú. Origen: data/cercaperu-cache.json';

CREATE TABLE explicaciones (
  clave               text PRIMARY KEY,
  nivel               smallint NOT NULL,
  lugar               text NOT NULL,
  metodo              text NOT NULL,                     -- plantilla o ia
  texto               text NOT NULL,
  rechazo             text,
  generado_en         timestamptz
);
COMMENT ON TABLE explicaciones IS 'Textos llanos por nivel y lugar. Origen: data/explicaciones.json';

-- ───────────────────────── Operación de los conectores ─────────────────────────

CREATE TABLE conectores_estado (
  conector            text PRIMARY KEY,                  -- senamhi, rivers, nowcast, cercaperu
  estado              text,
  ultimo_intento      timestamptz,
  ultimo_exito        timestamptz,
  ultimo_indice       timestamptz,
  error               jsonb,
  detalle             jsonb NOT NULL DEFAULT '{}'::jsonb
);

CREATE TABLE registro_consultas (
  id                  bigserial PRIMARY KEY,
  conector            text NOT NULL,
  inicio              timestamptz NOT NULL,
  fin                 timestamptz,
  estado              text,
  indice_cargado      boolean,
  fallas              jsonb,
  solicitudes         jsonb NOT NULL DEFAULT '[]'::jsonb
);
CREATE INDEX registro_consultas_conector_idx ON registro_consultas (conector, inicio DESC);
COMMENT ON TABLE registro_consultas IS 'Origen: data/senamhi-requests.jsonl y data/rivers-requests.jsonl';

CREATE TABLE snapshots_crudos (
  nombre              text PRIMARY KEY,
  archivo_origen      text NOT NULL,
  cargado_en          timestamptz NOT NULL DEFAULT now(),
  contenido           jsonb NOT NULL
);
COMMENT ON TABLE snapshots_crudos IS 'Copia íntegra de cada archivo de caché, para restaurar o auditar sin perder campos.';

-- ───────────────────────── Evaluación del verificador ─────────────────────────

CREATE TABLE banco_mensajes (
  id                  integer PRIMARY KEY,
  origen              text NOT NULL,
  texto               text NOT NULL,
  esperado            text NOT NULL
);

CREATE TABLE banco_corridas (
  id                  bigserial PRIMARY KEY,
  fecha               timestamptz NOT NULL,
  modelo              text NOT NULL,
  edicion             timestamptz,
  resumen             jsonb NOT NULL
);

CREATE TABLE banco_resultados (
  corrida_id          bigint NOT NULL REFERENCES banco_corridas ON DELETE CASCADE,
  mensaje_id          integer NOT NULL REFERENCES banco_mensajes,
  esperado            text NOT NULL,
  obtenido            text,
  acierto             boolean NOT NULL,
  ms                  integer,
  modelo              text,
  error               text,
  afirmaciones        jsonb NOT NULL DEFAULT '[]'::jsonb,
  PRIMARY KEY (corrida_id, mensaje_id)
);

-- ───────────────────────── Corpus documental (hito 1) ─────────────────────────

CREATE TABLE hito1_documentos (
  id                  text PRIMARY KEY,
  titulo              text NOT NULL,
  fuente              text NOT NULL,
  formato             text NOT NULL,
  url                 text NOT NULL,
  tipo_recurso        text NOT NULL,
  esperado_id         bigint,
  marcadores          text[]
);

CREATE TABLE hito1_corridas (
  id                  text PRIMARY KEY,
  capturado_en        timestamptz NOT NULL,
  nota                text,
  total               integer,
  recuperados         integer
);

CREATE TABLE hito1_capturas (
  corrida_id          text NOT NULL REFERENCES hito1_corridas ON DELETE CASCADE,
  documento_id        text NOT NULL REFERENCES hito1_documentos,
  solicitado_en       timestamptz,
  revisado_en         timestamptz,
  http_status         integer,
  utilizable          boolean NOT NULL,
  en_corpus           boolean NOT NULL DEFAULT false,
  estado_revision     text,
  url_final           text,
  tipo_contenido      text,
  bytes               bigint,
  sha256              text,
  ruta_cruda          text,                              -- el HTML/texto original sigue en data/hito1/runs/
  motivo              text,
  intentos            jsonb NOT NULL DEFAULT '[]'::jsonb,
  PRIMARY KEY (corrida_id, documento_id)
);

CREATE TABLE hito1_revisiones (
  id                  bigserial PRIMARY KEY,
  documento_id        text NOT NULL REFERENCES hito1_documentos,
  publicado_en        date,
  ocurrido_en         date,
  tipo                text,
  alcance             text,
  resumen             text,
  limitacion          text,
  corrida_evidencia   text,
  revisado_en         timestamptz,
  tipo_revision       text,
  importar_a_app      boolean NOT NULL DEFAULT false
);
