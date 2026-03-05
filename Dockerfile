FROM node:18-alpine

# Set working directory
WORKDIR /app

# Copy package files
COPY node/package*.json ./

# Install dependencies
RUN npm install

# Copy source code and config
COPY node/src ./src
COPY node/tsconfig.json ./

# Compile TypeScript
RUN npm run build

# Seed database from compiled JavaScript
RUN node dist/seed.js

# Expose port
EXPOSE 3000

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 \
  CMD node -e "require('http').get('http://localhost:3000/health', (r) => {if (r.statusCode !== 200) throw new Error(r.statusCode)})"

# Start application
CMD ["npm", "start"]
