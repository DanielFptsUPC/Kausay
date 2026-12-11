# Plan V5: lo que nadie te dice de tu distrito

Plan: 8 de diciembre de 2026. Base: Kausay 4.0.0.

## Objetivo

Kausay ya tiene los datos oficiales. La gente no sabe leerlos. V5 traduce cada número de SENAMHI a un hecho que se entiende en 2 segundos:

> Río Piura en Tambogrande: 1.075 m³/s. Le faltan 525 para alerta roja (1.600). Estable.

Inspiración de forma: Amaru (estado grande, una frase, lista revisada con hora). Contenido: solo oficial. Kausay no emite pronósticos propios.

## Ejemplo real (8 dic., 20:40)

| Estación | Valor | Siguiente umbral | Falta | Tendencia |
|---|---|---|---|---|
| Chira, Pte. Simón Rodríguez | 1.579 m³/s | rojo 1.300 | ya en rojo (+279) | sube |
| Piura, Tambogrande | 1.075 m³/s | naranja 1.100 / rojo 1.600 | 25 / 525 | estable |
| Piura, Puente Eguiguren | 627 m³/s | amarillo 900 | 273 | sube |

Avisos vigentes: 501 y 506 (9 al 11 dic.). Nada de esto lo ve hoy un vecino sin abrir tres páginas de SENAMHI.

## Reglas

1. Solo datos y umbrales oficiales. Prohibido estimar "llegaría a rojo en X horas": es un pronóstico propio.
2. Sin dato reciente no hay distancia. Se muestra "sin dato desde…" en gris, nunca un número viejo como actual.
3. Estaciones sin umbral (Sauzal, Pte. Int. Macará) no muestran distancia.
4. AGENTS.md: sin taglines, textos de ayuda ni etiquetas secundarias. Si algo necesita explicación, se rehace el diseño.
5. Respaldo en `backups/pre-v5-<fecha>` antes de tocar código. Nota de cambios en la carpeta `cambios` de la bóveda.

## Fases

### F1. Dominio: del número al hecho (medio día)

`official-domain.mjs`
- `riverStatus(s, now)`: nivel actual, siguiente umbral, cuánto falta (o cuánto excede), tendencia, si el dato es reciente. Caudal en m³/s redondeado; nivel en metros con dos decimales.
- `riverFact(s)`: una línea en lenguaje llano. Casos: en rojo y sube; a menos del 10 % de un umbral; lejos de todo umbral; sin dato.

`rivers.mjs`
- Guardar `levelSince` por estación: cuándo entró a su nivel actual. Permite decir "en rojo desde las 16:00". Hoy solo se guarda la última lectura.

`senamhi.mjs` / caché
- Marcar avisos nuevos (emitidos en las últimas 12 h) para "Qué cambió".

Pruebas nuevas: umbral exacto, sin umbral, dato viejo, nivel en metros, cruce de nivel con `levelSince`.

### F2. Mi distrito, estilo Amaru (1 día)

Orden de arriba hacia abajo en `public/index.html` y `official-forecasts.js`:
1. **Estado grande**: color del nivel oficial de hoy, una palabra (Extrema, Fuerte…), recomendación oficial de ese nivel en una frase.
2. **Qué cambió**: máximo 3 líneas. Aviso nuevo, río que cruzó de nivel, aviso que termina.
3. **Ríos cerca**: las 3 estaciones más cercanas con `riverFact`. La que esté más cerca de su siguiente umbral va primero.
4. **Lo que viene**: mañana y los días restantes de los avisos vigentes (hoy: 506 hasta el viernes 11).
5. **Revisado a las HH:MM** con la fuente. Si está viejo, aquí se dice y todo lo demás pasa a gris.

Se mantiene: selector de distrito, ubicación, mensaje para WhatsApp, teléfonos de emergencia.

### F3. Pestaña "Ahora": la región en una lista (medio día)

Lista ordenada por gravedad, como "Alertas" de Amaru, pero oficial:
- Ríos en rojo, luego los que están a menos del 10 % de su siguiente umbral.
- Avisos meteorológicos e hidrológicos vigentes con fecha de fin.
- Cantidad de distritos por nivel hoy y mañana.

Barra inferior con tres pestañas: Mi distrito, Ahora, Mapa. Archivo, Fuentes y Proyecto pasan al menú.

### F4. Difusión con la misma frase (2 horas)

- `districtMessage` y `bulletinText` usan `riverFact`. El boletín para radio abre con los ríos en rojo y los que están cerca.
- `estado.json` y `rios.json` agregan `siguienteUmbral`, `falta` y `nivelDesde` para quien reutilice los datos.

### F5. Verificación (medio día)

- Todas las pruebas (hoy 43) más las nuevas.
- Celular de 390 px: sin desbordes, estado grande visible sin desplazarse.
- Caso viejo simulado: recolector detenido 2 h. Nada aparece como actual.
- Caso sin umbral y caso de nivel en metros (Salitral).
- Prueba de carga igual a V4.
- Revisión de textos contra AGENTS.md.

## Orden y tiempo

| Fase | Tiempo | Depende de |
|---|---|---|
| F1 Dominio | medio día | nada |
| F2 Mi distrito | 1 día | F1 |
| F3 Ahora | medio día | F1 |
| F4 Difusión | 2 horas | F1 |
| F5 Verificación | medio día | F2, F3, F4 |

Total: 2,5 a 3 días. Con el aviso 506 hasta el viernes 11, la meta es tener F1, F2 y F4 el jueves 10.

## Fuera de V5

- Activación de quebradas por distrito (capa `g_acti_quebrada`): siguiente versión.
- Notificaciones push: requiere servidor y costo.
- Publicar: sigue pendiente elegir proveedor y dominio. Sin eso V5 no llega a Piura.
