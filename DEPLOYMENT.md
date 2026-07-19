# Deployment - AvtoSchoole Backend

This repo deploys as a Docker container on a single VPS, alongside the sibling
`AvtoSchoole_frontend` repo, sharing one PostgreSQL database and one Docker network.
Every push to `main` (after lint/typecheck/build pass) automatically redeploys via
GitHub Actions over SSH.

## 1. One-time VPS setup

Any Ubuntu 22.04+ VPS with a couple GB of RAM is enough for this app's scale.

```bash
# Install Docker (includes the Compose plugin)
curl -fsSL https://get.docker.com | sh

# The network both this repo and AvtoSchoole_frontend attach to - create it ONCE,
# before deploying either repo for the first time.
docker network create avtoschoole-net

mkdir -p /opt/avtoschoole
cd /opt/avtoschoole
git clone <your-backend-repo-url> backend
cd backend

cp .env.example .env
nano .env   # fill in DB_PASSWORD, JWT_ACCESS_SECRET, JWT_REFRESH_SECRET, CORS_ORIGIN, etc.
```

Generate strong secrets instead of leaving the placeholders:

```bash
openssl rand -base64 48   # run twice - once for JWT_ACCESS_SECRET, once for JWT_REFRESH_SECRET
```

First deploy (builds the image, starts Postgres + backend, runs migrations automatically):

```bash
docker compose up -d --build
docker compose logs -f backend   # confirm "Nest application successfully started"
```

Seed the initial superadmin + teacher accounts (one time only - safe to re-run, it skips
phones that already exist):

```bash
docker compose exec backend npm run seed:prod
```

## 2. GitHub repo + auto-deploy setup

1. Create a new GitHub repository (e.g. `avtoschoole-backend`) and push this folder's
   contents to it as the initial commit.
2. Generate a dedicated SSH keypair for CI - don't reuse your personal key:
   ```bash
   ssh-keygen -t ed25519 -C "github-actions-deploy" -f deploy_key -N ""
   ```
3. Add the public half to the VPS's authorized keys (for the user that owns
   `/opt/avtoschoole`):
   ```bash
   ssh-copy-id -i deploy_key.pub youruser@your-vps-ip
   ```
4. In the GitHub repo's Settings -> Secrets and variables -> Actions, add:
   - `VPS_HOST` - the VPS IP or domain
   - `VPS_USER` - the SSH user (e.g. `youruser`)
   - `VPS_SSH_KEY` - the **private** key content (`deploy_key`, the whole file including
     the `-----BEGIN...-----`/`-----END...-----` lines)
   - `VPS_PORT` - optional, only needed if SSH doesn't run on port 22

That's it - `.github/workflows/deploy.yml` is already in this repo. From the next push to
`main` onward: it lints, typechecks and builds first; only if that passes does it SSH into
the VPS, `git pull`, rebuild the backend's Docker image, and restart just that one
container. Postgres and the frontend are untouched.

## Rolling back

```bash
cd /opt/avtoschoole/backend
git checkout <previous-good-commit>
docker compose build backend && docker compose up -d backend
```

## Notes

- **Migrations, not `synchronize`**: production never auto-syncs the schema (that's a dev
  convenience only, see `src/app.module.ts`). A baseline migration
  (`src/database/migrations/*-Baseline.ts`) captures the full current schema; the
  container's entrypoint runs `migration:run:prod` automatically on every start, before the
  app boots. Any future schema change needs a new migration
  (`npm run migration:generate -- src/database/migrations/YourChangeName`), committed like
  any other code change.
- **Uploaded files** (report/note/insurance photos, avatars) live in a named Docker volume
  (`avtoschoole_uploads`) so they survive redeploys and container recreation.
- **HTTPS**: this setup serves plain HTTP. Once you have a real domain pointed at the VPS,
  put a TLS-terminating reverse proxy in front (e.g. Caddy, or certbot + the frontend's
  nginx) - not included here since no domain was specified yet.
- **Known npm audit findings**: `npm audit` reports moderate/high advisories in transitive
  dependencies of NestJS 10 (multer, qs/express, js-yaml/lodash via swagger, uuid). Fixing
  them requires a NestJS 11 major upgrade - a real but separate, larger task; not bundled
  into this deployment pass to avoid destabilizing the whole app right before going live.
  Track it as a follow-up.
