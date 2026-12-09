# Pronósticos por zona — Kausay 0.2

Fecha: 3 de noviembre de 2026.

## Qué se agregó

La nueva pestaña Pronósticos permite registrar y consultar información sobre lo que podría ocurrir. La carga sigue siendo manual; no se añadió una conexión automática a Windy, ECMWF o SENAMHI.

Cada pronóstico tiene zona, fenómeno, emisor, origen, intensidad, fecha y hora de emisión, inicio y fin de vigencia, fuente, probabilidad y explicación de su fundamento. Se usan horas de Perú (UTC−5), aunque la computadora tenga otra zona horaria.

## Cómo registrar uno

1. Abre Pronósticos y pulsa Registrar pronóstico.
2. Indica el lugar y selecciona un fenómeno. Para lluvia y posible inundación, crea registros separados si las probabilidades se refieren a cosas distintas.
3. Identifica si es un aviso oficial, un producto de modelo o una interpretación de otra persona.
4. Copia la fecha de emisión y las horas de vigencia de la fuente original.
5. Indica la intensidad y la probabilidad por separado.
6. Añade el enlace al documento o publicación original y su fecha.
7. Déjalo pendiente de revisión si falta comprobar algo. Para marcarlo revisado explica qué comprobaste.

## Qué significa probabilidad

- **No especificada:** no hay una probabilidad explícita documentada.
- **Alta según la fuente:** el emisor utiliza esa expresión. Debe registrarse qué sustenta esa afirmación; no se inventa un porcentaje.
- **Porcentaje publicado:** se copia una probabilidad numérica entre 0 y 100 y se identifica el evento al que se refiere, su zona, umbral y periodo.

El filtro de alta probabilidad incluye «Alta según la fuente» y porcentajes de al menos 70%. Ese 70% es un criterio de consulta de Kausay, no una categoría oficial ni una garantía de precisión.

Un mapa de colores puede representar cantidad de lluvia, no probabilidad. Tampoco la probabilidad de lluvia es automáticamente probabilidad de huaico o inundación.

## Vigencia

Los registros se muestran como Próximo, Dentro de su vigencia o Vencido. El listado inicial enseña solo los revisados que no han vencido; el filtro Todo el archivo permite consultar los demás. La pantalla actualiza estas etiquetas cada minuto mientras está abierta. Eso no descarga datos nuevos.

La etiqueta Dentro de su vigencia solo compara fechas. No comprueba que el emisor no haya reemplazado o cancelado el pronóstico.

## La captura aportada

Se conserva en la sección de referencias, fuera de los pronósticos revisados. Menciona mapas de Windy y uso del modelo ECMWF, zonas de Piura y noches del 5 y 6. No se completaron fechas ni porcentajes suponiendo datos que la imagen no demuestra. Faltan enlace original, fecha completa de publicación, producto y emisión del modelo y fundamento de las probabilidades afirmadas.

## Referencias metodológicas

- ECMWF explica que las probabilidades de eventos se calculan a partir de los miembros de su conjunto de pronósticos que superan un umbral: https://confluence.ecmwf.int/pages/viewpage.action?navigatingVersions=true&pageId=298956912
- Productos básicos y probabilidades por umbral: https://confluence.ecmwf.int/spaces/FUG/pages/673551037/Section+8.1.1+Basic+ensemble+products

## Desarrollo y pruebas

Se añadieron reglas para fechas y probabilidad, campos en el formulario, tarjetas y filtros, detalles de procedencia y columnas nuevas en la exportación CSV. Se conserva el historial al editar. Los registros previos y el archivo de trabajo se mantienen.

Las pruebas específicas comprueban que una intensidad extrema no se transforme en probabilidad alta, que las horas cambien correctamente de próximo a vigente y vencido, que se exija fundamento y que las versiones conserven la probabilidad anterior.

Resultado de la entrega: 9 pruebas correctas, 0 fallidas. Se probó el guardado completo desde el navegador en un archivo separado, la ficha y el filtro de probabilidad; la vista móvil de 390 píxeles no presenta desbordamiento horizontal. Los datos reales del archivo de trabajo no se modificaron.

