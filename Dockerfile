FROM node:20-alpine AS deps
WORKDIR /app
RUN corepack enable
COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile

FROM node:20-alpine AS build
WORKDIR /app
RUN corepack enable
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# Stand-in so the image can build. Production startup rejects this exact value.
ENV NUXT_SESSION_PASSWORD=build-only-placeholder-not-a-runtime-secret
RUN pnpm build

FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV HOST=0.0.0.0
ENV PORT=3000
COPY --from=build /app/.output ./.output
COPY --from=build /app/locales ./locales
EXPOSE 3000
CMD ["node", ".output/server/index.mjs"]
