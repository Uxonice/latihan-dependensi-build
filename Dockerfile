# ==============================================================================
# Stage 1: Builder - Reproducible install, test, & deterministic build
# ==============================================================================
FROM node:20.11.1-alpine AS builder

WORKDIR /app

# Salin manifest & lockfile terlebih dahulu untuk memanfaatkan layer cache Docker
COPY package.json package-lock.json ./

# Reproducible install menggunakan lockfile (dilarang npm install di build produksi)
RUN npm ci

# Salin source code lalu jalankan build deterministik
COPY scripts ./scripts
COPY src ./src
RUN npm run build

# Hapus devDependencies agar hanya dependensi produksi yang dibawa ke image final
RUN npm prune --omit=dev

# ==============================================================================
# Stage 2: Production Runtime - Minimal image tanpa toolchain/devDependencies
# ==============================================================================
FROM node:20.11.1-alpine AS runtime

ENV NODE_ENV=production
ENV PORT=3000

WORKDIR /app

# Salin hanya hasil build deterministik dan production node_modules dari builder
COPY --from=builder --chown=node:node /app/package.json ./package.json
COPY --from=builder --chown=node:node /app/dist ./dist
COPY --from=builder --chown=node:node /app/node_modules ./node_modules

USER node

EXPOSE 3000

CMD ["node", "dist/index.js"]
