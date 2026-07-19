# bcrypt is a native module. Its prebuilt binaries target glibc, not musl - on node:20-alpine
# that prebuilt fetch always misses and node-gyp has to compile from source instead, which is
# both slower and one more thing that can fail (as it did: an Alpine/Python toolchain issue).
# Debian's slim image matches bcrypt's prebuilt target exactly, so npm ci just downloads the
# binary and never touches a compiler - simpler and more reliable for a deploy-day build.
FROM node:20-bookworm-slim AS builder
WORKDIR /app

COPY package.json package-lock.json ./
COPY packages/shared/package.json packages/shared/package.json
COPY backend/package.json backend/package.json
RUN npm ci

COPY packages/shared packages/shared
COPY backend backend
RUN npm run shared:build && npm run build -w backend

FROM node:20-bookworm-slim AS runtime
WORKDIR /app
ENV NODE_ENV=production

COPY package.json package-lock.json ./
COPY packages/shared/package.json packages/shared/package.json
COPY backend/package.json backend/package.json
RUN npm ci --omit=dev && npm cache clean --force

COPY --from=builder /app/packages/shared/dist packages/shared/dist
COPY --from=builder /app/backend/dist backend/dist
COPY backend/docker-entrypoint.sh backend/docker-entrypoint.sh

RUN chmod +x backend/docker-entrypoint.sh && \
    mkdir -p backend/uploads && \
    groupadd -r nodeapp && useradd -r -g nodeapp -s /usr/sbin/nologin nodeapp && \
    chown -R nodeapp:nodeapp /app

USER nodeapp
WORKDIR /app/backend

EXPOSE 3000
ENTRYPOINT ["./docker-entrypoint.sh"]
CMD ["node", "dist/main.js"]
