# Verificador «¿Es cierto?»

Gemini lee el mensaje (texto o captura) y extrae sus afirmaciones. El código las compara con la última edición publicada y elige uno de cuatro veredictos fijos. Ningún modelo decide el veredicto ni el nivel de aviso.

| Veredicto | Cuándo |
|---|---|
| **Coincide con SENAMHI** | Todas las afirmaciones coinciden con un dato oficial vigente |
| **SENAMHI dice otra cosa** | Alguna afirmación choca con un dato oficial vigente |
| **Ningún aviso de SENAMHI lo dice** | No hay aviso ni alerta oficial que respalde lo que se atribuye a SENAMHI |
| **No se pudo verificar** | Falta información, el dato es de otra fecha o el tema no lo cubre SENAMHI |

## Cómo decide cada tipo de afirmación

| Afirmación | Coincide | SENAMHI dice otra cosa | Ningún aviso lo dice | No se pudo verificar |
|---|---|---|---|---|
| Nivel de aviso de lluvia en un lugar y fecha | El distrito tiene ese nivel exacto | Otro nivel, o uno mayor que el máximo de la provincia | Sin aviso ese día | Fecha pasada, lugar desconocido o nivel sin detalle por distrito |
| Milímetros de lluvia | Nunca: el aviso da rangos por zona | La cifra supera el máximo del aviso | Sin aviso ese día | Cifra dentro del rango: se muestra el texto del aviso |
| Caudal o nivel de un río | ±5 % del caudal o ±0,10 m del nivel en una estación | La cifra queda fuera del rango de todas las estaciones del río | Río sin estación, atribuido a SENAMHI | Sin unidad, otra fecha o un punto donde SENAMHI no mide |
| Alerta de un río | Una estación tiene esa alerta | Otra alerta | Ninguna estación en alerta | Sin medición reciente |
| Otro: daños, cortes, videos | — | — | — | Siempre |

- Sin una consulta a SENAMHI de los últimos 30 minutos, todo queda en «No se pudo verificar».
- Un mensaje con varios lugares se separa en una afirmación por lugar.
- El veredicto general solo es «Coincide» si coinciden todas las afirmaciones; si no, gana el más grave.

## Protecciones

- Teléfonos, correos y DNI se borran antes de llamar a Gemini. El mensaje no se guarda.
- La salida de Gemini se valida campo por campo (`normalizeClaims`).
- Límite de 10 consultas por minuto por IP y caché de 10 minutos por mensaje y edición.
- `KAUSAY_IA=off` apaga el verificador; la página sigue mostrando los avisos.
- Modelos: `gemini-3.5-flash-lite`, con `gemini-3.1-flash-lite` y `gemini-3.8-flash` de respaldo si uno está saturado. `KAUSAY_GEMINI_MODEL=a,b` cambia la lista.
- `validator.mjs`, portado de AvisoAndino (MIT), revisa cualquier texto generado. Exige SENAMHI, el nivel, el lugar y la fecha. Rechaza cifras que no estén en los datos, enlaces y frases como «no hay peligro». El boletín de texto lo pasa en `npm test`.

## Explicación llana de cada aviso

Al armar la edición (`npm run collect` y el servidor local), Gemini redacta un texto corto por día, departamento y nivel de aviso. `validator.mjs` lo revisa; si no pasa, queda la plantilla fija. Un texto nunca mezcla distritos con niveles distintos. La tarjeta del distrito muestra, con la marca **IA**, solo el texto de su departamento y nivel que pasó el validador. `npm run release -- review` lista todos los textos, con el motivo de cada rechazo, antes de aprobar. Se guardan en `explicaciones.json` y solo se redactan de nuevo cuando cambia el aviso.

## Banco de evaluación

`npm run eval` corre 30 mensajes de `data/banco/mensajes.json` contra la edición congelada del 10/12/2026, a las 22:07, en `data/banco/edicion.json`. Mide aciertos, «coincide» falsos y tiempo, y guarda el detalle en `data/banco/resultados-<modelo>.json`. `npm run eval -- --modelo gemma-4-26b-a4b-it` prueba otro modelo. Primera corrida con la cadena Gemini: 30/30 aciertos, 0 «coincide» falsos, mediana de 1 s. Tres mensajes son casos reales; el resto está redactado para cubrir cada tipo de afirmación y veredicto.

## Probar en local

1. Guarda la clave en `.env` (git lo ignora): `GEMINI_API_KEY=...`
2. `npm start` y abre `http://localhost:4321/#verificar`.

## Publicar

Requiere un proyecto de Google Cloud con facturación activada (plan Blaze en Firebase). El verificador y el sitio van en el mismo proyecto.

### 1. Verificador en Cloud Run

```
gcloud auth login
gcloud config set project PROYECTO
gcloud services enable run.googleapis.com cloudbuild.googleapis.com secretmanager.googleapis.com
gcloud secrets create gemini-api-key --data-file=ARCHIVO_CON_LA_CLAVE
gcloud run deploy kausay-verificador --source . --region us-central1 --allow-unauthenticated --max-instances 2 --set-env-vars KAUSAY_EDITION_URL=https://PROYECTO.web.app/data/v1 --set-secrets GEMINI_API_KEY=gemini-api-key:latest
```

`.gcloudignore` y el `Dockerfile` deben incluir todos los módulos que importa el chat (`shared/chat.mjs`, `shared/report.mjs`, `shared/official-domain.mjs` y los `.mjs` del backend listados ahí). Si falta uno, el contenedor no arranca y Cloud Run / Firebase muestran **connection timeout**.

Si el despliegue pide permiso para leer el secreto, concede `roles/secretmanager.secretAccessor` a la cuenta de servicio de Cloud Run. Para apagarlo: `gcloud run services update kausay-verificador --region us-central1 --update-env-vars KAUSAY_IA=off`.

Comprueba también `KAUSAY_EDITION_URL` (debe ser la URL pública de `…/data/v1`) y que el servicio responda en `/healthz`.

### 2. Sitio en Firebase Hosting

```
npm install -g firebase-tools
firebase login
npm run release -- approve SHA256 "Nombre del revisor"
```

La aprobación imprime la carpeta de la edición, con `site/` y `firebase.json`. Desde esa carpeta:

```
firebase deploy --only hosting --project PROYECTO
```

`firebase.json` lleva las mismas cabeceras de seguridad que `_headers` y envía `/api/verificar` al servicio `kausay-verificador` de `us-central1`. `KAUSAY_RUN_SERVICE` y `KAUSAY_RUN_REGION` cambian esos valores antes de aprobar.
