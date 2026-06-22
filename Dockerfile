ARG NODE_IMAGE=node:22-bookworm-slim

FROM ${NODE_IMAGE} AS deps
WORKDIR /app
COPY package.json package-lock.json* ./
RUN npm ci --include=optional
COPY prisma ./prisma
RUN npx prisma generate

FROM deps AS builder
WORKDIR /app
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
RUN npm run build

FROM deps AS prod-deps
WORKDIR /app
RUN npm prune --omit=dev

FROM ${NODE_IMAGE} AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

COPY --from=prod-deps /app/node_modules ./node_modules
COPY --from=builder /app/.next .next
COPY --from=builder /app/prisma prisma
RUN npx prisma generate
COPY --from=builder /app/public public
COPY --from=builder /app/package.json package.json
COPY --from=builder /app/next.config.ts next.config.ts

EXPOSE 3000

CMD ["node_modules/.bin/next", "start"]
