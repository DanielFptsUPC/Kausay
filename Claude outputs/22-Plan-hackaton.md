# Kausay en una hackatón: qué debe cubrir

10 de diciembre de 2026. Base: Kausay 4.1.0, sin commit todavía. Se apoya en `20-Piura-hoy-y-prioridades.md` y `21-Revision-de-arquitectura.md`.

## La demo en 3 minutos

1. **Problema (30 s).** Piura lleva más de 6.000 damnificados en diciembre. El 9 de diciembre, el Proyecto Especial Chira Piura informó 1.267 m³/s para el río Piura y SENAMHI, 728 m³/s, sin aclarar de qué estación era cada cifra. La Defensoría pidió mejorar la difusión de avisos y caudales.
2. **El jurado lo abre en su celular (60 s).** Escanea un QR, elige su distrito y ve el nivel de hoy en grande. Debajo, «Tambogrande: 1.141 m³/s. Faltan 459 para rojo. Estable».
3. **Difusión (30 s).** Botón de WhatsApp con el mensaje listo, el boletín para la radio y el widget dentro de la web de una municipalidad.
4. **Resiste (30 s).** Se activa el modo avión y la página sigue mostrando los últimos datos con su hora. Una sola consulta a SENAMHI cada 15 minutos, sin importar cuántos la visiten.
5. **Cierre (30 s).** Costo casi cero (archivos estáticos en un CDN), datos abiertos y quiénes ya lo probaron.

## Necesidades, por prioridad

### Imprescindible: sin esto no hay demo

| # | Necesidad | Qué hay hoy | Qué falta | Esfuerzo |
|---|---|---|---|---|
| N1 | Abrirlo desde cualquier celular | Solo corre en esta PC | URL pública, recolector programado en Perú y QR | 1 día, más la decisión de hosting |
| N2 | Saber qué tan cerca está el río del peligro | Caudal, nivel y tendencia | `riverStatus` y `riverFact`: cuánto falta para el siguiente umbral, ordenado por cercanía (V5 F1) | 1 día |
| N3 | Avisar a otros con la misma frase | WhatsApp y boletín | Que el mensaje y el boletín abran con los ríos en rojo y los cercanos (V5 F4) | 2 h |
| N4 | Mostrar una crecida real aunque ese día esté en calma | Nada. Kausay solo guarda la última lectura de cada río | Grabar una copia de `avisos.json` y `rios.json` en cada consulta, **desde hoy**, y un modo de repetición (`?momento=…`) con el banner «Repetición del 10 dic., 02:12» | Grabar: 1 h. Repetición: medio día |
| N5 | Funcionar sin señal | Hay service worker, pero no se registró en el navegador de prueba | Probarlo en Android Chrome y corregirlo. Mostrar el error en lugar de esconderlo | 2–4 h |

N4 es urgente: la crecida está pasando ahora (Chira en rojo, Tambogrande y Alamor en naranja) y no queda guardada. Si la hackatón cae en un día de calma, sin esto no hay nada que mostrar.

### Importante: sube el puntaje

| # | Necesidad | Qué falta | Esfuerzo |
|---|---|---|---|
| N6 | Entender todo en una pantalla | Estado grande, recomendación, 3 ríos con su frase y «Revisado a las HH:MM» (V5 F2, versión corta) | 1 día |
| N7 | Probar que alguien lo usa | 5 vecinos de Castilla o Ignacio Merino, 1 radio y 1 municipalidad. Citas cortas y una foto | 1 día de campo |

### Solo si sobra tiempo

- Canal de Telegram que publique el boletín cuando un distrito cambie de nivel o un río cruce un umbral. No pide datos personales.
- Pestaña «Ahora»: la región entera ordenada por gravedad (V5 F3).

### No entra, y se dice en el pitch como hoja de ruta

Quebradas, albergues, agua y luz, la segunda fuente de caudales (Chira Piura), app nativa, cuentas de usuario, chat con IA y pronósticos propios. Kausay solo muestra datos oficiales.

## Lo que suele evaluar un jurado

| Criterio | Cómo responde Kausay | Necesidades |
|---|---|---|
| Impacto | 2,1 millones de habitantes, 78 distritos, crecida en curso, pedido de la Defensoría | N2, N7 |
| Innovación | Nivel oficial por distrito, cuando SENAMHI publica por provincia, y la distancia al umbral en lenguaje llano | N2, N6 |
| Ejecución técnica | Sin dependencias, pruebas automáticas, sin conexión, 6.775 pedidos por segundo en la prueba de carga | N5 |
| Demo | En vivo desde el celular del jurado, con respaldo grabado | N1, N4 |
| Viabilidad | CDN casi gratis, una consulta cada 15 min, datos abiertos y widget para municipalidades y radios | N1, N3 |

## Plan de 5 días

1. **Día 1:** N4 grabación (hoy mismo), N2 y N3.
2. **Día 2:** N1. Elegir hosting y dominio, recolector programado y QR.
3. **Día 3:** N4 repetición y N5 en un celular real.
4. **Día 4:** N6, pitch de 3 minutos y video de respaldo de la demo.
5. **Día 5:** N7 en campo y ensayo.

## Riesgos

- **Reglas de la hackatón.** Muchas exigen que el código se escriba durante el evento. Kausay ya existe desde noviembre. Hay que confirmar si aceptan proyectos previos o si piden declararlos.
- **Internet del evento.** Por eso N5 y el video de respaldo.
- **Calma o SENAMHI caído el día de la demo.** Por eso N4.
- **Datos oficiales.** Siempre citar a SENAMHI, nunca estimar «llega a rojo en X horas» y confirmar las condiciones de uso de sus datos.
- **La PC como servidor.** Hoy 1 de cada 3 consultas falla por el internet de la PC. N1 lo resuelve.

## Falta saber

Fecha y duración de la hackatón, si aceptan proyectos previos, duración del pitch, categoría o reto, y si piden repositorio público. Antes de abrirlo, revisar las rutas locales que aparecen en `docs/`.
