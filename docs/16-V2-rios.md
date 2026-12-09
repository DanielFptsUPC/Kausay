# V2 — Ríos y avisos hidrológicos

Entrega: 4 de diciembre de 2026.

## Qué cambia para la persona

Debajo del nivel del distrito aparecen las tres estaciones de río más cercanas. Cada una muestra:

- caudal o nivel;
- tendencia de las últimas seis horas (subiendo, bajando o estable);
- alerta, si la hay.

«Todas las estaciones» lista las 15 de Piura y Tumbes, primero las que están en alerta.

Ejemplo real del 3 de diciembre:

- Pte. Simón Rodríguez (río Chira): 1.154 m³/s, en alerta naranja.
- San Pedro (río Charanal): en alerta amarilla.
- Puente Eguiguren (río Piura): 299 m³/s, subiendo, a 14 km de Castilla.

## Cómo funciona

`rivers.mjs` consulta cada 15 minutos:

- **Catálogo:** `api/hydrology/stations?product=MONITORING`. Se usa la zona 01 de SENAMHI (Piura y Tumbes).
- **Hidrograma horario de cada estación:** se pide solo cuando la estación publica un dato nuevo. Así son unas 15 consultas por hora.
- **Avisos hidrológicos:** `api/hydrology/warnings`. Se usan los vigentes de Piura y Tumbes y se asocian a su estación.

Reglas de los datos:

- `null` y `-999` son datos faltantes, nunca cero.
- Una estación sin datos en 6 horas se muestra «sin dato reciente».
- La tendencia compara con el dato de 6 horas antes, con 1 hora de margen. Si hay un hueco más largo, no se muestra tendencia.
- En el caudal, cuenta como cambio si supera el 5 %. Desde cero, cuenta cualquier subida.
- En el nivel, cuenta como cambio si supera 0,10 m. Los niveles se muestran con dos decimales.
- El color es el más alto entre la alerta oficial de la estación, si su dato es reciente, y la de su aviso hidrológico, mientras esté vigente.
- Si falla la consulta, se conserva la última copia marcada como vieja. Si solo fallan los avisos hidrológicos, se conservan los anteriores y no se pierden las lecturas nuevas.

## Archivos

`rivers.mjs` y `test/rivers.test.mjs`. La regla de cercanía y el texto están en `official-domain.mjs` (`nearestStations`, `riverLine`).

## Límites

- La cercanía es en línea recta, no por cuenca. Una estación cercana puede estar en otro río.
- Los umbrales y alertas son los que publica SENAMHI. Kausay no calcula alertas propias.
