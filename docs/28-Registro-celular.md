# Registro para avisos al celular

En la primera visita aparece una ventana con Nombre, Provincia, Distrito y Celular. También se abre desde el pie (**Enviar aviso por celular**).

## Almacenamiento (sin Cloud Run)
- **Siempre** se guarda en el navegador: `localStorage` → `kausay.registros` (hasta 50 entradas; un celular = la última versión).
- Si el backend local responde (`POST /api/registro`), también escribe en `backend/data/registros.jsonl` para el lote de SMS.
- En el **enlace público** (Firebase estático) `/api/registro` no existe: el formulario igual funciona; el aviso dice «Datos guardados en este dispositivo.»
- La **X** o un envío exitoso marca `kausay.registro=1` y no vuelve a abrir sola la ventana.

## Archivos
- `frontend/src/app/core/registro.service.ts` — lista local + intento de API
- `frontend/src/app/ui/alert-signup.*` — ventana
- `backend/registro.mjs` — solo en servidor local

El SMS (Twilio) sigue siendo opcional y solo corre en el backend local cuando hay `registros.jsonl`.
