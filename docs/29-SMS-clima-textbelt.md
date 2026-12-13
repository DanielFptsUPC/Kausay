# SMS del clima de hoy (Perú)

Cuando **SENAMHI actualiza con éxito**, el backend envía **un SMS al día** (hora de Perú) a cada celular registrado. El proveedor recomendado para Perú es **Twilio**.

## Por qué Twilio
TextBelt con la clave gratuita responde `free SMS are disabled for this country due to abuse` en números +51. Twilio sí entrega a Perú (prueba gratis ~100 SMS, 30 días).

## Alta rápida (Twilio)
1. Regístrate en [twilio.com/try-twilio](https://www.twilio.com/try-twilio) con tu celular peruano.
2. En la consola copia **Account SID**, **Auth Token** y el número **From** del trial.
3. Verifica el destino (p. ej. `+51934415164`) en Verified Caller IDs.
4. En Messaging → Geo Permissions marca **Peru**.
5. En `backend/.env`:

```
KAUSAY_SMS_PROVIDER=twilio
TWILIO_ACCOUNT_SID=ACxxxxxxxx
TWILIO_AUTH_TOKEN=xxxxxxxx
TWILIO_FROM=+1xxxxxxxxxx
```

6. Reinicia el backend. En la prueba gratis solo puedes escribir a números verificados.

## Cómo funciona en Kawsay
1. Registro en la página → `backend/data/registros.jsonl`.
2. Cada 15 min se consulta SENAMHI. Si `lastSuccessAt` cambia, se dispara el lote SMS.
3. Solo se envía a celulares que **aún no recibieron SMS hoy** (`backend/data/sms-diario.json`).

## Variables
| Variable | Uso |
|---|---|
| `KAUSAY_SMS_PROVIDER` | `twilio` (Perú) o `textbelt` |
| `TWILIO_ACCOUNT_SID` / `TWILIO_AUTH_TOKEN` / `TWILIO_FROM` | credenciales Twilio |
| `KAUSAY_SMS=off` | apaga los SMS |
| `KAUSAY_SMS_KEY` | solo si usas TextBelt con créditos de pago |

## Archivos
- `backend/sms.mjs` — Twilio + TextBelt, texto del clima
- `backend/sms-batch.mjs` — lote al actualizar SENAMHI, un SMS/día
- `backend/test/sms.test.mjs`
