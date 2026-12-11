# Datasets de la PNDA y Geo Perú útiles para Kausay

Revisión del 10/12/2026, hecha en el navegador. La PNDA rechaza el acceso por script (HTTP 418) y el GeoServer de Geo Perú bloquea con Cloudflare las consultas WFS directas. Por eso, todo lo que se use en la hackatón debe **descargarse a mano antes del evento** y quedar guardado en `data/` y en el dataset de Kaggle.

## Prioridad 1: entran a la demo

| Dataset / capa | Fuente | Formato | Actualizado | Uso en Kausay |
|---|---|---|---|---|
| Emergencias y daños por departamento (SINPAD/EDAN) 2003–2025 y 2026-I | PNDA · INDECI | CSV + diccionario | 30/10/2026 | Muestra el historial por distrito: cuántos damnificados, viviendas, colegios y vías hubo en 2017 y 2023. Así el aviso dice «la última vez aquí pasó esto». Sirve también como contexto del verificador. |
| Puntos Críticos FEN 2026 | Geo Perú · ANIN (`subsistemas:20260719220000___puntos_criticos`) | WMS (GeoServer) | jul. 2026 | Marca en el mapa del distrito los puntos de quiebre del río y las quebradas. |
| Puntos críticos (Periodo=2026) y Eventos de emergencias hídricas | ANA · `geosnirh.ana.gob.pe` ArcGIS REST (`PuntosCriticos/MapServer/125`, `EventosEmergenciasHidricas/MapServer/107`) | GeoJSON por consulta REST | vivo | Igual que la fila anterior, y además da eventos recientes de desborde. Es la única fuente que entrega GeoJSON directo. |
| Inundaciones por lluvias asociadas a El Niño · Inundaciones por lluvias fuertes · Movimientos en masa | Geo Perú (`geoperu:peru_inundacion_elnino_group_`, etc.) | WMS | — | Responde «¿mi zona se inunda con un Niño?». Se cruza con el aviso SENAMHI del distrito. |
| Datos hidrometeorológicos del Sistema Hidráulico Mayor (Chira-Piura) | PNDA · GORE Piura / PECHP | CSV + xlsx + docx | 09/09/2026 | Caudales a las 07:00, promedio de 24 h y máximo; nivel y volumen de Poechos; lluvia. Es la serie histórica de caudales para el notebook de Kaggle y para comparar con el umbral de alerta. |
| Declaratorias de estado de emergencia (DEE) y prórrogas | Geo Perú · INDECI (actualizado **hoy**) · PNDA · SUNASS (por recursos hídricos) | WMS / CSV | 10/12/2026 | Muestra si el distrito está en emergencia declarada y con qué decreto supremo. Es un dato oficial y verificable para el verificador «¿Es cierto?». |

## Prioridad 2: dan más valor si sobra tiempo

| Dataset / capa | Fuente | Formato | Uso |
|---|---|---|---|
| Vigilancia de dengue 2000–2025 (por distrito y semana) | PNDA · CDC-MINSA | CSV | Sirve para un aviso posterior a la lluvia («2–6 semanas después sube el dengue»). Es una necesidad FEN documentada en el informe 23. |
| Casos de dengue región Piura | PNDA · GORE Piura | CSV + xlsx | Igual que la fila anterior, con detalle regional y por establecimiento. |
| Centros poblados con cobertura móvil | PNDA (xlsx, 15/10/2026) y Geo Perú (WMS `capa_000000_2059`) · OSIPTEL | xlsx / WMS | Identifica los centros poblados sin datos móviles, donde el aviso debe llegar por SMS, radio o perifoneo. Así se justifica el canal de baja conectividad. |
| Almacenes INDECI | Geo Perú · `geosinpad.indeci.gob.pe` MapServer | WMS (falló la carga desde el visor) | Indica dónde está la ayuda humanitaria más cercana. |
| Locales escolares · Establecimientos de salud | Geo Perú · PRONATEL (feb. 2022) | WMS | Sirven como refugio o punto de atención cercano. **Datos de 2022**: hay que verificarlos antes de mostrarlos. |
| Poblaciones vulnerables por activación de quebradas | Geo Perú · ANA (2016–2017) | WMS | Contexto histórico de quebradas. Son antiguos, no van como dato vigente. |
| Emergencias en la Red Vial Nacional | PNDA · MTC | CSV | Indica las vías cortadas que dejan a un distrito aislado. |
| Ejecución del gasto de emergencias FEN 2023–2026 | PNDA · MEF | CSV | Se usa en el pitch de impacto social, no en el producto. |
| Precipitación de los Niños 1982-83, 1997-98, 2017, 2023 y 2024 | Geo Perú · SENAMHI | WMS | Comparación visual: «así llovió en 2017». |

## Descartados

- **Datos hidrometeorológicos SENAMHI (PNDA):** solo trae enlaces al portal y no incluye ningún archivo.
- **Búsquedas «inundación», «leptospirosis» y «tumbes» en la PNDA:** no dieron resultados útiles.
- **Nivel de riesgo 2024–2026 (Geo Perú):** no se identificó la fuente ni el método. No se usa hasta saber qué mide.

## Hallazgo: Geo Perú ya publica tarjetas de alerta

El visor (`visor.geoperu.gob.pe`) muestra tarjetas como esta: «Alerta naranja: caudal del río Piura alto, estación Tambogrande, 767,67 m³/s, podrían afectarse 35 centros poblados». Las arma consumiendo la misma API de SENAMHI que ya usa Kausay (`servicios.senamhi.gob.pe/api/hydrology/warnings`, `weather-warnings`, `el-nino/phenomenon`). También usa ENFEN, ANA y SUNASS.

Para el pitch, esto significa dos cosas:
1. La fuente oficial existe y funciona. El problema no es la falta de datos.
2. El aporte de Kausay frente a Geo Perú es otro:
   - un aviso por distrito escrito en lenguaje simple;
   - que funciona sin conexión y en canales de baja señal;
   - con verificación de rumores;
   - con historial local de daños.

   Geo Perú, en cambio, es un visor técnico de más de 1.000 capas pensado para escritorio.

Ojo: la tarjeta del río Piura decía «A 332,33 m³/s de la alerta naranja» bajo el título «Alerta naranja». Es una incoherencia de redacción que conviene citar como ejemplo de por qué hace falta un validador.

## Cómo descargarlos antes del evento

1. **PNDA:** abrir cada ficha, bajar el CSV y el diccionario, y guardarlos en `data/raw/pnda/<dataset>/`. Anotar en `data/sources.json` la URL de la ficha, la fecha de modificación y la licencia (ODC-BY).
2. **Geo Perú:**
   - las capas WMS se muestran tal cual en el mapa, sin descarga;
   - para tener los polígonos o puntos en local, usar la herramienta de descarga del propio visor (`seleccion-descarga.js`), filtrando Piura y Tumbes;
   - **no hacer consultas WFS con script**, porque Cloudflare bloquea.
3. **ANA (geosnirh):** consultar desde el colector en Perú con `f=geojson` y `where=Periodo=2026`. Hay que probarlo, porque desde el visor quedó en «pending».
