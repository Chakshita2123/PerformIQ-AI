FROM node:20-alpine

WORKDIR /app

# Install production dependencies first to leverage Docker layer caching
COPY package*.json ./
RUN npm ci --omit=dev

# Copy application source (.env and node_modules are excluded by .dockerignore)
COPY . .

EXPOSE 5000

CMD ["node", "server.js"]
