# Build the static site. The result is the same for every CPU type, so this runs on the builder's own.
FROM --platform=$BUILDPLATFORM node:26.15.1-alpine3.25 AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY tsconfig.json vite.config.ts index.html ./
COPY public ./public
COPY src ./src
# Shown in the game; empty = the version in package.json
ARG VERSION=0.0.0-development
RUN GAME_VERSION="$VERSION" npm run build

# Serve it
FROM nginx:1.30.9-alpine3.24-slim
COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
COPY LICENSE LICENSE-ASSETS.md CREDITS.md /usr/share/nginx/html/
EXPOSE 80
HEALTHCHECK --interval=30s --timeout=3s CMD wget -q --spider http://127.0.0.1/ || exit 1
