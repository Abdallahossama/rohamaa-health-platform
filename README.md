# Rohamaa — Health Campaign Management Platform

A full-stack platform built for a Saudi community health organization. It
streamlines healthcare initiatives end-to-end: managing medical & awareness campaigns, registering and
tracking patients, running real-time queues with Arabic voice announcements,
recording attendance, and generating detailed reports and analytics.

The interface is fully localized in **Arabic with RTL support**.

## My Role

Full-stack developer. I designed and built the Next.js frontend and the
Express/MongoDB API, including role-based access control, JWT authentication
with hashed refresh tokens, the real-time patient queue (Socket.io + Arabic
text-to-speech), HMAC-signed attendance QR codes, reporting/Excel export, the
Docker/nginx deployment setup and the test and CI pipeline.

---

## Table of Contents

1. [Features](#features)
2. [Architecture & Technology Stack](#architecture--technology-stack)
3. [Repository Layout](#repository-layout)
4. [Prerequisites — Tools You Must Install](#prerequisites--tools-you-must-install)
5. [Third-Party Accounts & Services](#third-party-accounts--services)
6. [Environment Variables](#environment-variables)
   - [Backend `.env`](#backend-env)
   - [Frontend `.env`](#frontend-env)
   - [Generating Secrets](#generating-secrets)
7. [Local Development Setup](#local-development-setup)
8. [Running with Docker (local)](#running-with-docker-local)
9. [Testing & Quality Checks](#testing--quality-checks)
10. [Roles & Access Control](#roles--access-control)
11. [API Overview](#api-overview)
12. [Production Deployment](#production-deployment)
13. [Operations & Maintenance](#operations--maintenance)
14. [Troubleshooting](#troubleshooting)
15. [Security Notes](#security-notes)

---

## Features

### Campaign Management
- Create, edit, soft-delete, and restore medical & awareness campaigns
- Campaign repetition tracking with visual indicators
- Status management (in progress, finished, cancelled) and a recycle bin
- QR-code generation for patient registration and campaign access

### Patient Management
- Patient registration via QR codes with **OTP (SMS) verification**
- Health-data tracking (vital signs, conditions, assessments)
- Patient history across multiple campaigns and a self-service patient portal
- Real-time queue management with **Arabic voice announcements** (Google TTS)

### Reporting & Analytics
- Start reports (planning, roles, cost breakdown) and end reports (outcomes)
- Statistical analysis, condition distributions, and health metrics
- **Excel export** and **PDF printing** for reports

### Attendance
- Public check-in / check-out via **daily, HMAC-signed QR tokens**
- Attendance grouped by day and per-volunteer history

### Multilingual
- Fully localized Arabic interface with RTL support
- Arabic text-to-speech for queue announcements

---

## Architecture & Technology Stack

The system is a two-tier application: a **Next.js** frontend and an **Express**
API, talking over REST + **Socket.io** (real-time queues/attendance), backed by
**MongoDB**. In production everything runs in Docker behind **nginx** with
Let's Encrypt TLS.

```
  Browser ──HTTPS──▶ nginx ──▶ Next.js (frontend :3000)
                       │
                       └──────▶ Express API (backend :3001) ──▶ MongoDB
                                        │
                                        ├── Cloudinary (image storage)
                                        ├── Google Cloud TTS (Arabic audio)
                                        └── mora-sa SMS (OTP)
```

### Frontend
Next.js 15 (App Router) · React 19 · TypeScript · Tailwind CSS v4 ·
shadcn/ui (Radix) · React Hook Form + Zod · i18next / react-i18next ·
Socket.io client · Recharts · XLSX · framer-motion · qrcode.react

### Backend
Node.js · Express 4 · TypeScript · MongoDB + Mongoose 8 · Socket.io ·
JWT auth (access + **hashed** refresh tokens) · Cloudinary · Google Cloud
Text-to-Speech · Multer · **AES-256-GCM** field encryption ·
**HMAC-signed** attendance tokens.

Request validation: **Zod** schemas in `backend/src/validation/`.
Security middleware: `helmet`, `express-rate-limit`, `xss-clean`,
`express-mongo-sanitize`, `hpp`, `morgan`, strict CORS allow-list.

### Infrastructure
Docker & Docker Compose · nginx reverse proxy · certbot / Let's Encrypt TLS.

---

## Repository Layout

```
.
├── backend/                    Express + TypeScript API
│   ├── src/
│   │   ├── config/             env validation (fail-fast), cloudinary
│   │   ├── controllers/        request handlers
│   │   ├── middleware/         auth, requireRole (RBAC), validation
│   │   ├── models/             Mongoose schemas
│   │   ├── routes/             route definitions (router.ts is the root)
│   │   ├── services/           business logic (auth, queue, audio, cleanup…)
│   │   ├── scripts/            seedAdmin.ts
│   │   ├── validation/         Zod schemas + validate() middleware
│   │   ├── utils/              crypto (AES-GCM), attendance HMAC tokens, uploads
│   │   └── index.ts            app entry point
│   ├── tests/                  Jest unit tests (crypto, RBAC, tokens, validation)
│   ├── Dockerfile
│   └── .env.example
├── frontend/                   Next.js app (App Router)
│   ├── src/
│   │   ├── app/                routes: dashboard, attendance, patient, login, register
│   │   ├── components/         UI (shadcn/ui + custom)
│   │   ├── context/  hooks/  lib/  utils/  i18n.js  middleware.ts
│   ├── Dockerfile
│   └── .env.example
├── nginx/                      reverse-proxy + TLS config (app.conf[.template])
├── docs/                       deployment & development guides
├── docker-compose.yml          production stack (nginx + certbot + app)
├── docker-compose.local.yml    local containerized dev
├── docker-compose.production.yml
├── build-production.{sh,bat}   build & push images
├── deploy-production.{sh,bat}  deploy on the server
├── setup-ssl.sh                first-time TLS certificate issuance
├── validate-domains.sh
└── backup.sh
```

---

## Prerequisites — Tools You Must Install

Install these on your development machine (Windows/macOS/Linux):

| Tool | Version | Purpose | Notes |
|------|---------|---------|-------|
| **Node.js** | 18+ (20 recommended) | Runs both apps; CI uses Node 20 | https://nodejs.org — includes `npm` |
| **npm** | 9+ (bundled with Node) | Package manager | Both apps use `npm ci` / `npm install` |
| **Git** | latest | Version control | https://git-scm.com |
| **MongoDB** | 6+ | Database | Local install **or** MongoDB Atlas **or** Docker |
| **Docker Desktop** | latest | Containerized dev & prod | Optional for local dev, required for Docker/deploy |

**Windows note:** the backend depends on `bcrypt` (a native module). On a plain
`npm install` this compiles fine with a recent Node. If you hit build errors,
either install the [VS Build Tools](https://visualstudio.microsoft.com/downloads/)
(C++ workload) or just use the Docker workflow, which rebuilds `bcrypt` inside
the container.

Optional but handy:
- **MongoDB Compass** — GUI to inspect the database.
- A REST client (Postman / Insomnia / Thunder Client) for hitting the API.

---

## Third-Party Accounts & Services

Some features require external accounts. The **core app runs without them** in
development (registration OTP, image upload, and TTS are the only features that
need them). Create the accounts you plan to use and put the credentials in
`backend/.env`.

| Service | Used for | Env vars | Required? |
|---------|----------|----------|-----------|
| **MongoDB** (Atlas or local) | Primary datastore | `MONGO_URI` | ✅ Required (prod). Dev defaults to `mongodb://localhost:27017/Rohamaa` |
| **Cloudinary** | Storing uploaded images (end-report photos, etc.) | `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `CLOUDINARY_URL` | Needed for image upload features |
| **Google Cloud — Text-to-Speech** | Arabic queue voice announcements | `GOOGLE_APPLICATION_CREDENTIALS` (path to service-account JSON) | Needed for queue audio |
| **mora-sa SMS** (www.mora-sa.com) | Sending patient OTP codes | `SMS_API_KEY`, `SMS_USERNAME`, `SMS_SENDER` | Needed for patient OTP registration |
| **Domain + Let's Encrypt** | HTTPS in production | (nginx/certbot config) | Production only |

> **Google Cloud setup:** create a project, enable the *Cloud Text-to-Speech
> API*, create a service account with the TTS role, download its JSON key, and
> point `GOOGLE_APPLICATION_CREDENTIALS` at that file. In Docker the file is
> mounted as `/app/rohamaa-google_application_credentials.json` (see
> `docker-compose.yml`).

---

## Environment Variables

Both apps read a local `.env` file. **Never commit real `.env` files** —
`.env.example` is the committed template.

### Backend `.env`

Copy `backend/.env.example` → `backend/.env` and fill it in.

**Required in every environment** (the server **fails fast at startup** if any
of these secrets are missing):

| Variable | Description |
|----------|-------------|
| `JWT_SECRET` | Signs staff access tokens. Long random string. |
| `REFRESH_TOKEN_SECRET` | Signs refresh tokens (also stored hashed). |
| `ENCRYPTION_KEY` | **Base64-encoded 32-byte** key for AES-256-GCM field encryption. Must decode to exactly 32 bytes or the app throws. |
| `HMAC_KEY` | **Base64** key used to sign daily attendance QR tokens. Required by the attendance flow. |

**Required in production** (has a dev fallback):

| Variable | Description |
|----------|-------------|
| `MONGO_URI` | MongoDB connection string. In dev it defaults to `mongodb://localhost:27017/Rohamaa`. |

**Optional / feature-specific:**

| Variable | Description | Default |
|----------|-------------|---------|
| `NODE_ENV` | `development` or `production` | `development` |
| `PORT` | API port | `3001` |
| `BACKEND_URL` | Public API base URL (used in prod logs/links) | — |
| `FRONTEND_URL` | Frontend origin — used for the CORS allow-list in production | — |
| `CORS_ORIGIN` | Optional comma-separated Socket.io origins in production | `FRONTEND_URL` |
| `COOKIE_DOMAIN` | Optional cookie domain in production (e.g. `.example.com`) | host-only |
| `PATIENT_JWT_SECRET` | Dedicated secret for patient-portal tokens | falls back to `JWT_SECRET` |
| `MAX_FILE_SIZE` | Max upload size (bytes) | — |
| `GOOGLE_APPLICATION_CREDENTIALS` | Path to the Google service-account JSON | — |
| `CLOUDINARY_CLOUD_NAME` / `CLOUDINARY_API_KEY` / `CLOUDINARY_API_SECRET` / `CLOUDINARY_URL` | Cloudinary credentials | — |
| `SMS_API_KEY` / `SMS_USERNAME` / `SMS_SENDER` | mora-sa SMS credentials for OTP | — |
| `ADMIN_PERSON_ID` / `ADMIN_NAME` / `ADMIN_EMAIL` / `ADMIN_PASSWORD` | Seed values for the first admin (used by `npm run seed:admin`) | — |

> `HMAC_KEY` and `MAX_FILE_SIZE` appear in `docker-compose.yml` but are **not**
> in `.env.example`. Add `HMAC_KEY` to your `.env` — the attendance feature
> throws without it.

### Frontend `.env`

Copy `frontend/.env.example` → `frontend/.env`.

| Variable | Description | Local dev example |
|----------|-------------|-------------------|
| `NEXT_PUBLIC_BACKEND_API` | Backend API base URL (**no** trailing slash) | `http://localhost:3001/api` |
| `NEXT_PUBLIC_BACKEND` | Backend origin (used for Socket.io connection) | `http://localhost:3001` |
| `NEXT_PUBLIC_FRONTEND_URL` | Public frontend URL (used for QR/link generation) | `http://localhost:3000` |

> All frontend vars are `NEXT_PUBLIC_*`, so they are **baked into the build**.
> When deploying, set them at build time (they are passed in `docker-compose.yml`
> / `build-production`).

### Generating Secrets

Run these once and paste the output into `backend/.env`.

**Node (cross-platform):**
```bash
# 32-byte base64 key — use for ENCRYPTION_KEY and HMAC_KEY
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"

# 64-byte hex secret — use for JWT_SECRET and REFRESH_TOKEN_SECRET
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

**Windows PowerShell (no Node):**
```powershell
# 32-byte base64 (ENCRYPTION_KEY / HMAC_KEY)
[Convert]::ToBase64String((1..32 | ForEach-Object { Get-Random -Max 256 }))

# 64-byte hex (JWT_SECRET / REFRESH_TOKEN_SECRET)
-join ((1..64) | ForEach-Object { '{0:x2}' -f (Get-Random -Max 256) })
```

Generate a **separate** value for each secret. Keep them out of source control.

---

## Local Development Setup

Prerequisites: Node.js 18+ (20 recommended) and a running MongoDB instance
(local, Atlas, or `docker run -p 27017:27017 mongo`).

### 1. Clone

```bash
git clone <your-repo-url> Rohamaa
cd Rohamaa
```

### 2. Backend

```bash
cd backend
npm install
cp .env.example .env          # then fill in the required values (see above)
                              # remember to add HMAC_KEY and generate secrets
npm run seed:admin            # create the initial admin user (uses ADMIN_* vars)
npm run dev                   # starts the API on http://localhost:3001
```

The API listens on **http://localhost:3001** and mounts all routes under `/api`
(so the base URL is `http://localhost:3001/api`).

> The server **fails fast** if `JWT_SECRET`, `REFRESH_TOKEN_SECRET`,
> `ENCRYPTION_KEY`, or `HMAC_KEY` are missing/blank — this is intentional to
> avoid running with insecure defaults.

### 3. Frontend

In a second terminal:

```bash
cd frontend
npm install
cp .env.example .env          # set NEXT_PUBLIC_BACKEND_API=http://localhost:3001/api
                              #     NEXT_PUBLIC_BACKEND=http://localhost:3001
npm run dev                   # starts the app on http://localhost:3000
```

Open **http://localhost:3000** and log in with the admin credentials you seeded.

### Windows / PowerShell note
`cp` works in Git Bash. In PowerShell use `Copy-Item .env.example .env`.

---

## Running with Docker (local)

A containerized dev stack is provided so you don't need Node/MongoDB installed
locally (you still need `backend/.env`):

```bash
docker compose -f docker-compose.local.yml up --build
```

This builds and runs the frontend (`:3000`) and backend (`:3001`) with live
volume mounts. The backend reads `backend/.env` and mounts the Google
credentials JSON if present. `docker-manager.bat` wraps common Docker commands
on Windows.

---

## Testing & Quality Checks

```bash
cd backend
npm test          # Jest unit tests: crypto (AES-GCM), RBAC (requireRole),
                  # attendance tokens, input validation
npm run typecheck # tsc --noEmit

cd ../frontend
npm run build     # production build (also the CI gate)
npm run lint      # ESLint (next lint)
```

**Continuous Integration** (`.github/workflows/ci.yml`) runs on every push /
pull request to `main`:
- **Backend:** `npm ci` → `npm run typecheck` → `npm test` (Node 20)
- **Frontend:** `npm ci` → `npm run build` (Node 20, with dummy `NEXT_PUBLIC_*`)

---

## Roles & Access Control

Four roles, enforced **server-side** by the backend `requireRole` middleware
(the Next.js middleware only guards page navigation — the API is the real
gatekeeper):

| Role | Access |
|------|--------|
| **admin** | Full system management: users, statistics, campaign administration |
| **doctor** | Practitioner sessions and awareness-campaign reports |
| **receptionist** | Patient registration and queue management |
| **attendance_viewer** | Read-only access to attendance data |

The first admin is created via `npm run seed:admin` using the `ADMIN_*`
environment variables. On startup the app also checks for the presence of an
admin user.

---

## API Overview

All routes are mounted under `/api`. Public routes need no auth; everything
else requires a valid access token, and role guards are applied per group.

| Route group | Auth | Roles |
|-------------|------|-------|
| `POST/GET /api/auth/*` | Public | — |
| `/api/patient/*` | Public | patient portal (OTP) |
| `GET /api/medical-campaigns/public/:id` | Public | attendance page campaign status |
| `/api/attendance/*` | Public + admin | HMAC token check-in; admin sub-routes |
| `/api/users/*` | Authenticated | **admin** only |
| `/api/patient-campaign/*` | Authenticated | all staff roles |
| `/api/medical-campaigns/*` | Authenticated | all staff roles |
| `/api/supporters/*` | Authenticated | all staff roles |
| `/api/teamMember/*` | Authenticated | all staff roles |
| `/api/queueEntry/*` | Authenticated | all staff roles |
| `/api/reports/*` | Authenticated | admin, doctor |
| `/api/end-report-images/*` | Authenticated | admin, doctor |
| `/api/statistics/*` | Authenticated | **admin** only |

Real-time updates use **Socket.io**; clients join per-campaign rooms
(`join-campaign` / `leave-campaign` events).

---

## Production Deployment

Production runs the full stack via Docker Compose behind nginx with Let's
Encrypt TLS. High-level flow (see `docs/` for the detailed guides):

1. **Build & push images** — `build-production.sh` / `.bat` builds the frontend
   and backend images (the `NEXT_PUBLIC_*` values are baked in here) and pushes
   them to your registry (`docker-compose.yml` references
   `your-dockerhub-user/rohamaa-frontend` / `your-dockerhub-user/rohamaa-backend`).
2. **Prepare the server** — install Docker + Docker Compose, clone the repo,
   create a root `.env` with the production secrets (the compose file reads
   `${MONGO_URI}`, `${JWT_SECRET}`, `${HMAC_KEY}`, `${ENCRYPTION_KEY}`, etc.),
   and drop the Google credentials JSON as
   `rohamaa-google_application_credentials.json` in the project root.
3. **Configure the domain** — set your domain in `nginx/conf/app.conf`
   (from `app.conf.template`) and run `validate-domains.sh`.
4. **Issue TLS certificates** — run `setup-ssl.sh` for the first-time
   Let's Encrypt certificate (certbot service).
5. **Deploy** — `deploy-production.sh` / `.bat` pulls images and brings the
   stack up: `docker compose up -d`.

Relevant docs:
- `docs/BUILD-DEPLOYMENT-GUIDE.md`
- `docs/DEPLOYMENT.md`
- `docs/DEPLOYMENT-CHECKLIST.md`
- `docs/DOMAIN-CONFIG.md`
- `docs/DOCKER-ESSENTIALS.md`
- `docs/DEVELOPMENT-GUIDE.md`

> The production compose stack is `docker-compose.yml` (app + nginx + certbot).
> `docker-compose.production.yml` is an alternate production definition — check
> the docs for which one your server uses.

---

## Operations & Maintenance

- **Seeding / resetting the admin:** `npm run seed:admin` in `backend/` is
  idempotent (upsert by email) — rerun it to reset the admin password from
  `ADMIN_PASSWORD`.
- **Soft-delete cleanup:** a background `CleanupService` cron purges expired
  soft-deleted campaigns automatically on startup.
- **Backups:** `backup.sh` is provided as a starting point for database backups
  — schedule it (cron / Task Scheduler) against your Mongo instance.
- **Logs:** the API uses `morgan` (`dev` locally, `combined` in production).
  With Docker: `docker compose logs -f backend`.
- **Time zone:** the backend forces `TZ=UTC`; attendance day tokens expire at
  `23:59:59 UTC`.

---

## Troubleshooting

| Symptom | Likely cause / fix |
|---------|--------------------|
| Backend exits immediately with `Missing required environment variable` | A required secret (`JWT_SECRET`, `REFRESH_TOKEN_SECRET`, `ENCRYPTION_KEY`) is missing/blank in `backend/.env`. |
| `ENCRYPTION_KEY must be 32 bytes (base64-encoded)` | Regenerate with the 32-byte base64 command above. |
| `HMAC_KEY environment variable is not set` | Add `HMAC_KEY` (base64) to `backend/.env`. |
| `Error connecting to MongoDB` | MongoDB isn't running or `MONGO_URI` is wrong. Start Mongo or fix the URI. |
| `Not allowed by CORS` in production | `FRONTEND_URL` must match the browser origin exactly. |
| Frontend can't reach the API | Check `NEXT_PUBLIC_BACKEND_API` (must include `/api`, no trailing slash) and that the backend is on `:3001`. |
| `bcrypt` build fails on `npm install` (Windows) | Install VS C++ Build Tools, or use the Docker workflow (rebuilds bcrypt in-container). |
| OTP SMS not sending | Set `SMS_API_KEY` / `SMS_USERNAME` / `SMS_SENDER` (mora-sa). |
| Queue audio silent | Enable Google Cloud TTS and set `GOOGLE_APPLICATION_CREDENTIALS`. |

---

## Security Notes

- **Fail-fast secrets:** the server refuses to start without its signing/
  encryption keys — never patch this out to "make it run".
- **Field encryption:** sensitive patient data is encrypted at rest with
  AES-256-GCM (`ENCRYPTION_KEY`).
- **Tokens:** short-lived access tokens + refresh tokens stored **hashed** in
  the database; attendance QR tokens are HMAC-signed and expire daily.
- **Hardening:** `helmet`, rate limiting (100 req / 15 min per IP in prod),
  NoSQL-injection sanitization, XSS cleaning, HPP protection, and a strict CORS
  allow-list are all enabled in `backend/src/index.ts`.
- **Never commit** `.env` files or the Google credentials JSON. Rotate any
  secret that may have been exposed.

---


