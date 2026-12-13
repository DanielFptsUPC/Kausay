# Verificador y asistente de chat para Cloud Run: solo los módulos que usa, sin dependencias.
FROM node:22-slim
WORKDIR /app
COPY shared/official-domain.mjs shared/chat.mjs shared/report.mjs ./shared/
COPY backend/package.json backend/gemini.mjs backend/validator.mjs backend/verifier.mjs backend/verifier-server.mjs backend/chat.mjs ./backend/
USER node
WORKDIR /app/backend
CMD ["node", "verifier-server.mjs"]