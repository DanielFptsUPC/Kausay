# Cómo funciona Kausay y qué tecnologías usa

## Flujo de datos

```mermaid
flowchart LR
  subgraph Fuentes
    S1[SENAMHI avisos de lluvia]
    S2[SENAMHI ríos]
    S3[SENAMHI próximas 2 horas]
    S4[CercaPerú puntos de acopio]
    G[Gemini API]
  end
  subgraph Backend["Backend Node 4321"]
    C[Conectores con reintentos y caché]
    F[(backend/data archivos)]
    P[API /data/v1 y /api]
    CH[Chat y verificador]
    DB[(PostgreSQL Docker)]
  end
  subgraph Frontend["Frontend Angular 4200"]
    W[Página y mapa SVG]
    SW[Service worker]
    A[Asistente]
  end
  S1 & S2 & S3 & S4 -->|cada 15 min| C
  C --> F
  F --> P
  F -->|sync al arrancar y tras cada consulta| DB
  W -->|proxy /data y /api| P
  W <--> SW
  A -->|POST /api/chat| CH
  CH --> F
  CH <-->|texto, audio, búsqueda y voz| G
  P --> W
```

## Flujo del chat

```mermaid
flowchart TD
  Q([Mensaje de la persona]) --> T{Texto o audio}
  T -->|texto| H{Saludo, gracias, despedida o quién eres}
  H -->|sí| R1[Respuesta inmediata y opciones]
  H -->|no| N{Hay internet}
  T -->|audio| N
  N -->|no| L[Respuesta local con datos guardados]
  N -->|sí| SV[Servidor consulta SENAMHI y arma contexto]
  SV --> M{Hay clave de Gemini}
  M -->|no| FX[Respuesta fija desde los datos]
  M -->|sí| GM[Gemini interpreta con la conversación previa]
  GM --> OK{Los datos del portal bastan}
  OK -->|sí| VAL{Pasa el validador}
  VAL -->|sí| ANS[Respuesta de Gemini]
  VAL -->|no| FX
  OK -->|no| WEB[Gemini busca en internet]
  WEB --> SRC{Encontró fuentes}
  SRC -->|sí| WA[Según internet y enlaces]
  SRC -->|no| NF[No encontré información confiable]
  ANS & WA & NF & FX --> V{Hablaron por audio}
  V -->|sí| TTS[Gemini TTS genera voz]
  V -->|no| OUT
  TTS --> OUT([Respuesta, opciones y botón Escuchar])
  R1 --> OUT
  L --> OUT
```

## Secuencia: ver los avisos

```mermaid
sequenceDiagram
  actor U as Persona
  participant FE as Angular
  participant SW as Service worker
  participant BE as Backend Node
  participant SE as SENAMHI
  participant DB as PostgreSQL
  U->>FE: Abre la página
  FE->>SW: Pide la página y los datos
  SW-->>FE: Copia guardada si no hay red
  FE->>BE: GET /data/v1/avisos.json y rios.json
  BE-->>FE: Último dato guardado
  loop Cada 15 minutos
    BE->>SE: Avisos, ríos y próximas 2 horas
    SE-->>BE: Polígonos y estaciones
    BE->>BE: Nivel por distrito y caché
    BE->>DB: Reemplaza las tablas en una transacción
  end
  FE->>FE: Calcula el nivel de hoy y mañana del distrito
  FE-->>U: Nivel, recomendación, ríos y mapa
```

## Secuencia: conversar por voz

```mermaid
sequenceDiagram
  actor U as Persona
  participant FE as Asistente Angular
  participant BE as Backend POST /api/chat
  participant SE as SENAMHI
  participant GM as Gemini
  U->>FE: Graba el audio
  FE->>BE: Audio, distrito e historial de 6 mensajes
  BE->>SE: Consulta fresca, máximo una por minuto
  SE-->>BE: Avisos y ríos
  BE->>GM: Datos del portal, historial y audio
  GM-->>BE: Transcripción, respuesta y si los datos bastan
  alt El portal no tiene la respuesta
    BE->>GM: Búsqueda en internet con Google Search
    GM-->>BE: Síntesis y fuentes
  end
  BE->>BE: Valida que no invente cifras
  BE->>GM: Texto a voz
  GM-->>BE: Audio WAV
  BE-->>FE: Respuesta, fuentes y audio
  FE-->>U: Texto con enlaces y voz automática
```

## Secuencia: publicación para uso masivo

```mermaid
sequenceDiagram
  participant RC as Recolector
  participant SE as SENAMHI
  participant RV as Persona revisora
  participant CD as Cloudflare Workers Static Assets
  actor U as Visitantes
  RC->>SE: Consulta de avisos y ríos
  RC->>RC: Edición privada candidata en backend/.kausay
  RV->>RC: Aprueba la edición
  RC->>CD: Publica solo la carpeta site
  U->>CD: Leen archivos estáticos por HTTPS
```

## Tecnologías

| Capa | Tecnología |
|---|---|
| Frontend | Angular 21, Angular Material 3, componentes standalone y signals, TypeScript, SCSS |
| Pruebas frontend | Vitest |
| Mapa | SVG propio con los límites distritales oficiales (sin teselas externas) |
| Sin conexión | Service worker, copia local de la página y de los últimos datos |
| Backend | Node.js 20 o superior, módulos ESM, sin dependencias externas |
| Pruebas backend | node:test |
| Datos | JSON, CSV y JSONL en backend/data; PostgreSQL 16 con Docker Compose |
| Fuentes | SENAMHI (avisos, ríos, próximas 2 horas), CercaPerú, INEI (límites) |
| IA | Gemini API: entiende audio, redacta, busca en internet con Google Search y habla con TTS |
| Reglas compartidas | shared/ (official-domain.mjs, geo.mjs, chat.mjs) usadas por backend y frontend |
| Publicación | Exportación estática y Cloudflare Workers Static Assets |
| Contenedores | Dockerfile y docker-compose.yml |
