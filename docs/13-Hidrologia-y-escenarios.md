# Mediciones hidrológicas y escenarios de inundación

Investigación técnica: 10 de noviembre de 2026. Estado: factibilidad comprobada mediante consultas de lectura; integración en la interfaz pendiente. Kausay continúa en 0.6.0.

## Decisión propuesta

Integrar primero mediciones de PHISIS para Piura y Tumbes. Añadir después un explorador de escenarios oficiales de ARES para Piura/Castilla sobre el mapa existente. Mantener separados lluvia, mediciones, avisos y escenarios. Elegir Piura como primer piloto combinado por la disponibilidad comprobada de ARES; esto es un criterio de factibilidad, no una comparación del daño o la necesidad social.

No desarrollar inicialmente un modelo hidráulico propio. El trabajo de ciencia de datos puede concentrarse en trazabilidad, calidad de series, análisis de crecidas y evaluación de escenarios. La visualización 3D actual aporta contexto territorial; su terreno exagerado no constituye una entrada hidráulica validada.

## Fuentes comprobadas

PHISIS actual:
https://observatorio.senamhi.gob.pe/investigadores/agua/monitoreo-hidrologico

La página oficial consultó estos endpoints públicos sin autenticación. Se volvieron a consultar y todos respondieron HTTP 200:

| Recurso | URL |
| --- | --- |
| Catálogo | https://servicios.senamhi.gob.pe/api/hydrology/stations?product=MONITORING |
| Ficha El Tigre | https://servicios.senamhi.gob.pe/api/hydrology/stations/4724A3F6 |
| Hidrograma El Tigre | https://servicios.senamhi.gob.pe/api/hydrology/stations/4724A3F6/hydrogram?type=HOURLY&variable=FLOW&date=2026-11-10T08:00 |
| Ficha Puente Eguiguren | https://servicios.senamhi.gob.pe/api/hydrology/stations/210503 |
| Hidrograma Eguiguren | https://servicios.senamhi.gob.pe/api/hydrology/stations/210503/hydrogram?type=HOURLY&variable=LEVEL&date=2026-11-10T09:00 |
| Informe diario | https://servicios.senamhi.gob.pe/api/hydrology/reports/daily?date=2026-11-10&time=09:00 |
| Avisos hidrológicos | https://servicios.senamhi.gob.pe/api/hydrology/warnings |

Son servicios utilizados por la web oficial; no se verificó un contrato público de disponibilidad, versionado o frecuencia permitida. Una respuesta correcta hoy no prueba estabilidad futura. Las rutas antiguas de SENAMHI pueden redirigir o dar 404; priorizar el Observatorio actual.

La evidencia se conserva en data/research/hydrology-2026-11-10.json: respuestas JSON interpretadas por el navegador y luego serializadas, con URL, hora de captura y estado HTTP. No son copias exactas de los bytes HTTP.

## Qué datos existen realmente

- Catálogo consultado: 143 estaciones nacionales; contiene código, coordenadas, última fecha, variable y estado.
- El Tigre, Tumbes, código 4724A3F6: 73 puntos horarios recuperados. Último punto: 2026-11-10T08:00:00, 141.1754 m3/s. Umbrales devueltos: amarillo 600, naranja 800, rojo 1000 m3/s.
- Puente Eguiguren, Piura, código 210503: 48 puntos recuperados. Último punto: 2026-11-10T09:00:00, 23.36, unidad literal de la API "m.s.n.m". Los tres umbrales son null. La serie contiene huecos: los dos últimos puntos son del día 9 a las 22:00 y del día 10 a las 09:00.
- Catálogo zonal 01 incluye Cabo Inga, El Tigre, Puente Ñácara, Puente Eguiguren y El Ciruelo. La presencia en el catálogo no garantiza una serie utilizable en cada fecha; solo se verificaron directamente los dos hidrogramas anteriores.
- Informe diario devuelve valores, anomalía, tendencia y umbral rojo para algunas estaciones. El Tigre muestra 146.1351 m3/s en ese informe: NO reemplazar con él el último punto horario de 141.1754. Son productos distintos y se debe documentar su agregación antes de compararlos.
- Se observó el centinela -999 en un umbral del informe diario. Convertirlo en dato ausente, nunca en un umbral real.
- En la consulta de avisos solo aparecieron tres avisos de Loreto. Esto no demuestra ausencia de peligro en Piura/Tumbes: el catálogo de avisos y las observaciones cumplen funciones diferentes.

