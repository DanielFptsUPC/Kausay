# Registro en Firebase sin 404

## Qué
En `RegistroService.save` ya no se hace `POST /api/registro` fuera de localhost. En `kausay-piura.web.app` el envío solo escribe `localStorage` (`kausay.registros`).

## Por qué
Firebase Hosting es estático: `/api/registro` no existe y el navegador mostraba 404 al enviar el formulario, aunque el guardado local ya funcionaba.

## Archivos
- `frontend/src/app/core/registro.service.ts`
- `docs/28-Registro-celular.md`
