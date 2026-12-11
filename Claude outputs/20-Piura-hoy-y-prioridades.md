# Piura hoy y qué debe hacer Kausay primero

Corte: 10 de diciembre de 2026, 02:12, hora del Perú. Base: Kausay 4.0.0.

## 1. Situación

**Lluvia.** El aviso 506 sigue vigente hasta el viernes 11. Hoy hay 48 distritos en Extrema y 29 en Fuerte. Mañana, 25 en Extrema y 52 en Fuerte (datos de Kausay, SENAMHI).

**Ríos (SENAMHI, 01:00–02:00):**

| Estación | Caudal | Nivel | Falta para el siguiente | Tendencia |
|---|---|---|---|---|
| Chira, Pte. Simón Rodríguez | 1.541 m³/s | rojo | supera el rojo (1.300) por 241 | baja |
| Alamor | 275 m³/s | naranja | 148 para rojo (423) | sube |
| Piura, Tambogrande | 1.141 m³/s | naranja | 459 para rojo (1.600) | estable |
| Piura, Puente Eguiguren | 1.012 m³/s | amarillo | 278 para naranja (1.290) | estable |
| Chira, La Ardilla | 801 m³/s | amarillo | 282 para naranja (1.083) | sube |
| Tumbes, Cabo Inga | — | sin dato desde ayer 14:00 | — | — |

**Daños.** Entre el 1 de octubre y el 4 de diciembre hubo 2.436 damnificados y 13.720 afectados en el departamento. Indeci contó más de 6.000 damnificados por las lluvias del jueves 3. La inundación de la ciudad es pluvial: Ignacio Merino, El Chilcal, Sánchez Cerro, Los Andes, Castilla y Veintiséis de Octubre se inundaron por las cuencas ciegas y porque las motobombas no funcionaron. No se desbordó el río. El 9 de diciembre no hubo desborde en la ciudad: las notas que lo dicen hablan de 2017.

**Lo que viene.** El ENFEN mantiene El Niño Costero extraordinario hasta febrero. El próximo comunicado sale el 14 de diciembre. CENEPRED marca 19 distritos de Piura con riesgo muy alto de inundación, y se prevén caudales del río Piura un 100 % por encima de lo normal en diciembre y enero.

## 2. Qué le falta a la gente

1. **Saber qué tan cerca está el río del peligro.** El 9 de diciembre, el Proyecto Especial Chira Piura informó 1.267 m³/s y SENAMHI, 728 m³/s. La nota de Andina no decía estación, hora ni umbral rojo. Las dos cifras son de estaciones distintas, pero nadie lo explicó.
2. **Recibir el aviso a tiempo y en un formato que se pueda reenviar.** La Defensoría pidió al Gobierno Regional mejorar la difusión de avisos y caudales. Es lo que hace Kausay.
3. **Saber si su zona va a tener lluvia fuerte esta noche.** El daño de la ciudad viene de la lluvia local, no del río.
4. **Quebradas en la sierra:** Morropón, Ayabaca y Huancabamba, y rutas como San Isidro–La Cruz y el puente Quiroz en Suyo.
5. **Servicios:** agua (Curumuy paró por turbiedad) y luz (cortes preventivos de Enosa).
6. **Albergues, evacuación y daños por calle.**

## 3. Qué puede cubrir Kausay

| Necesidad | ¿Kausay? | Por qué |
|---|---|---|
| 1. Ríos | **Sí, núcleo** | Ya tiene los 15 umbrales oficiales. Falta decir cuánto falta |
| 2. Difusión | **Sí, núcleo** | Ya tiene WhatsApp, boletín, widget y datos abiertos. Falta publicarlo |
| 3. Lluvia en tu zona | Sí, parcial | Nivel por distrito ya hecho. No puede predecir qué calle se inunda |
| 4. Quebradas | Después | No hay fuente oficial estructurada por quebrada |
| 5. Agua y luz | No | Fuera de SENAMHI, sin fuente estable |
| 6. Albergues y daños | No | No hay datos abiertos. Lo hacen COER, Indeci y las municipalidades |

