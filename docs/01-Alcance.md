# Alcance inicial de Kausay

Fecha de inicio: 2 de noviembre de 2026.

## Objetivo

Reunir eventos por lluvias en Tumbes y Piura, mostrar sus fuentes y conservar cómo cambia la información. La primera etapa es local y de carga manual.

## Primera versión

Consulta por departamento, búsqueda, filtros por información y revisión, ficha de evento, enlace original, historial, formulario de registro y edición, descarga CSV y catálogo de fuentes.

## Decisiones

1. Una publicación no es necesariamente un nuevo evento. Existe una comprobación básica para evitar duplicar fenómeno, lugar, departamento y fecha. No detecta nombres alternativos: necesita revisión humana.
2. Se distingue impacto reportado, observación y pronóstico.
3. Un evento revisado necesita una nota que explique qué se comprobó. Cambiar un evento no elimina su versión anterior.
4. Los dos registros iniciales son referencias históricas pendientes de revisión. No son alertas vigentes ni datos de hoy.
5. Los datos se guardan en un archivo local. Solo debe ejecutarse una instancia por archivo de trabajo.
6. No hay dependencias externas. Node.js incluye lo necesario para iniciar y probar esta versión.

## Lo que sigue

1. Recuperar documentos originales de los dos registros iniciales y completar su revisión.
2. Validar durante una semana la disponibilidad de COEN, SINPAD y SENAMHI; registrar fallas y frecuencia observada.
3. Definir campos para código SINPAD, cifras con unidad y periodo, cobertura y vencimiento de avisos.
4. Validar con cinco usuarios si encuentran un evento y su fuente en menos de dos minutos.
5. Añadir recolección automática solo después de confirmar acceso y reglas de uso de cada fuente.

## Antes de publicar en internet

Se necesitarán cuentas y permisos para quienes editan, una base de datos para varios usuarios, copias de seguridad, revisión del tratamiento de datos y un responsable editorial. La versión actual no está preparada para publicarse directamente.
