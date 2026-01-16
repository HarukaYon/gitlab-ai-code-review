#
# Define OS for dependencies
#
FROM node:18-alpine AS deps

# Create app directory
WORKDIR /app

# Bundle package.json and package-lock.json
COPY ./package.json ./package-lock.json ./

# Install dependencies
RUN npm ci && npm cache clean --force

#
# Define OS for build
#

FROM node:18-alpine AS build

WORKDIR /app

COPY --from=deps /app/node_modules ./node_modules

COPY . .

RUN npm run build

#
# Define OS for production
#

FROM node:18-alpine AS production

WORKDIR /app

COPY --from=build /app/node_modules ./node_modules

# Set node env
ENV NODE_ENV=production
ENV CONFIG_DIR=/

COPY --from=build /app/package.json ./package.json
COPY --from=build /app/dist ./dist

# Expose the webhook's port
EXPOSE 3000

ENV PORT 3000

# Start the webhook
CMD ["npm", "start"]
