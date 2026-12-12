# Kausay · frontend

Angular 21 (standalone, signals, sin zone.js) con Angular Material 3.

- `npm start`: servidor de desarrollo en http://localhost:4200. Pide `/data` y `/api` al backend en el puerto 4321 (`proxy.conf.json`).
- `npm run build`: genera `dist/`, que sirve `backend/server.mjs` y copia `npm run build:static`.
- `npm test`: pruebas con Vitest.

`widget.html` es la portada con otro título: `main.ts` detecta el nombre del archivo y arranca el widget.
Las reglas de dominio vienen de `../shared` (alias `@shared/*`).
