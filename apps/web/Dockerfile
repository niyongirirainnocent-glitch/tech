FROM node:22-alpine AS build
WORKDIR /app
ARG VITE_API_URL=
ARG VITE_PRIVACY_POLICY_VERSION=2026-01
ARG VITE_TERMS_VERSION=2026-01
ENV VITE_API_URL=$VITE_API_URL
ENV VITE_PRIVACY_POLICY_VERSION=$VITE_PRIVACY_POLICY_VERSION
ENV VITE_TERMS_VERSION=$VITE_TERMS_VERSION
COPY package*.json ./
COPY apps/api/package.json apps/api/package.json
COPY apps/web/package.json apps/web/package.json
RUN npm install
COPY apps/web apps/web
RUN npm run build -w @ireme/web

FROM nginx:1.27-alpine
COPY apps/web/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/apps/web/dist /usr/share/nginx/html
EXPOSE 80
