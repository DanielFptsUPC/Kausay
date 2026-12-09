# Conexión real con SENAMHI y presentación clara

Fecha: 3 de noviembre de 2026. Versión: 0.3.

## Resultado de la investigación

La página tradicional de SENAMHI respondió HTTP 503 durante las pruebas. El Observatorio sí respondió y sus recursos públicos mostraron un servicio de avisos accesible sin clave. Se comprobó una respuesta real tanto con Python como con Node.js.

- Observatorio: https://observatorio.senamhi.gob.pe/gestion-riesgo-desastres/avisos-meteorologicos
- Listado público: https://servicios.senamhi.gob.pe/api/risks/weather-warnings
- Ejemplo de detalle consultado: https://servicios.senamhi.gob.pe/api/risks/weather-warnings/29348

El servicio devuelve número, título, inicio, fin, nivel máximo, descripción, publicación, mapas diarios, departamentos, provincias y recomendaciones. Es el servicio usado por la propia página; no se encontró una garantía pública de estabilidad para integraciones externas. Su estructura puede cambiar y entonces debe revisarse el conector.

## Qué se implementó

Kausay consulta el listado al iniciar y cada 15 minutos mientras su servidor está encendido. Busca avisos sobre precipitación y consulta sus detalles. Solo muestra aquellos cuyo detalle incluye Piura o Tumbes. No utiliza noticias ni capturas para completar datos faltantes.

Los avisos oficiales se muestran primero. Los pronósticos ingresados a mano quedan en un bloque separado. La página revisa el estado local cada minuto; no hace una nueva consulta externa por cada visitante.

## Qué ve la persona

1. Departamento y provincia que quiere consultar.
2. Qué se espera: un título sencillo sobre lluvias, conservando el título original dentro del detalle.
3. Cuándo: inicio y fin con horas de Perú.
4. Provincias mencionadas por la fuente, sin afirmar que todo su territorio esté expuesto por igual.
5. Nivel máximo del aviso completo, con una aclaración para consultar el mapa por localidad.
6. Recomendación original de SENAMHI para ese nivel máximo.
7. Hora de emisión, última consulta exitosa y enlace al aviso y mapa oficial.

No se generan recomendaciones nuevas con IA. El texto original y los detalles por día pueden desplegarse para comprobar el resumen. Los acumulados regionales no se presentan como mediciones ni como lluvia exclusiva de una ciudad.

## Intensidad no es probabilidad

El campo numérico de probabilidad no aparece en los avisos consultados. Kausay dice que no está publicado. Un nivel máximo extremo de un aviso que abarca varias regiones no significa que todo Piura o Tumbes tenga nivel extremo. Tampoco demuestra probabilidad alta de inundación.

## Qué pasa si falla

Se conserva la última copia obtenida. La pantalla muestra que está pendiente de actualización, la fecha real de consulta y un enlace para revisar SENAMHI. Después de 30 minutos sin consulta exitosa también se marca como desactualizada. Un cambio de formato, una fecha inválida o el fallo de uno de los detalles impide sustituir la copia completa por información parcial.

No encontrar avisos no se interpreta como ausencia de peligro. Esta primera conexión no incluye aún avisos de 24 horas, avisos hidrológicos ni de activación de quebradas.

## Dónde quedan los datos

`data/senamhi-cache.json` contiene los avisos normalizados, las respuestas originales y hasta diez copias anteriores cuando cambia la información. Es una copia operativa limitada, no un archivo histórico permanente.

Los eventos manuales siguen en `data/store.json` y no se modifican por esta conexión. La exportación CSV actual corresponde a esos registros manuales, no al bloque automático de SENAMHI.

Si cierras el servidor, Kausay deja de consultar. No se ha configurado una tarea de Windows ni alojamiento externo. Para trabajar de forma continua, ese será un paso posterior.

## Criterio de diseño

La OMM recomienda que los mensajes expliquen qué ocurre, dónde, cuándo, los impactos previstos y las acciones recomendadas; además deben mostrar incertidumbre y procedencia. En esta versión solo se muestran impactos y acciones si están respaldados por el producto consultado.

Referencias:

- OMM: https://public.wmo.int/resources/wmo-bulletin/wmo-bulletin-vol-71-1-2022/communicating-life-saving-action-enhancing-messaging-early-warnings-systems
- SENAMHI, interpretación de avisos: https://www.gob.pe/9323-consultar-los-avisos-meteorologicos-mas-recientes-en-peru

## Próximas mejoras

Validar disponibilidad durante siete días, revisar cambios del formato y condiciones de reutilización antes de una operación pública. Después añadir avisos de 24 horas y de quebradas con sus propios campos y sin mezclar sus niveles con probabilidad de lluvia.

## Verificación de esta entrega

Pasaron 12 pruebas automáticas. Se comprobó una consulta real desde Node.js y desde la aplicación: se recibieron los avisos 451 (Piura y Tumbes) y 448 (Piura). La consulta se completó el 3 de noviembre de 2026 a las 08:58, hora de Perú. Se verificaron los filtros de Tumbes y Zarumilla, el enlace al aviso original y la pantalla de 390 píxeles sin desbordamiento horizontal. Los dos registros manuales permanecen separados. La vista temporal de prueba se detuvo al finalizar; para operar la app se debe abrir su iniciador.

