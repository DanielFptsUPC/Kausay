# Relieve 3D — Kausay 0.6

Entrega: 10 de noviembre de 2026.

## Funciones

Vista 3D inicial con MapLibre GL JS 5.10.0, relieve real, cámara inclinada y rotación con clic derecho/gestos táctiles. Selector 2D/3D; 2D conserva Leaflet. Controles de inclinación, exageración visual de relieve ×1 a ×3 (inicial ×1.5), opacidad y visibilidad de lluvia. Ver sierra aproxima la cámara a las montañas de Piura o a los cerros de Amotape en Tumbes según la selección; son puntos de navegación, no emergencias.

Se conservan filtros de día, departamento y provincia, ubicación opcional y ampliación de pantalla. Las capas se renuevan con los avisos, cada 15 minutos con el servidor encendido. La actualización no reinicia la cámara 3D. Si no puede iniciarse WebGL o se pierde el contexto gráfico, se ofrece la vista 2D.

## Elevación y límites

Terrain Tiles de Mapzen, alojado en AWS:
https://registry.opendata.aws/terrain-tiles/
https://elevation-tiles-prod.s3.amazonaws.com/terrarium/{z}/{x}/{y}.png

Codificación Terrarium, 256 píxeles y máximo nivel 15; terreno y sombreado usan fuentes independientes. Se acredita Mapzen, USGS SRTM/GMTED2010 y NOAA ETOPO1. Los datos globales incluyen batimetría; el relieve visible en el océano no representa la superficie del agua.

La exageración cambia la representación visual, no los datos originales. Este relieve histórico no es una simulación hidráulica, no calcula inundaciones ni predice daños. La capa pintada sigue siendo el aviso meteorológico de SENAMHI.

## Capa oficial en 3D

El WMS de SENAMHI no devolvió permiso CORS en la prueba con Origin. WebGL necesita leer las imágenes; se añadió un intermediario local GET /api/map-wms con:
- Identificador de aviso, fecha y encuadre EPSG:3857.
- Validación contra los avisos conocidos por el conector.
- Host oficial fijo y parámetros de la respuesta oficial; no admite URL arbitrarias.
- PNG de 256×256, firma PNG comprobada, tiempo límite y máximo 2 MB.
- Caché de cinco minutos en memoria, hasta 128 imágenes.
- Descargas idénticas simultáneas compartidas y máximo seis solicitudes oficiales concurrentes.

No se guardan estas imágenes en el archivo de eventos ni se transforman las categorías de peligro. No se añadió otro proveedor de avisos. Los datos de elevación se solicitan directamente a AWS con CORS; las calles siguen usando OSM. Se mantiene la atribución y el uso de caché normal del navegador, sin descarga masiva.

## Dependencias locales

public/vendor/maplibre contiene el motor, CSS, licencia BSD de tres cláusulas y provenance.json con URL, fecha y SHA-256. Se mantiene Leaflet para 2D. No hace falta npm install.

La política de contenido permite solo los proveedores cartográficos concretos y workers locales/blob necesarios para el motor. La ubicación se solicita únicamente al pulsar Mi ubicación y no se guarda en el servidor.

Referencias:
https://maplibre.org/maplibre-gl-js/docs/examples/3d-terrain/
https://github.com/tilezen/joerd/blob/master/docs/attribution.md

## Verificación

32 pruebas automáticas correctas: se añaden validación del intermediario, rechazo de fuentes/encuadres ajenos, caché, máximo de concurrencia y rutas.

Se verificó el dibujo real del terreno con consultas de elevación no nulas en la sierra y una cámara a 65°. Se probaron cambio 2D/3D, inclinación a 40°, relieve ×2, opacidad 0.3, capa oculta y selección del día 11. Revisión visual a 1440 y 390 píxeles sin desbordamiento. La prueba normal del motor no registró errores ni advertencias tras separar las fuentes de terreno y sombreado.

Se simuló pérdida del contexto WebGL y se confirmó el regreso a 2D. No se solicitó ubicación real. Se mantiene pendiente la validación con personas y la observación de siete días.

## Archivos

- public/terrain-map.js: motor y cámara 3D, carga diferida.
- public/live-map.js: coordinación de vistas y controles compartidos.
- map-3d-domain.mjs: elevación, encuadres y URL WMS.
- map-wms-proxy.mjs: intermediario local restringido y caché.
- test/map-3d.test.mjs: pruebas de las reglas y el intermediario.
