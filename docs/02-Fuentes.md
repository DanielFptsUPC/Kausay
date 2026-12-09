# Catálogo inicial de fuentes

El catálogo de la aplicación contiene once puntos de consulta. Fue elaborado a partir de la investigación de este chat. Desde la versión 0.3 existe una conexión automática comprobada a los avisos meteorológicos de lluvia de SENAMHI; las demás fuentes permanecen como consulta manual. Ver [[05-Conexion-SENAMHI]].

| Fuente | Uso principal | Acceso inicial |
|---|---|---|
| COEN–INDECI | Daños y respuesta, número y versión de los reportes | Consulta manual de web/PDF |
| SINPAD | Identificar emergencias por ubicación y código | Formulario público |
| SENAMHI Avisos | Fenómeno previsto, nivel y vigencia | Web y boletines |
| SENAMHI Dirección Zonal 1 | Información regional de lluvias y ríos | Directorio de servicios |
| Gobierno Regional de Piura | Estado hidrometeorológico Chira–Piura | Descargas por fecha |
| SUTRAN | Estado de vías | Visor público |
| ENFEN | Contexto climático | Comunicados/PDF |
| CENEPRED–SIGRID | Estudios y escenarios de riesgo | Biblioteca y visor |
| Defensoría del Pueblo | Supervisión de preparación y atención | Noticias e informes |
| Diario Correo | Detección y cobertura local | Artículos |
| Perú21 | Contraste periodístico | Artículos |

Los enlaces y descripciones están en `data/seed.json` y en la sección Fuentes de la aplicación. El archivo de trabajo `data/store.json` conserva la copia usada por la aplicación.

## Pendientes importantes

- Validar canales estables del COER Tumbes y COER Piura desde sus gobiernos regionales.
- Añadir RPP, Andina y El Tiempo cuando se definan los canales y su revisión.
- Verificar condiciones de reutilización y posibilidades de consulta automática. No se ha demostrado una API pública para cada fuente.
- Conservar la fecha del hecho, la fecha de publicación y la fecha de revisión por separado.
- Una noticia que reproduce un reporte no es una confirmación independiente.

## PISCO

PISCOp podrá servir para contexto histórico en una etapa posterior. No se usa para llenar la sección de eventos actuales.

