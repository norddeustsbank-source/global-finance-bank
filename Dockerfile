FROM node:20-alpine AS base

# Set working directory
WORKDIR /app

# Install dependencies only when needed
RUN apk add --no-cache libc6-compat

# Create app user for security
RUN addgroup -S appgroup && adduser -S appuser -G appgroup

# Development stage
FROM base AS development

# Copy package files first for layer caching
COPY package.json package-lock.json ./

# Install dependencies including dev (npm ci for deterministic installs)
RUN npm ci

# Copy source code
COPY . .

# Expose application port
EXPOSE 3000

# Run in development mode
CMD ["npm", "run", "dev"]

# Production stage
FROM base AS production

# Copy package files first for layer caching
COPY package.json package-lock.json ./

# Install dependencies including dev (for build tools, etc.)
RUN npm ci --production=false

# Copy source code
COPY . .

# Build the application
RUN npm run build

# Set production environment
ENV NODE_ENV=production

# Expose application port
EXPOSE 3000

# Healthcheck
HEALTHCHECK --interval=30s --timeout=10s --retries=3 \
  CMD curl -f http://localhost:3000/health || exit 1

# Run as appuser
USER appuser

CMD ["node", "dist/index.js"]