Las fechas de hidrogramas no incluyen offset. Confirmar formalmente el huso con SENAMHI antes de normalizar producción; la interfaz oficial muestra GMT-5. Conservar siempre la cadena original y la suposición de zona aplicada.

## Integración de mediciones en Kausay

Arquitectura propuesta, todavía no implementada:
PHISIS -> conector Node con caché y archivo de respuestas -> API local -> marcadores 2D/3D y gráfico.

1. Seleccionar 2 estaciones iniciales: Eguiguren y El Tigre. Verificar Ñácara y Cabo Inga antes de ampliar. No mezclar códigos convencionales/automáticos por semejanza de nombre.
2. Normalizar stationId, variable, value, unit, observedAtRaw, observedAt, fetchedAt, quality y sourceUrl. Guardar umbrales con unidad y versión de fuente.
3. Consultar catálogo cada hora e hidrogramas cada 15 minutos como configuración inicial conservadora, ajustable al régimen real y las condiciones del proveedor. Reutilizar reintentos, Retry-After y archivo de auditoría del conector existente.
4. Proponer GET /api/hydrology/stations y GET /api/hydrology/series?station=...&variable=... con códigos/variables permitidos; nunca admitir una URL remota arbitraria.
5. Mostrar marcador con valor, unidad y hora de medición. Abrir serie de 72 horas disponibles, umbrales oficiales cuando existan y tabla accesible con descarga CSV.
6. Conservar huecos; no rellenar faltantes con cero ni unir visualmente intervalos sin medición como si fueran observados. Distinguir error de consulta, dato antiguo y estación sin datos.
7. No inferir inundación de una anomalía porcentual. No convertir nivel en caudal sin curva de gasto; no tratar cota sobre el nivel del mar como altura de agua sobre una calle.
8. Verificar esquema, unidades, cambios de umbrales, duplicados, fechas fuera de orden y compatibilidad horaria. Un sello de consulta reciente no vuelve reciente una medición antigua.

Aceptación: coincidencia con PHISIS en las 2 estaciones; historial trazable; 72 horas o cobertura real indicada; fallas conservan último dato con fecha visible; valores null y -999 no generan alertas. Recoger siete días de operación antes de afirmar estabilidad.

## ARES: ruta concreta para escenarios en Piura

Visor oficial operativo:
https://www.senamhi.gob.pe/ares/

Manual:
https://www.senamhi.gob.pe/ares/assets/docs/manual-usuario.pdf

Comprobaciones:
- GET https://www.senamhi.gob.pe/prod/ares/v1/api/departamentos/listConvenio devuelve Cusco y Piura. Tumbes no figura en ese catálogo.
- GET https://www.senamhi.gob.pe/prod/ares/v1/api/distritos/listConvenio/20/01 devuelve Piura y Castilla.
- GET https://www.senamhi.gob.pe/prod/ares/v1/api/duraciones/list devuelve 4, 6, 8 y 12 horas. El manual 1.0 de 2025 solo describe 4 y 6: no asumir que el manual está sincronizado.
- GET https://www.senamhi.gob.pe/prod/ares/v1/api/precipitaciones/listByIdDuracion/1/2001 devuelve para 4 horas nueve escenarios: 20, 40, 60, 80, 100, 120, 140, 160 y 180 mm. No asumir el mismo catálogo para otras duraciones sin consultarlo.
- Al elegir Piura y 20 mm en 4 horas, el visor solicitó la capa dhi_vigi_moni_hidro:piura_vxh_4hr_20mm con estilo style_Pluv_CUS.
- WMS observado: https://idesep.senamhi.gob.pe/geoserver/dhi_vigi_moni_hidro/wms
- La UI mostraba 28 imágenes WMS cargadas con dimensiones válidas. Esto acredita entrega de imágenes, no exactitud hidráulica ni que cada tesela contenga inundación.
- fetch del WMS desde la página falló; las imágenes sí cargaron. El cliente WebGL de Kausay necesitaría un intermediario local restringido y verificar permisos/cabeceras, como ya ocurre con los avisos meteorológicos.
- El botón oficial decía "Descarga no disponible aún para Piura". No afirmar que se descargó un GeoTIFF ni prometer análisis de profundidad por píxel a partir de PNG coloreados.
- El nombre vxh y las categorías Bajo/Medio/Alto no autorizan a tratar la capa como profundidad en metros. Confirmar variable, leyenda, resolución y metadatos técnicos antes de cualquier cálculo cuantitativo.

