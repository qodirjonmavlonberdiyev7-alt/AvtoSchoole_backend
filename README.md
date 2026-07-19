# Xorazm.PravaUz - Backend

NestJS + TypeORM + PostgreSQL API for a driving-school CRM (superadmin / teacher / student
roles - groups, billing, lesson schedule, insurance, cashflow, reports, notes, branch
transfers, statistics).

## Structure

```
backend/           NestJS API
packages/shared/    TypeScript enums/types/constants shared with the frontend
```

## Development

```bash
docker compose -f docker-compose.dev.yml up -d   # Postgres only, for local development
npm install
npm run shared:build
cp backend/.env.example backend/.env    # fill in local values
npm run dev          # http://localhost:3000/api  (Swagger at /api/docs)
npm run seed          # creates the initial superadmin + teacher accounts
```

For local development without Docker for Postgres, any local PostgreSQL 16 instance works -
just point `backend/.env`'s `DB_*` vars at it.

## Production deployment

See [DEPLOYMENT.md](./DEPLOYMENT.md) - Docker Compose on a VPS, with GitHub Actions
auto-deploying on every push to `main`.

## Verification

```bash
npm run shared:build
cd backend && npx tsc --noEmit && npm run lint && npm run build
```
salom
CI/CD test - 07/19/2026 22:08:41
