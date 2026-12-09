# Bitácora de desarrollo

## 2 de noviembre de 2026 — Primera versión local

### Solicitud

El proyecto se llama Kausay. El código se guarda en `C:\Users\sx500\Desktop\sistemas\Kausay`. Las notas se guardan también en `C:\Users\sx500\Documents\Daniel Trujillo Vault\Business\Sistemas\Piuraa\Kausay`.

### Trabajo realizado

- Se revisaron ambas carpetas: estaban vacías y no se encontraron instrucciones AGENTS.md aplicables en las rutas revisadas.
- Se eligió una aplicación local sin instalación de paquetes: utiliza Node.js y páginas HTML, CSS y JavaScript.
- Se preparó una interfaz adaptable a computadora y celular, con colores de territorio: verde, crema y naranja.
- Se implementaron filtros, búsqueda, fichas, registro manual, edición con historial y exportación CSV.
- Se añadió un catálogo de once fuentes y dos registros documentales iniciales, ambos pendientes de revisión.
- Se añadieron comprobaciones para los campos, el guardado, las versiones y los duplicados básicos.

### Decisiones de información

No se muestran indicadores de emergencias activas. Los contadores son registros del archivo y no balances de afectados. El piloto no se conecta todavía a servicios externos. Las cifras de los registros iniciales no se presentan como verificadas hoy.

### Comprobaciones

Las pruebas de las reglas de datos pasaron en la primera ejecución. La prueba de conexión local fue bloqueada por el entorno de permisos (EACCES); se volvió a ejecutar con acceso autorizado para comprobar el servidor. El resultado final y la revisión visual se anotarán al terminar esta entrega.

Resultado final: **5 pruebas correctas, 0 fallidas**. Se comprobó que el servidor rechaza solicitudes de escritura desde otro origen, conserva registros y versiones al reiniciar y exporta solo el departamento solicitado. La revisión visual confirmó escritorio y móvil (390 píxeles), sin desbordamiento horizontal, apertura de ficha, filtros, catálogo y formulario. El formulario no se usó para introducir registros ficticios en el archivo de trabajo.

### Límites conocidos

- Uso en una computadora y un servidor a la vez.
- Sin usuarios, base de datos compartida, notificaciones ni consultas automáticas.
- Los eventos tienen fecha por día; aún no incluyen hora, código SINPAD, métricas estructuradas ni campos propios de vigencia.
- El historial completo queda en el archivo de trabajo; la descarga CSV incluye el estado actual.
- Las notas de la bóveda y del proyecto se copian en esta entrega; no hay sincronización automática entre ambas.

## 3 de noviembre de 2026 — Pronósticos por zona (0.2)

Se agregó una sección de pronósticos con vigencia en hora peruana, origen, emisor, modelo, intensidad y probabilidad documentada. La captura aportada se conserva como referencia pendiente; no se publicó como aviso oficial. Se mantienen la carga manual y los registros anteriores. Pasaron nueve pruebas automáticas y una prueba de guardado desde el navegador con datos aislados. Ver [[04-Pronosticos]].


## 3 de noviembre de 2026 — Pronósticos como pantalla inicial

Al abrir Kausay ahora aparece Pronósticos, con un encabezado directo y sin la presentación grande. La navegación mantiene Territorio, Fuentes y El proyecto. Se agregaron accesos a avisos meteorológicos, lluvia para 24 horas y reportes de muy corto plazo de SENAMHI. Son enlaces de consulta: aún no descargan ni actualizan los registros de Kausay. La captura aportada declara Windy/ECMWF; no se puede afirmar que su autor consultó SENAMHI.


## 3 de noviembre de 2026 — Primera conexión real a SENAMHI (0.3)

Se investigó cómo consulta datos el Observatorio de SENAMHI y se comprobó su servicio público. Se añadió consulta al iniciar y cada 15 minutos, copia local con evidencia, historial limitado de cambios y aviso si falla o envejece la información. La pantalla inicial explica qué se espera, dónde y cuándo, con recomendaciones de la fuente. El máximo de peligro del aviso no se presenta como peligro de toda una localidad y no se inventan porcentajes. Pasaron 12 pruebas y la comprobación real en escritorio y móvil. Ver [[05-Conexion-SENAMHI]].


## 3 de noviembre de 2026 — Organización completa en Obsidian

Se revisó la carpeta de notas y se detectó que el inicio del índice aún describía la versión 0.1. Se reescribió el índice con el estado 0.3 y enlaces a todas las notas, se creó [[06-Mapa-del-sistema]] con funciones, archivos, datos, pruebas y pendientes, y se aclaró el estado del catálogo de fuentes. No se modificó el código ni los datos de la aplicación.


