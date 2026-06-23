ARG NODE_IMAGE=node:22-bookworm-slim

FROM ${NODE_IMAGE} AS base
WORKDIR /app
RUN apt-get update -y && apt-get install -y openssl && rm -rf /var/lib/apt/lists/*
ENV NEXT_TELEMETRY_DISABLED=1

FROM base AS deps
COPY package.json package-lock.json* ./
RUN npm ci --include=optional
COPY prisma ./prisma
RUN npx prisma generate

FROM deps AS builder
WORKDIR /app
COPY . .
RUN npm run build

FROM deps AS prod-deps
WORKDIR /app
RUN npm prune --omit=dev

FROM base AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

COPY --from=prod-deps /app/node_modules ./node_modules
ENV PATH="/app/node_modules/.bin:${PATH}"
RUN prisma --version
COPY package.json package-lock.json* ./

COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static
COPY --from=builder /app/prisma ./prisma
RUN prisma generate
COPY --from=builder /app/public ./public
COPY --from=builder /app/commands ./commands

EXPOSE 3000
ENV HOSTNAME=0.0.0.0
CMD ["node", "server.js"]
