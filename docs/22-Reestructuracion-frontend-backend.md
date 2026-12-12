# Reestructuración: frontend / backend / shared (2026-12-12)

## Qué cambió
- `public/` → `frontend/` (HTML, CSS, JS del navegador, service worker, widget, fuentes).
- Módulos Node de la raíz, `scripts/`, `test/`, `data/` y `package.json` → `backend/`.
- `official-domain.mjs` y `geo.mjs` (los usan servidor y navegador) → `shared/`. El servidor los sigue sirviendo en `/official-domain.mjs` y `/geo.mjs`, así que el frontend no cambió.

## Ajustes de código
- `backend/public-data.mjs`: nuevo `repoRoot`; `PUBLIC_ASSETS` apunta a `frontend/…` y `shared/…`.
- `backend/server.mjs` y `backend/scripts/static-site.mjs` leen los assets desde `repoRoot`.
- Imports de `official-domain`/`geo` apuntan a `../shared/` (o `../../shared/` en scripts y tests).
- `package.json` raíz delega en `backend/` (`npm start`, `npm test`… siguen funcionando); `.env` ahora va en `backend/`.
- `Dockerfile`, `.gcloudignore`, `.gitignore`, `Iniciar Kausay.cmd`, `.claude/launch.json` y README actualizados.

## Verificación
55/55 tests pasan; el servidor sirve página, módulos compartidos y datos; la exportación estática y el layout del Docker del verificador funcionan.
