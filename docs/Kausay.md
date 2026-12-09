# Kausay

Nivel oficial de aviso de lluvia por distrito y estado de los ríos en **Piura y Tumbes**, con datos de SENAMHI.

Actualizado: **4 de diciembre de 2026**. Versión actual: **4.0.0**.

## Estado actual

- Nivel de hoy y de mañana para cada uno de los 78 distritos, calculado con los polígonos oficiales de SENAMHI, con la recomendación oficial de ese nivel.
- 15 estaciones de río con caudal o nivel, tendencia y avisos hidrológicos.
- Mapa propio de distritos, mensaje para WhatsApp, boletín de texto, datos abiertos y widget.
- Modo público de solo lectura y exportación estática para un CDN. Sin conexión muestra la última copia.
- Archivo de eventos editable, solo en la versión local.

Todavía no está publicado en internet. Falta elegir proveedor, dominio y dónde corre el recolector, que debe estar en Perú.

## Mapa de notas

| Nota | Qué encontrarás |
|---|---|
| [[14-Auditoria-y-alcance]] | Auditoría para uso masivo, alcance, no objetivos y diferenciales |
| [[15-V1-aviso-por-distrito]] | V1: nivel por distrito y modo público |
| [[16-V2-rios]] | V2: ríos y avisos hidrológicos |
| [[17-V3-mapa-y-difusion]] | V3: mapa de distritos, WhatsApp y boletín |
| [[18-V4-resiliencia]] | V4: CDN, sin conexión, datos abiertos, widget y prueba de carga |
| [[03-Bitacora]] | Historia del desarrollo |
| [[05-Conexion-SENAMHI]] | Conexión a los avisos de SENAMHI |
| [[06-Mapa-del-sistema]] | Mapa del sistema hasta la versión 0.3 |
| [[02-Fuentes]] | Catálogo de fuentes |
| [[01-Alcance]], [[04-Pronosticos]] | Alcance y pronósticos de las primeras versiones |

## Abrir Kausay

1. Ve a `C:\Users\sx500\Desktop\sistemas\Kausay`.
2. Haz doble clic en `Iniciar Kausay.cmd` o escribe `npm start`.
3. Abre http://127.0.0.1:4321 en el navegador.

Modo público: `npm run public`. Copia para CDN: `npm run build:static -- dist --refresh`.

## Datos y respaldo

- `data/districts.json`: límites de los 78 distritos.
- `data/senamhi-cache.json` y `data/senamhi-archive.json`: avisos, niveles por distrito y respuestas originales.
- `data/rivers-cache.json`: estaciones y avisos hidrológicos.
- `data/store.json`: archivo de eventos.

Para respaldar, detén el servidor y copia la carpeta `data`. No hay respaldo automático.

## Verificación más reciente

43 pruebas automáticas correctas, 0 fallidas. Consulta real a SENAMHI: aviso 496 con 78 distritos por día y 15 estaciones de río. Prueba de carga en esta PC: 6.775 pedidos por segundo, p95 de 41 ms, sin errores.

## Próximos pasos

- Publicar: proveedor, dominio y recolector en Perú.
- Activación de quebradas por distrito.
- Historial de la temporada por distrito.
- Validar siete días de disponibilidad y probar con vecinos.

## Ubicaciones

Código: `C:\Users\sx500\Desktop\sistemas\Kausay`.

Notas principales: `C:\Users\sx500\Documents\Daniel Trujillo Vault\Business\Sistemas\Piuraa\Kausay`. Las notas de cada entrega están en `cambios`.

Existe una copia de estas notas en `docs/` del proyecto. **No hay sincronización automática** entre ambas carpetas.