## 4. Prioridades para un producto que se pueda mostrar

**P0. Publicarlo y que no se caiga.** Sin una URL pública no hay nada que mostrar.
- Hoy corre solo en esta PC. Una de cada tres consultas falla por el internet de la PC (`ENOTFOUND`): 63 de 212 en avisos y 51 de 141 en ríos.
- Recolector en un servidor en Perú, o como mínimo en esta PC sin suspensión. Copia estática (`build:static`) en un CDN y un dominio.
- Comprobar en Chrome de un celular que funcione sin conexión. En el navegador de la app el service worker no se registró, y `app.js:141` esconde el error.
- Siete días seguidos sin datos viejos.

**P1. Ríos con distancia al peligro (V5 F1).** Responde la necesidad n.º 1, que hoy nadie cubre.
- `riverStatus` y `riverFact`: «Tambogrande: 1.141 m³/s. Faltan 459 para rojo. Estable».
- Primero la estación más cercana a su siguiente umbral. Si el dato es viejo, «sin dato desde…».
- Mostrar el nombre de la estación siempre, para que no se confunda con la cifra del Chira Piura.

**P2. Mi distrito en una pantalla (V5 F2, versión corta).**
- Estado grande, recomendación oficial, los 3 ríos cercanos con su frase y «Revisado a las HH:MM».
- «Qué cambió» solo con avisos nuevos y ríos que cambiaron de nivel. Si falta tiempo, se deja.

**P3. Difusión con la misma frase (V5 F4).** Unas 2 horas.
- El mensaje de WhatsApp y el boletín para radio abren con los ríos en rojo y los que están cerca.

**Se deja para después:** la pestaña «Ahora» (V5 F3), las quebradas, la segunda fuente de caudales (Chira Piura), agua y luz, y albergues.

## 5. Orden y plazo

1. P1 y P3: un día. Se pueden probar en local.
2. P0: elegir el hosting y el recolector. Esto lo decide Daniel: proveedor, dominio y costo.
3. P2: un día.
4. Demo con vecinos de Ignacio Merino o Castilla antes del comunicado del ENFEN del 14 de diciembre, o justo después.

## Fuentes

- Datos de Kausay: `data/v1/estado.json`, `rios.json`, `boletin.txt`, 10 dic. 02:12.
- [Andina, río Piura 1.267 m³/s, 9 dic.](https://andina.pe/agencia/noticia-fenomeno-nino-rio-piura-alcanza-los-1267-m%C2%B3s-y-mantiene-alerta-a-poblacion-1103156.aspx)
- [Infobae, Piura bajo el agua, 5 dic.](https://www.infobae.com/peru/2026/12/05/piura-vuelve-a-quedar-bajo-el-agua-tras-casi-cinco-horas-de-lluvias-torrenciales-viviendas-calles-y-comercios-inundados/)
- [La República, más de 6.000 damnificados, 5 dic.](https://larepublica.pe/sociedad/2026/12/05/mas-de-6000-damnificados-y-2020-viviendas-afectadas-dejan-las-lluvias-en-piura-segun-indeci-131735)
- [Defensoría, difusión de alertas](https://www.defensoria.gob.pe/defensoria-del-pueblo-recomienda-al-gobierno-regional-de-piura-fortalecer-la-difusion-de-alertas-sobre-lluvias-y-caudal-del-rio-piura/)
- [ENFEN, comunicado n.º 21-2026](https://enfen.imarpe.gob.pe/download/comunicado-oficial-enfen-n-21-2026-2/)
- [CENEPRED vía Andina](https://andina.pe/agencia/noticia-atencion-mas-53-millones-personas-estan-riesgo-muy-alto-inundaciones-1102979.aspx)
- [Enosa, cortes preventivos (RPP)](https://rpp.pe/economia/economia/piura-enosa-restablece-el-servicio-electrico-a-mas-de-9-900-usuarios-tras-cortes-preventivos-por-inundaciones-noticia-1720324)
- Nota previa: `cambios/2026-12-08-el-nino-costero-en-piura.md`.
