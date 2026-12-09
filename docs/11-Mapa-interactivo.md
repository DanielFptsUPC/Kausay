# Mapa interactivo — Kausay 0.5

Entrega: 10 de noviembre de 2026.

## Funciones

Mapa navegable 2D de Tumbes y Piura con calles, localidades, ríos y capa oficial diaria de lluvia. Zoom con botones, teclado y gestos táctiles; arrastrar para desplazarse. Los filtros de departamento, provincia y periodo controlan también el mapa. Periodo completo permite elegir un día, sin superponer días distintos.

Controles: lluvia visible/oculta, opacidad, encuadre de selección, ubicación aproximada solicitada solo al pulsar Mi ubicación y pantalla ampliada. La ubicación no se guarda ni se envía al servidor de Kausay; los proveedores cartográficos reciben las solicitudes de imágenes correspondientes a la vista.

La actualización de los avisos continúa cada 15 minutos mientras el servidor está encendido. El navegador consulta el estado cada minuto y renueva las capas cuando llegan nuevos datos. Conserva el desplazamiento y zoom durante la actualización; cambiar de provincia o departamento vuelve a encuadrar. No es observación meteorológica instantánea.

## Fuentes y dependencias

- Leaflet 1.9.4 estable, incluido localmente en public/vendor/leaflet. Licencia BSD-2-Clause y provenance.json con URL, fecha y SHA-256 de cada archivo.
- Base: https://tile.openstreetmap.org/{z}/{x}/{y}.png. Atribución visible; carga por vista, sin descarga masiva ni modo sin conexión. Se respeta la caché del navegador.
- Capa de avisos: WMS oficial declarado en las respuestas de SENAMHI, host idesep.senamhi.gob.pe. Se permiten solo URL y parámetros seleccionados. Se usa WMS 1.1.1 en EPSG:3857 para alinearse con el mapa base.
- Política Referer: strict-origin-when-cross-origin. La política de contenido permite imágenes únicamente del propio sitio, SENAMHI y el servidor oficial de teselas OSM.

Referencias:
https://leafletjs.com/reference-1.9.4.html
https://operations.osmfoundation.org/policies/tiles/

No se requiere npm install. Leaflet se sirve desde Kausay; las imágenes cartográficas requieren internet. Antes de publicación con tráfico elevado, evaluar proveedor de teselas y sus condiciones.

## Comportamiento de datos

- El encuadre de una provincia no es un polígono de peligro. La extensión pintada es la capa oficial y puede abarcar lugares fuera de la selección.
- No se asigna el nivel máximo del aviso a todos los puntos. La leyenda interpreta los colores de la capa, no predice daño en una vivienda.
- Si no existe capa para la selección, se retira la anterior y se mantiene mapa base con un mensaje explícito; no se afirma ausencia de peligro.
- Fallos de imágenes dejan disponibles las fichas y el enlace al producto original.
- No se colocaron eventos del archivo manual en coordenadas inventadas ni se añadieron reportes ciudadanos ficticios.
- No integra mediciones hidrológicas ni simulación de inundación. El mapa es 2D.

## Verificación

27 pruebas automáticas correctas. Se probaron día único, selección de provincia, vencimiento, datos parciales, dominios autorizados, renovación de capas y rutas de recursos. Se verificaron imágenes reales de OSM y WMS, atribución, cambio a Zarumilla, fecha de mañana, ocultar/mostrar capa, pantalla ampliada y conservación de desplazamiento.

Revisión visual a 1440 y 390 píxeles sin desbordamiento. Consola sin errores ni advertencias durante la prueba normal. Se simuló error de imagen WMS y se comprobó el mensaje de fallo.

No se solicitó ubicación real durante las pruebas. Entrevistas y observación de siete días continúan pendientes.

## Archivos

- public/live-map.js: mapa y controles.
- live-map-domain.mjs: selección, encuadre y fuentes permitidas.
- public/vendor/leaflet/: distribución local y licencia.
- public/official-forecasts.js: sincronización con filtros y actualización.
- server.mjs: rutas y políticas de imágenes.
- test/live-map.test.mjs: reglas cartográficas.
