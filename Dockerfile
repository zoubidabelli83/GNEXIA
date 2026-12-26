# Stage 1: Build the Vite React SPA into dist/
FROM node:22-slim AS builder
WORKDIR /app

COPY package.json ./
RUN npm install --no-audit --no-fund

COPY . .
ARG VITE_API_BASE_URL=/api
ENV VITE_API_BASE_URL=${VITE_API_BASE_URL}
RUN npm run build

# Stage 2: Minimal production runtime for Express API + static SPA fallback
FROM node:22-slim AS runner
WORKDIR /app

ENV NODE_ENV=production \
    PORT=8080

COPY package.json ./
RUN npm install --omit=dev --no-audit --no-fund && npm cache clean --force

COPY --from=builder --chown=node:node /app/dist ./dist
COPY --chown=node:node server.ts tsconfig.json firebase-applet-config.json ./
COPY --chown=node:node src ./src

USER node
EXPOSE 8080

CMD ["./node_modules/.bin/tsx", "server.ts"]
