> Estado actual: versión 0.4, ver [Avisos por día](09-Avisos-v0.4.md). El contenido siguiente documenta la versión 0.3.

# Mapa del sistema Kausay

Estado documentado: 3 de noviembre de 2026. Versión instalada: **0.3.0**.

## Qué es

Kausay reúne información sobre lluvias en Tumbes y Piura. La pantalla inicial presenta avisos oficiales de SENAMHI en un lenguaje sencillo, con fechas, lugares, recomendaciones y enlaces. También mantiene un archivo manual de eventos y de otros pronósticos.

## Qué funciona hoy

| Parte | Estado actual | Nota relacionada |
|---|---|---|
| Pantalla de entrada | Pronósticos es la primera sección; permite elegir departamento y provincia para los avisos oficiales | [[05-Conexion-SENAMHI]] |
| Conexión SENAMHI | Consulta al iniciar y cada 15 minutos mientras el servidor está encendido | [[05-Conexion-SENAMHI]] |
| Avisos oficiales | Se filtran los avisos meteorológicos de lluvia cuyo detalle incluye Piura o Tumbes | [[05-Conexion-SENAMHI]] |
| Actualización en pantalla | La página consulta el estado local cada minuto; esto no provoca una consulta externa por visitante | [[05-Conexion-SENAMHI]] |
| Fallos de conexión | Conserva la última copia y avisa que necesita actualizarse; también la marca si pasa más de media hora sin consulta exitosa | [[05-Conexion-SENAMHI]] |
| Pronósticos manuales | Formulario con origen, emisor, intensidad, probabilidad y vigencia en hora de Perú | [[04-Pronosticos]] |
| Archivo territorial | Registro, edición, búsqueda y filtros de eventos por lluvias | [[01-Alcance]] |
| Historial | Conserva versiones de los registros manuales; el conector conserva hasta diez copias previas cuando cambia la información | [[03-Bitacora]] y [[05-Conexion-SENAMHI]] |
| Exportación | CSV del estado actual del archivo manual; no incluye los avisos automáticos ni el historial completo | [[01-Alcance]] |
| Catálogo | Once fuentes; solo los avisos meteorológicos de lluvia de SENAMHI tienen conexión automática | [[02-Fuentes]] |
| Diseño | Revisado en escritorio y en una pantalla de celular de 390 píxeles | [[03-Bitacora]] |

## Cómo viaja la información oficial

1. El servidor de Kausay consulta el listado público de SENAMHI.
2. Busca avisos de precipitación y obtiene sus detalles.
3. Comprueba formato, fechas e identidad del aviso.
4. Revisa si los mapas diarios incluyen Piura o Tumbes.
5. Guarda la respuesta original y una versión organizada para la pantalla.
6. La página muestra tarjetas con filtros, vigencia, fuente y última consulta exitosa.

Si un detalle falla o cambia de formato, no reemplaza la copia completa por una descarga parcial. El servicio público puede cambiar: no se ha confirmado una garantía de estabilidad para integraciones externas.

## Reglas para no cambiar el significado

- Intensidad de lluvia y probabilidad son campos distintos.
- El nivel máximo del aviso completo no equivale al nivel de todas sus provincias o distritos.
- No se inventan porcentajes cuando el servicio oficial no los publica.
- Las provincias mencionadas no implican que todo su territorio tenga el mismo peligro.
- Las recomendaciones se toman del aviso original; no se generan con IA.
- Una consulta exitosa indica que se obtuvo información, no que el pronóstico haya ocurrido.
- Que no aparezca un aviso no demuestra ausencia de peligro.
- Una interpretación de Windy/ECMWF se identifica como tal y no se convierte en aviso de SENAMHI.

## Dónde está cada cosa

Código: `C:\Users\sx500\Desktop\sistemas\Kausay`.

| Archivo o carpeta | Explicación sencilla |
|---|---|
| `Iniciar Kausay.cmd` | Iniciador para Windows |
| `package.json` | Nombre, versión y comandos del proyecto |
| `server.mjs` | Abre la aplicación, entrega los datos y coordina las consultas |
| `senamhi.mjs` | Consulta SENAMHI, comprueba respuestas y conserva copias |
| `model.mjs` | Reglas del archivo manual, versiones y descarga CSV |
| `forecast-rules.mjs` | Reglas de fechas, vigencia y probabilidad de pronósticos manuales |
| `public/index.html` | Estructura de la página |
| `public/styles.css` | Colores, tamaños y adaptación a celular |
| `public/app.js` | Navegación, eventos y formularios |
| `public/official-forecasts.js` | Tarjetas y filtros de los avisos oficiales conectados |
| `public/forecasts.js` | Tarjetas y formulario de los pronósticos manuales |
| `public/forecast-reference.png` | Captura aportada, conservada como referencia pendiente |
| `data/seed.json` | Catálogo y dos antecedentes iniciales |
| `data/store.json` | Registros manuales de trabajo y su historial |
| `data/senamhi-cache.json` | Última copia oficial, respuestas originales y versiones anteriores limitadas |
| `test/` | Comprobaciones automáticas |
| `docs/` | Copia de las notas dentro del proyecto |

Las notas principales están en esta carpeta de Obsidian. La copia de `docs/` no se sincroniza sola: se actualiza durante el desarrollo. Si cambias una nota en Obsidian, no se traslada automáticamente al código ni a `docs/`.

## Direcciones de consulta

- App local: http://127.0.0.1:4321
- Listado de SENAMHI: https://servicios.senamhi.gob.pe/api/risks/weather-warnings
- Observatorio: https://observatorio.senamhi.gob.pe/gestion-riesgo-desastres/avisos-meteorologicos
- Estado del conector dentro de Kausay: http://127.0.0.1:4321/api/official-forecasts
- Registros manuales dentro de Kausay: http://127.0.0.1:4321/api/data

## Pruebas realizadas

La última comprobación de la versión 0.3 terminó con **12 pruebas correctas y ninguna fallida**. Se probaron reglas de datos, historial, duplicados básicos, exportación, guardado tras reiniciar, fechas de pronósticos y recuperación ante fallos de la fuente.

En la consulta real del 3 de noviembre de 2026 se recibieron los avisos 451 y 448. Ese resultado es evidencia de la prueba, no un listado actualizado permanentemente en esta nota. Los valores actuales se consultan en la aplicación.

## Qué falta

1. Observar durante siete días la estabilidad del servicio y la calidad de la presentación.
2. Conectar avisos de lluvia para 24 horas, activación de quebradas y avisos hidrológicos. Todavía no están integrados.
3. Revisar los dos antecedentes manuales contra los documentos originales.
4. Validar canales estables del COER Piura y del COER Tumbes.
5. Probar la comprensión con usuarios: si reconocen qué se prevé, dónde, cuándo y de qué fuente viene.
6. Preparar usuarios, permisos, respaldo y alojamiento antes de publicar en internet.

## Límites operativos

Es una aplicación local para una computadora y una instancia de servidor por archivo de datos. Si se cierra el servidor o la computadora, deja de consultar. No se ha creado una tarea programada de Windows, un servicio permanente ni un despliegue público. No hay notificaciones de emergencia. La captura de redes está separada de los avisos oficiales revisados.
