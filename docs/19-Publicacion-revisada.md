# Publicación revisada de Kausay

El recolector, la aprobación y la web pública se ejecutan por separado. Se despliegan juntos la interfaz y los datos de una edición completa. El navegador carga los avisos y los ríos desde `data/v1/edicion.json`. Los archivos JSON, CSV y de texto existentes siguen disponibles.

## Recolección y revisión

1. En un equipo con acceso probado a SENAMHI, ejecuta `npm run collect` con Node.js 20 o posterior. Programa esa tarea cada 15 minutos con el Programador de tareas de Windows o el temporizador del sistema. Conserva `.kausay/` en disco persistente. Dos ejecuciones en el mismo directorio de caché se excluyen. Si un cierre forzado dejó el directorio vacío `.collecting`, confirma que no haya un recolector activo antes de retirarlo.
2. Ejecuta `npm run release -- review <SHA256>` con el identificador impreso por el recolector. Muestra el boletín, el estado de las fuentes y la ruta del candidato. Compara el candidato con los avisos originales. Comprueba distrito, nivel, vigencia y unidad. Los fallos quedan en el candidato para diagnóstico.
3. Para aprobar, ejecuta `npm run release -- approve <SHA256> "Nombre del revisor"`. Si encuentras un error, deja la edición sin aprobar. La aprobación registra la identidad declarada por el operador, no incorpora autenticación propia. Limita el acceso al directorio y a la cuenta de despliegue a operadores autorizados.

La aprobación exige la última consulta y una actualización completa de lluvias dentro del plazo que usa Kausay, 30 minutos. Ríos puede quedar degradado y la edición conserva su estado. El identificador vincula la aprobación a los bytes revisados. El paquete se prepara en un directorio temporal y aparece completo tras su promoción. El revisor y el candidato quedan fuera de `site/`.

## Entrega por HTTPS

1. Abre una sesión de Wrangler con una cuenta de Cloudflare que tenga permiso de desplegar el sitio. Define `KAUSAY_CLOUDFLARE_NAME` antes de aprobar si el Worker tendrá un nombre distinto de `kausay`.
2. Ejecuta `npm run release -- check <SHA256>` justo antes de desplegar. Esto comprueba la aprobación, las copias de los archivos y que la consulta siga siendo la última y esté fresca. La salida incluye la ruta absoluta de `wrangler.json`.
3. Ejecuta `npx wrangler deploy --config "RUTA_ABSOLUTA_A_WRANGLER_JSON"` con la ruta del paso anterior. Usa un operador de publicación a la vez y comprueba `data/v1/publicacion.json` en la URL resultante. El contrato no automatiza despliegues ni notificaciones.

El servicio configurado usa únicamente Workers Static Assets. Cloudflare indica que las solicitudes de archivos estáticos son gratuitas e ilimitadas. El plan gratuito admite hasta 20 000 archivos por versión y hasta 25 MiB por archivo. Disponer de un equipo con salida probada desde Perú sigue siendo responsabilidad del proyecto. [Facturación de Static Assets](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/), [límites de Cloudflare Workers](https://developers.cloudflare.com/workers/platform/limits/)

`KAUSAY_STATE_DIR` cambia dónde se guardan candidatos, ediciones y aprobaciones. `KAUSAY_DATA_DIR` cambia solo la caché de los conectores. `KAUSAY_URL` puede contener el enlace público que se añade al boletín. En el flujo nuevo, el recolector guarda la caché en `.kausay/source` por defecto. Usa directorios distintos si también ejecutas el servidor local con recolección activa.

## Qué ocurre cuando falla una etapa

- Si se detiene el recolector o se demora la revisión, sigue publicada la última edición. El navegador comprueba su antigüedad y las fechas de vigencia de los avisos. El boletín y CSV son archivos fechados de esa edición.
- Si falla la red, la descarga supera el tiempo de espera o el servidor responde 5xx o 429, una visita con copia guardada usa esa copia. El mapa oficial externo y la primera visita sin caché dependen de conectividad.
- Una corrección se vuelve a aprobar. Conserva el material vencido como referencia histórica. Para una emergencia real coordina el retiro con el operador del CDN y los canales de difusión. Un teléfono desconectado se entera del retiro al reconectar.

## Servicios opcionales cuando aumente el volumen

- **R2** serviría para guardar históricos de ediciones. La cuota Standard incluye 10 GB-mes y límites mensuales de operaciones. [Precios de R2](https://developers.cloudflare.com/r2/pricing/)
- **D1 y Workflows** servirían para una bandeja remota con varios revisores. D1 Free incluye 100 000 filas escritas por día y 5 GB totales. El flujo actual registra la aprobación desde la terminal. [Precios de D1](https://developers.cloudflare.com/d1/platform/pricing/), [Cloudflare Workflows](https://developers.cloudflare.com/workflows/)
- **Workers AI** podría preparar borradores en un proceso aparte. Su cuota gratuita es de 10 000 unidades de cómputo, llamadas Neurons, al día para los modelos elegibles. La aprobación humana y la publicación seguirían disponibles cuando se agote esa cuota. [Precios de Workers AI](https://developers.cloudflare.com/workers-ai/platform/pricing/)
