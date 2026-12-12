# SMS del clima de hoy (TextBelt)

Cuando **SENAMHI actualiza con éxito**, el backend envía **un SMS al día** (hora de Perú) a cada celular registrado, con el clima de hoy de su distrito. Usa [TextBelt](https://textbelt.com) (sin librerías extra).

## Cómo funciona
1. La persona se registra en la ventana de primera visita (Nombre, Provincia, Distrito, Celular) → `backend/data/registros.jsonl`.
2. Cada 15 minutos el servidor consulta SENAMHI. Si `lastSuccessAt` cambia, dispara el lote SMS.
3. Por cada celular que **aún no recibió SMS hoy** arma el texto con `weatherSmsText` y llama a `POST https://textbelt.com/text`.
4. Guarda el día enviado en `backend/data/sms-diario.json` para no repetir el mismo día.

## Configuración (`backend/.env`)
| Variable | Valor |
|---|---|
| `KAUSAY_SMS_KEY` | `textbelt` (gratis, 1 SMS/día por IP) o tu clave con créditos |
| `KAUSAY_SMS=off` | apaga los SMS |

La clave gratuita alcanza para probar un envío. Para varios registrados compra créditos en TextBelt. Para probar sin gastar cupo, usa `tu_clave_test`.

## Archivos
- `backend/sms.mjs` — envío y texto del clima
- `backend/sms-batch.mjs` — lote al actualizar SENAMHI, tope de un SMS/día
- `backend/test/sms.test.mjs`
