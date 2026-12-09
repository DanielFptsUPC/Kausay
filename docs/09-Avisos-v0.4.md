# Avisos oficiales — versión 0.4

Fecha de entrega: 10 de noviembre de 2026.

## Cambios

- Selección Hoy, Mañana y Periodo completo en hora de Perú. Se conservan provincias por día y sus códigos (departamento + provincia, cuatro dígitos; no son UBIGEO de distrito).
- Se conserva la zona elegida. La selección por día no asigna el máximo peligro del aviso completo a todas las localidades.
- Detalles independientes: fallo de un aviso conserva su copia anterior; otros pueden actualizarse. Se muestra actualización incompleta y fecha de consulta individual.
- Tres intentos como máximo para fallos de red, HTTP 408/429 y 500/502/503/504. Espera progresiva 0,5 y 1 segundo, o Retry-After si pide más. Esperas superiores a 30 segundos se guardan como pausa por URL sin bloquear el proceso. Formato incorrecto o HTTP 400 no se reintentan.
- Archivo persistente con versiones, originales y SHA-256. Migra las copias anteriores que puedan reconstruirse con sus originales y fechas; no inventa cobertura ni timestamps. Una ausencia en un índice descargado correctamente se registra como not-listed, no como cancelación.
- Exportación CSV de la última versión por aviso/día/provincia y JSON con todas las versiones y originales. Desde la pantalla Avisos, desplegar Descargar archivo de avisos.
- Capa oficial diaria mediante WMS, bajo demanda, con enlace permanente al mapa original y alternativa si falla la imagen. Es una capa de peligro sin base de calles; no permite afirmar que una vivienda esté expuesta.
- Fichas ordenadas por fecha: lugar, horario, texto diario, mapa y detalles. El nivel máximo global queda dentro del texto original.
- Registro local de consultas y un informe de los últimos siete días de observación.

## Archivos operativos

| Archivo | Uso |
|---|---|
| data/senamhi-cache.json | Copia de trabajo, fallos y pausas de consulta |
| data/senamhi-archive.json | Versiones de cada aviso y respuestas originales |
| data/senamhi-requests.jsonl | Un registro por corrida, intentos, HTTP, duración y errores |

No se modificaron las reglas del archivo manual ni sus registros. Los originales descargados durante las pruebas quedaron aislados del archivo manual.

## Comandos

- npm start: iniciar servidor.
- npm test: pruebas automáticas.
- npm run official:report: informe JSON de consultas observadas en los últimos siete días.
- npm run hito1:collect: muestra documental, independiente del conector de avisos.

API local:
- GET /api/official-forecasts: estado y avisos con cobertura diaria.
- GET /api/official-archive: versiones y originales.
- GET /api/official-archive?id=29359: un aviso.
- GET /api/official-archive?format=csv: última versión por día/provincia.

El registro ocurre al iniciar y cada 15 minutos mientras Kausay esté encendido. No se instaló un servicio de Windows ni una automatización. Un hueco en el registro no demuestra caída de SENAMHI. La diferencia entre emisión y primera captura tampoco mide por sí sola la demora real de ingestión.

## Verificación

Se comprobaron consulta real a SENAMHI, capa WMS HTTP 200 image/png, filtros de día, historial, JSON y CSV. Revisión visual a 390 píxeles y escritorio; sin desbordamiento horizontal. Se simuló fallo de imagen para comprobar la alternativa.

Las pruebas cubren medianoche Perú, cobertura de provincia solo mañana, caducidad, fallo parcial, caída del índice, Retry-After, reinicio y archivo de más de diez versiones. El total final se registra en la bitácora de entrega.

## Validación pendiente

La acción de validación social está preparada, no ejecutada. Ver 08-Validacion-local.md y 10-Prueba-de-uso.md. No hubo invitaciones enviadas ni entrevistas. Siete días de disponibilidad requieren futuras ejecuciones reales; el informe declara la duración efectivamente observada.

## Límites

No interpreta ausencia como cancelación ni anuncia ausencia de peligro. No integra todavía ríos ni quebradas. El mapa usa la capa oficial, no un modelo propio de inundación. La persistencia continúa siendo local para un solo proceso; respaldar la carpeta data con el servidor detenido. El archivo crece con el uso y requiere revisar espacio y retención antes de alojarlo públicamente.

Ajuste de verificación: npm test se limita a test/*.test.mjs para excluir las copias de pruebas dentro de backups/. El respaldo es de restauración por archivos, no otra aplicación ejecutable.
