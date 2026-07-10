# Stage 1: Build the frontend
FROM node:20-alpine AS frontend-builder
WORKDIR /app/frontend
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

# Stage 2: Build the backend
FROM node:20-alpine AS backend-builder
WORKDIR /app/backend
COPY backend/package*.json ./
RUN npm ci
COPY backend/ ./
RUN npm run build

# Stage 3: Production runner
FROM node:20-alpine AS runner
WORKDIR /app/backend

# Set production environment
ENV NODE_ENV=production
ENV PORT=8080

# Install production dependencies for backend (including native modules)
COPY backend/package*.json ./
RUN npm ci --only=production

# Copy built backend code
COPY --from=backend-builder /app/backend/dist ./dist
# Copy public/logos (static assets)
COPY public/ ./public/
# Create uploads folder
RUN mkdir -p uploads

# Copy built frontend code to where server.ts expects it (relative to backend)
COPY --from=frontend-builder /app/frontend/dist ../frontend/dist

# Expose port
EXPOSE 8080

# Command to run
CMD ["node", "dist/server.js"]