## 10 de noviembre de 2026 — Hito 1 documental

Se revisó el avance 0.3 y se añadieron recolector, manifiesto, originales, auditoría y cinco notas de lectura. 16 candidatos: 10 documentos y 2 catálogos recuperados; 4 accesos COEN fallidos por DNS desde este entorno. Ocho rutas de validación y guion de entrevista preparados. Ningún contacto ni cambio a store.json, seed.json o caché operativa. Ver 07-Hito-1.md y 08-Validacion-local.md.
## 10 de noviembre de 2026 — Avisos por día (0.4)

Se aplicó el plan técnico de corto plazo: cobertura diaria, códigos de provincia, filtros Hoy/Mañana/Periodo completo, recuperación parcial por aviso, reintentos acotados con Retry-After, archivo permanente con originales y SHA-256, CSV/JSON oficiales y capa WMS diaria con alternativa ante fallo. Se añadió registro de consultas e informe de siete días. Se preparó el protocolo de prueba de uso sin contactar personas.

Verificación: 22 pruebas automáticas correctas, 0 fallidas. Consulta real a SENAMHI correcta y capa WMS recibida con HTTP 200 image/png. Revisión de escritorio y móvil de 390 píxeles sin desbordamiento; se comprobó historial, descargas, filtros y fallo de imagen simulado. Las entrevistas y los siete días de observación continúan pendientes. Ver 09-Avisos-v0.4.md y 10-Prueba-de-uso.md.

El informe de cambios también se guarda en la carpeta cambios indicada por AGENTS.md. Antes de instalar, se comparan los archivos con la copia inicial para no sobrescribir ediciones concurrentes y se crea respaldo.

## 10 de noviembre de 2026 — Mapa interactivo 0.5

Se añadió mapa 2D navegable con base OpenStreetMap y capas diarias oficiales SENAMHI. Filtros sincronizados, opacidad, encuadre, pantalla ampliada y ubicación opcional. Se conserva la vista en consultas periódicas. Leaflet 1.9.4 se incluye localmente con licencia y procedencia. No se modifican los registros manuales. 27 pruebas correctas y revisión de escritorio/móvil; se comprobaron capas reales y fallo de imagen simulado. Ver 11-Mapa-interactivo.md. El informe se guarda también en cambios, según AGENTS.md.

## 10 de noviembre de 2026 — Relieve 3D (0.6)

Se incorporó MapLibre GL JS 5.10.0 con datos Terrain Tiles Terrarium de Mapzen/AWS, selector 2D/3D, controles de cámara y relieve, y capa SENAMHI sobre el terreno. Se implementó un intermediario local WMS restringido porque la fuente no publica CORS para textura WebGL. Se conserva Leaflet como vista 2D y alternativa ante pérdida gráfica. 32 pruebas correctas y comprobación real de terreno, filtros y capas; revisión móvil/escritorio y pérdida gráfica simulada. Registros manuales conservados. Ver 12-Relieve-3D.md; informe copiado también a cambios según AGENTS.md.

## 4 de diciembre de 2026 — Kausay 4.0: aviso por distrito, ríos, difusión y resiliencia

Se auditó la versión 0.6 para uso masivo en Piura y se definió el alcance: Kausay responde qué nivel oficial de aviso tiene cada distrito hoy y mañana, y cómo están los ríos cerca. La capa oficial había dejado de dibujarse porque SENAMHI cambió el formato del aviso; se corrigió. Se entregaron cuatro versiones:

- V1: nivel por distrito (78) con los polígonos oficiales y modo público de solo lectura, con caché y compresión.
- V2: 15 estaciones de río con tendencia y avisos hidrológicos.
- V3: mapa propio de distritos, mensaje para WhatsApp y boletín de texto.
- V4: exportación estática para CDN, uso sin conexión, datos abiertos (CC BY), widget y prueba de carga.

Se quitaron textos de ayuda, el lema del pie y la captura de Windy, según AGENTS.md. Dos revisiones independientes encontraron 11 problemas. Entre ellos, una caída del servidor con una dirección inválida, copias viejas mostradas como actuales y avisos con «LLUVIA» en singular que se ignoraban. Todos se corrigieron, cada uno con su prueba. Verificación: 43 pruebas correctas; consulta real del aviso 496 con 78 distritos por día; 6.775 pedidos por segundo sin errores en esta PC. Falta publicar y elegir dónde corre el recolector, que debe estar en Perú. Ver [[14-Auditoria-y-alcance]], [[15-V1-aviso-por-distrito]], [[16-V2-rios]], [[17-V3-mapa-y-difusion]] y [[18-V4-resiliencia]]. Informes copiados a cambios, según AGENTS.md.
