# Stage 1: Build the React + Vite static bundle
FROM node:20-alpine AS builder

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .

# Vite bakes VITE_* variables into the bundle at build time
ARG VITE_API_URL=http://localhost:5000/api
ARG VITE_SHOW_DEMO_LOGINS=true
ENV VITE_API_URL=$VITE_API_URL
ENV VITE_SHOW_DEMO_LOGINS=$VITE_SHOW_DEMO_LOGINS

RUN npm run build

# Stage 2: Serve static assets with nginx
FROM nginx:1.27-alpine

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/dist /usr/share/nginx/html

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
