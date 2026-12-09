# V3 — Mapa propio de distritos y difusión

Entrega: 4 de diciembre de 2026.

## Mapa de distritos

- Es un SVG propio con los 78 distritos coloreados por nivel. Se puede ver para hoy o para mañana.
- Al tocar un distrito, se elige. El distrito elegido se marca con borde.
- No usa teselas externas. Los límites (`data/v1/limites.json`, unos 70 KB comprimidos) se descargan solo al abrir el mapa y quedan guardados para usarlos sin conexión.
- Usa los mismos colores que SENAMHI: amarillo, naranja y rojo.
- El mapa detallado anterior (Leaflet y relieve 3D) sigue disponible en la versión local. Se carga bajo demanda y abre en 2D.

## Compartir

- **WhatsApp:** un mensaje con el distrito, el nivel de hoy y de mañana, el número del aviso, los dos ríos más cercanos y el enlace del distrito.
- **Copiar enlace:** `?d=UBIGEO` abre directamente ese distrito.

## Boletín para radio y grupos

`data/v1/boletin.txt` es texto plano. Contiene:

- hora de la consulta;
- distritos por nivel y provincia, para hoy y mañana;
- ríos en alerta;
- teléfonos de emergencia (115, 116, 106 y 105);
- la fuente.

Si los niveles no salen de polígonos, la línea lo indica con «(por provincia)». Antes de la primera consulta completa no lista niveles. Con una copia vieja o incompleta dice «Sin actualizar desde…» y no afirma «Sin avisos». Un aviso de río vigente aparece aunque la estación no transmita. Con `KAUSAY_URL` agrega el enlace del sitio.

## Archivos

`public/district-map.js`. Las funciones `bulletinText` y `districtMessage` están en `official-domain.mjs`.
