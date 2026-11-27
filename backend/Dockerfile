# Build context is the repo root (npm workspaces share one package-lock.json)
FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
COPY backend/package.json backend/
COPY frontend/package.json frontend/
RUN npm ci --workspace=backend --include-workspace-root
COPY backend backend
RUN npm run build --workspace=backend

FROM node:24-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY package.json package-lock.json ./
COPY backend/package.json backend/
COPY frontend/package.json frontend/
RUN npm ci --workspace=backend --include-workspace-root --omit=dev
COPY --from=build /app/backend/dist backend/dist
EXPOSE 3000
CMD ["node", "backend/dist/index.js"]
