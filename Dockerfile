# Verificador «¿Es cierto?» para Cloud Run: solo los módulos que usa, sin dependencias.
FROM node:22-slim
WORKDIR /app
COPY package.json official-domain.mjs gemini.mjs verifier.mjs verifier-server.mjs ./
USER node
CMD ["node", "verifier-server.mjs"]
