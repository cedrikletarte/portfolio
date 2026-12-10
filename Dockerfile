# Production image (ADR 0002): build the static site with Node, serve dist/ with unprivileged nginx.

FROM node:24-alpine AS build
WORKDIR /app
# No git hooks in the image
ENV HUSKY=0
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
RUN npm run build

FROM nginxinc/nginx-unprivileged:1.30-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 8080
