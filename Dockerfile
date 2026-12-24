# Static output: build natively, npm hangs under arm64 emulation.
FROM --platform=$BUILDPLATFORM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

# nginx.org veroeffentlicht das Image auf ghcr.io; Docker Hub steht seit Oktober 2026.
FROM ghcr.io/nginx/nginx-unprivileged:1.31.11-alpine-slim
COPY deploy/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 8080
