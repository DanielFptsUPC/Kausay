# Hito 1 — Corpus y acceso a fuentes

Corte: 10 de noviembre de 2026, hora de Perú. Disponibilidad: 15–20 horas semanales durante seis semanas. Sin contactos locales confirmados.

## Resultado

Se revisó Kausay 0.3: ya tiene aplicación, historial, CSV y conector SENAMHI. No se reemplazaron sus dos registros iniciales, store.json ni la caché operativa.

Se consultaron 16 candidatos: 10 documentos de contenido y 2 páginas de catálogo recuperados; cuatro páginas COEN fallaron por ENOTFOUND desde este entorno. Los catálogos no cuentan como documentos sustantivos ni descargas de anexos.

Los originales están en data/hito1/runs/. Cada corrida guarda HTTP, URL final, hora UTC, bytes y SHA-256. latest.json señala la corrida más reciente. Acceso exitoso no certifica hechos: reviewStatus permanece pendiente. La consulta no sustituye publicación ni ocurrencia.

## Repetir

Desde Kausay ejecutar: npm run hito1:collect

El manifiesto está en data/hito1/documents.json. Máximo tres solicitudes simultáneas, dos intentos y tiempo limitado. Cada ejecución añade una carpeta sin modificar eventos manuales. Es una muestra fija, no un descubridor de avisos. El aviso 462 será histórico al vencer; la aplicación conserva su conector de vigentes.

Los TXT son extracción básica para inspección, con navegación y entidades HTML residuales. No son un extractor de campos validado. Usar HTML/JSON originales como evidencia. Revisar condiciones de reutilización antes de redistribuirlos públicamente.

## Decisiones

- Piloto provisional: ciudad/distrito Tumbes. Bellavista, Pampa Grande y San José son candidatos; falta selección con usuarios.
- Cruz Blanca corresponde a Pampas de Hospital: no ubicarla en ciudad Tumbes.
- Publicaciones de Piura sirven para contraste de formatos, no para un balance de daños.
- Ocho documentos de Defensoría sesgan la muestra hacia supervisión institucional; no representan todas las emergencias.
- Cinco fichas de lectura en data/hito1/review-notes.json. No se importan: incluyen fechas desconocidas y supervisiones que no encajan en las categorías actuales.
- Catálogo SINPAD recuperado; CSV aún no descargados ni inspeccionados. Catálogo PPRRD recuperado; PDF y coordenadas pendientes.
- Dos corridas en una sesión no demuestran estabilidad de siete días.
- Los registros iniciales Corralitos/Matapalo continúan pendientes; no se fusionó Corralitos con Casitas sin evidencia del episodio.

## Estado

| Criterio | Estado |
|---|---|
| Revisar avance sin duplicarlo | Hecho |
| Recuperar 10–15 documentos | 10 documentos y 2 catálogos |
| Guardar originales y trazabilidad | Hecho |
| Comprobar acceso en esta sesión | Hecho; COEN con fallo DNS |
| Preparar validación | 8 rutas en 08-Validacion-local.md |
| Confirmar participantes | Pendiente; ningún mensaje enviado |
| Estabilidad de siete días | Pendiente |
| Anexos PDF y microdatos CSV | Pendiente |

## Siguiente trabajo de aprendizaje

1. Leer cinco originales y contrastar review-notes.json, diferenciando visita y daño.
2. Etiquetar localidad, alcance y tipo documental de diez documentos; conservar null si falta un dato.
3. Medir minutos por documento antes de automatizar extracción.
4. Separar evaluación por incidente: versiones del mismo episodio permanecen juntas.
5. Realizar tres entrevistas y decidir sectores.

Parte documental preparada; validación social abierta.

## Comprobaciones de entrega

15 pruebas automáticas correctas, 0 fallidas. Se comprobaron los SHA-256 de las 12 respuestas recuperadas. inventory.csv incluye los 16 intentos y corpus.json solo los 10 documentos de contenido. Las dos páginas de catálogo y los cuatro fallos se excluyen de ese corpus. No se validó una descarga de sus PDF/CSV anexos. Los registros manuales y la caché operativa mantienen fecha de modificación anterior a esta entrega.