Implementación propuesta:
- Selector "Escenarios de lluvia": ubicación, duración y acumulado limitado al catálogo oficial.
- Mostrar capa WMS en 2D y 3D; el escenario corresponde a la lluvia elegida, no al estado observado actual.
- Intermediario dedicado /api/flood-scenarios/tile con catálogo permitido, límites de encuadre, PNG validado, caché y concurrencia limitada. No reutilizar el proxy actual sin adaptar su validación, porque exige un aviso meteorológico conocido.
- Conservar atribución, fecha/versión disponible y condición referencial de ARES. Verificar condiciones de reutilización y uso razonable antes de publicar.
- No activar automáticamente el escenario a partir de un único pluviómetro: duración, distribución espacial y temporal de la lluvia deben ser compatibles con el modelo.
- Si el WMS falla, mostrar indisponibilidad y enlace al visor; no pintar un escenario inventado.
- No derivar polígonos de viviendas afectadas ni recomendaciones de evacuación a partir de colores o de la elevación global actual.

## Simulación hidráulica propia: fase posterior condicionada

HEC-RAS 2D es una ruta viable para un tramo reducido y escenarios calculados fuera de la web. El navegador mostraría resultados exportados, no ejecutaría el solver. Los productos publicados pueden ser ráster de profundidad, velocidad y cota de agua, o límites de inundación.

Antes de comprometerla se necesitan terreno adecuado al cauce y ciudad, batimetría/secciones, puentes/diques, rugosidad, hidrogramas de entrada, condición aguas abajo, datum vertical coherente, calibración y validación con observaciones independientes. La lluvia urbana y el desborde fluvial requieren configuraciones diferentes.

Fuentes técnicas:
https://www.hec.usace.army.mil/confluence/rasdocs/r2dum/6.6/boundary-and-initial-conditions-for-2d-flow-areas/external-boundary-conditions
https://www.hec.usace.army.mil/confluence/rasdocs/rmum/6.1/mapping-results/creating-results-maps

Antecedentes locales que orientan la búsqueda de insumos, no equivalen a modelos descargables ya recuperados:
- SENAMHI, evaluación hidrológica-hidráulica en Tumbes: https://www.senamhi.gob.pe/load/file/01401SENA-80.pdf
- CENEPRED, río Piura entre puentes Avelino Cáceres y Grau: https://sigrid.cenepred.gob.pe/sigridv3/storage/biblioteca/18988_elementos-expuestos-y-peligro-por-inundacion-fluvial-en-el-tramo-del-rio-piura-puente-avelino-caceres-hasta-el-puente-grau-provincia-y-departamento-de.pdf (acceso directo dio 403; contenido localizado en índice).
- Universidad Nacional de Tumbes: https://repositorio.untumbes.edu.pe/items/d44cbd4c-5299-4728-846b-05265449d716

Primero conseguir un modelo reutilizable y sus insumos o colaboración técnica; no suponer que un PDF contiene todos los archivos. No se contactó a ninguna entidad. Si faltan datos o validación, mantener el alcance en observaciones y escenarios oficiales. Un plano de agua que sube uniformemente sobre el DEM global sería una demostración topográfica, no una simulación defendible de inundación.

## Plan realista: seis semanas, 15–20 horas/semana

| Semana | Horas | Entrega |
| --- | --- | --- |
| 1 | 15–18 | Conector PHISIS para 2 estaciones, archivo y controles de calidad |
| 2 | 15–18 | Marcadores 2D/3D, gráfico/tabla, fecha, unidad y estado de datos |
| 3 | 15–20 | Explorador ARES Piura/Castilla, catálogo real y proxy WMS |
| 4 | 15–18 | Análisis reproducible de huecos y crecidas; métricas de cobertura/latencia |
| 5 | 15–20 | Prueba con 3–5 personas reclutadas; corregir comprensión y móvil |
| 6 | 15–18 | Casos documentados, video, metodología y evaluación de resultados |

Total estimado 90–112 horas. Son estimaciones, no trabajo ya terminado. El plazo depende de acceso al proveedor y conseguir participantes. El trabajo hidráulico propio queda fuera de este compromiso.

Valor de portafolio: pipeline reproducible, evaluación de calidad, series temporales con huecos reales y capas geoespaciales trazables. Si después hay histórico suficiente, comparar un pronóstico de persistencia con un modelo sencillo usando particiones temporales; no entrenar ni anunciar un predictor fiable con 48–73 puntos.

## Resultado de esta investigación

Se añaden este documento, la evidencia JSON y una nota de cambios en el vault indicado por AGENTS.md. No se modifican código, versión, servidor ni registros ciudadanos. No se han integrado aún estas funciones en la aplicación.

