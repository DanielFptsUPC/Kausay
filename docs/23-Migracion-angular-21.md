# Migración del frontend a Angular 21 + Angular Material (2026-12-12)

## Qué cambió
- `frontend/` ya no es HTML/CSS/JS sueltos: es una aplicación **Angular 21** (standalone, signals, sin zone.js, control flow `@if/@for`) con **Angular Material 3**.
- Las cuatro pestañas son rutas con carga diferida (`#/avisos`, `#/verificar`, `#/fuentes`, `#/proyecto`). Los enlaces antiguos `#avisos` siguen funcionando y `?d=UBIGEO` se conserva.
- Diseño con Material: barra superior y pestañas de navegación, tarjetas con franja de color por nivel (con ícono y texto, nunca solo color), selector de distrito con grupos, paneles desplegables, selector Hoy/Mañana, snackbar para avisos breves, barra de progreso en el verificador. Íconos Material y fuente Atkinson alojados con la página. Controles de 48 px.
- Textos de ayuda, subtítulos y etiquetas secundarias: no se agregó ninguno (regla de `AGENTS.md`).

## Estructura
- `src/app/core`: `edition.service.ts` (toda la lógica de la pantalla de avisos, con signals), `format.ts`, `http.ts`, `icons.ts`.
- `src/app/pages`: `avisos` (página, mapa de distritos, inundación, tarjeta de aviso), `verificar`, `fuentes`, `proyecto`.
- `src/app/ui`: `level-card` (tarjeta por nivel) y `legend`.
- `src/app/widget`: el widget (`widget.html?d=UBIGEO`), misma aplicación con otro punto de entrada.
- `public/sw.js`: service worker; ahora lee la portada para saber qué archivos con código en el nombre guardar.
- `shared/*.d.mts`: tipos de `official-domain.mjs` y `geo.mjs`. El código de dominio no se tocó; la página lo importa con el alias `@shared/*`.

## Backend y publicación
- `public-data.mjs`: se quitó la lista fija `PUBLIC_ASSETS`. Ahora `webRoot` (`frontend/dist`), `publicAsset()` (valida que la ruta no salga de la carpeta), `isHashed()` y `listPublicAssets()`.
- `server.mjs`: sirve `frontend/dist`; archivos con código en el nombre con caché de un año (modo público); `503` con indicación si falta compilar. CSP: `style-src 'self' 'unsafe-inline'` (Angular inyecta los estilos de componentes).
- `release-edition.mjs`: misma CSP; cabeceras para `/media/*`; se quitaron `official-domain.mjs` y `geo.mjs` (ahora viajan dentro del paquete).
- `static-site.mjs` / `build-static.mjs`: copian `frontend/dist`.
- Raíz: `npm run setup`, `npm run build`, `npm run dev`; `npm test` compila antes de probar; `npm run test:frontend`.
- `Iniciar Kausay.cmd` compila la página si falta.

## Verificación
- `npm run build` sin advertencias; pruebas de la página (Vitest) 6/6; pruebas del backend 55/55 (actualizadas: portada Angular, `widget.html`, módulos compartidos ya no se sirven aparte, ruta del service worker).
- Probado en navegador con datos reales: avisos, mapa de 78 distritos, contorno de inundación, widget, verificador, service worker con 35 archivos en caché y sin desbordamiento horizontal a 360 px.

## Notas
- Requiere Node 20.19+ (22.12+ recomendado) para compilar la página; el backend sigue sin dependencias.
- `vitest` quedó fijado en `~4.0.18`: la 4.1 hace fallar la resolución de dependencias de npm 10.
- El frontend anterior queda en el historial de git; `forecast-reference.png` se movió a `docs/`.

## Backend solo servicio (2026-12-12)
- `/` del backend (puerto 4321) muestra �El servicio backend de Kausay est� disponible.�; cualquier otra ruta que no sea `/data/v1/*` o `/api/*` responde 404. La p�gina solo se ve en el frontend Angular (http://localhost:4200, `npm run dev`).
- `--web` (o `KAUSAY_WEB=1`) vuelve a servir `frontend/dist` desde el backend; `npm run public` lo usa.
- `Iniciar Kausay.cmd` abre el backend y el servidor de Angular.
- Pruebas: `local.test.mjs` comprueba la portada de estado y que la p�gina no se sirva; `public.test.mjs` arranca con `KAUSAY_WEB=1`.
