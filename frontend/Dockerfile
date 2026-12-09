# syntax=docker/dockerfile:1
FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
ARG SITE_URL
ENV SITE_URL=$SITE_URL
ARG VITE_APP_VERSION=0.1.0
ENV VITE_APP_VERSION=$VITE_APP_VERSION
RUN npm run build

FROM nginxinc/nginx-unprivileged:stable-alpine
USER root
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY docker/40-seo.sh /docker-entrypoint.d/40-seo.sh
COPY --from=build /app/dist /usr/share/nginx/html
RUN mkdir -p /etc/nginx/snippets /usr/share/nginx/seo \
 && touch /etc/nginx/snippets/robots-header.conf \
 && (cp /usr/share/nginx/html/robots.txt /usr/share/nginx/seo/robots.allow.txt 2>/dev/null || true) \
 && chmod +x /docker-entrypoint.d/40-seo.sh \
 && chown -R nginx:nginx /etc/nginx/snippets /usr/share/nginx
USER nginx
EXPOSE 8080
HEALTHCHECK --interval=10s --timeout=3s --retries=5 CMD wget -qO- http://localhost:8080/health || exit 1
