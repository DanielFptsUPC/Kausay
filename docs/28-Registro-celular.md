# Registro para avisos al celular

En la primera visita aparece una ventana con Nombre, Provincia, Distrito y Celular. También se abre desde el pie de página, justo después de kawsay.: enlace **Enviar aviso por celular**.

- Provincia y distrito se cargan de `data/v1/distritos.json` (los mismos de la base).
- La **X** cierra y no vuelve a mostrar la ventana (`localStorage` `kausay.registro`).
- **Enviar** hace `POST /api/registro` y guarda una línea en `backend/data/registros.jsonl` (no se publica por HTTP).
- Archivos: `frontend/src/app/ui/alert-signup.*`, `backend/registro.mjs`.
- El campo Teléfono se quitó; solo se pide y guarda el celular.
