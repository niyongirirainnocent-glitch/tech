# Ireme Study

Ireme Study is a TypeScript monorepo for a Rwanda-focused study platform.

## Stack and layout

- `apps/api`: Express API, Prisma/PostgreSQL models, JWT cookie authentication, privacy and peer routes.
- `apps/web`: React/Vite/Tailwind UI and an app-shell service worker.
- `docker-compose.yml`: PostgreSQL, MinIO, API and Nginx-served web app.
- `apps/api/prisma/seed.ts`: idempotent seed of selected Rwandan institutions.

## Run with Docker Compose

1. Copy `.env.example` to `.env`.
2. Set `JWT_SECRET` to a unique random value of at least 32 characters. Replace all example credentials, set `COOKIE_SECURE=true` when served over HTTPS, and set `S3_PUBLIC_ENDPOINT` to the URL your users' browsers can reach.
3. Configure `WEB_ORIGIN` for the deployment. The API uses `S3_ENDPOINT` internally and the public endpoint only for signed download links.
4. Run `docker compose up --build`. The web app is served on port 8080, local MinIO access is bound to loopback ports 9000/9001, and the API initializes the schema through Prisma migrations and seeds institutions.

Example PowerShell setup:

```powershell
Copy-Item .env.example .env
# Edit .env and replace development secrets before starting.
docker compose up --build
```

For local development, start PostgreSQL and MinIO, configure `.env`, then run:

```powershell
npm install
$env:DATABASE_URL = "postgresql://ireme:ireme_dev_password@localhost:5432/ireme_study?schema=public"
npm run db:push
npm run db:seed
npm run dev
```

For Vite development, set `WEB_ORIGIN=http://localhost:5173` in `.env`; Compose serves the UI at port 8080. The UI expects an authenticated session. Signup and login are available from the UI; the API issues an `HttpOnly`, `SameSite=Strict` cookie. In production, serve both web and API over HTTPS and set `COOKIE_SECURE=true`.

If a custom PostgreSQL password contains URL-reserved characters, set `DATABASE_URL_DOCKER` to a correctly URL-encoded connection string.

## API routes

- `POST /api/auth/signup`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`, `PATCH /api/auth/profile`
- `GET /api/institutions`, `POST /api/institutions`
- `GET /api/privacy/export`, `POST /api/privacy/consents/phone/withdraw`, `DELETE /api/privacy/delete`
- `GET /api/papers`, `GET /api/papers/:paperId/download`
- `GET /api/peers`, `POST /api/peers/connections`, `PATCH /api/peers/connections/:connectionId`, `POST /api/peers/:userId/report`

Every request is rate-limited and audit-logged without request bodies. Phone data is returned only when the viewer is verified and the peer opted in; each reveal is separately recorded in `AuditLog`.

## Important production readiness items

This code provides consent recording and requires an under-16 signup to attest to parent/guardian permission and supply a guardian contact email. It does **not** independently verify that the guardian supplied that consent. Before serving minors, add a guardian-confirmation workflow with verified delivery and confirmation, and have Rwanda privacy counsel review the product's compliance with Law N° 058/2021 and applicable child-protection requirements. Similarly, `User.isVerified` is intentionally not user-editable; deploy an authorized account-verification process before enabling phone discovery.

Use real S3-compatible credentials in deployment. Restrict MinIO/object-storage exposure and bucket permissions, configure backups and TLS, and create/access-control an administrative moderation workflow for reports. The PWA caches only its app shell; downloaded papers are saved by the browser and are not cached by the service worker.

## Checks

```powershell
npm run build
npm test
```
