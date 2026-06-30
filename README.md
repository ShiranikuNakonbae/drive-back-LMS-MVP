# Drive-backed LMS MVP

A production-ready startup MVP for a learning management system where:

- students sign in with Google,
- course materials remain stored in Google Drive,
- materials are only delivered through LMS authorization,
- instructors/admins can manage the platform through a full admin dashboard.

## Tech stack
- `Next.js` App Router
- `TypeScript`
- `NextAuth` with Google OAuth
- `Prisma` + `PostgreSQL`
- `Google Drive API`
- `Docker` + `docker compose`

## Implemented features

### Student experience
- Google sign-in
- enrolled course dashboard
- course outline pages
- protected lesson material viewer
- lesson progress tracking
- same-origin Google Drive material streaming
- short-lived material access tokens
- access logging

### Admin / instructor experience
- seeded bootstrap admin support via `SEED_ADMIN_EMAIL`
- first-time onboarding flow at `/onboarding`
- `/admin` operational dashboard
- `/admin/courses` course management index
- `/admin/courses/new` course creation flow
- `/admin/courses/[courseId]` curriculum builder
- module management
- lesson management
- Google Drive material linking
- enrollment management
- `/admin/users` role management for admins

### Platform / deployment
- Prisma schema and initial SQL migration
- Docker multi-stage production image
- `docker-compose.yml` for app + Postgres
- runtime migration entrypoint

## System architecture
See `docs/architecture.md`.

## File structure

```text
llm/
├── docker/
│   └── entrypoint.sh
├── docs/
│   └── architecture.md
├── prisma/
│   ├── migrations/
│   ├── schema.prisma
│   └── seed.ts
├── public/
├── src/
│   ├── app/
│   │   ├── admin/
│   │   ├── api/
│   │   │   ├── admin/
│   │   │   ├── auth/[...nextauth]/route.ts
│   │   │   ├── courses/
│   │   │   ├── materials/
│   │   │   └── progress/route.ts
│   │   ├── architecture/
│   │   ├── courses/
│   │   ├── dashboard/
│   │   ├── materials/
│   │   ├── sign-in/
│   │   ├── globals.css
│   │   ├── layout.tsx
│   │   └── page.tsx
│   ├── components/
│   │   ├── admin/
│   │   ├── auth/
│   │   ├── courses/
│   │   ├── layout/
│   │   ├── materials/
│   │   └── ui/
│   ├── lib/
│   ├── server/
│   │   ├── queries/
│   │   └── services/
│   └── types/
├── .dockerignore
├── .env.docker.example
├── .env.example
├── Dockerfile
├── docker-compose.yml
├── middleware.ts
├── next.config.ts
├── package.json
└── tsconfig.json
```

## Database schema
Defined in `prisma/schema.prisma`.

### Core tables
- `User`
- `Account`
- `Session`
- `VerificationToken`
- `Course`
- `Module`
- `Lesson`
- `Material`
- `Enrollment`
- `LessonProgress`
- `MaterialAccessLog`
- `AppConfig`

### Access model
- users authenticate via Google OAuth,
- the LMS stores local user roles and enrollments,
- Google Drive file IDs are attached to `Material` records,
- material bytes are streamed only after LMS authorization passes.

## API endpoints

### Auth
- `GET|POST /api/auth/[...nextauth]`

### Student APIs
- `GET /api/courses`
- `GET /api/courses/:slug`
- `GET /api/materials/:id`
- `GET /api/materials/:id/access`
- `GET /api/materials/:id/content?token=...`
- `POST /api/progress`

### Admin APIs
- `GET /api/admin/onboarding`
- `POST /api/admin/onboarding`
- `GET /api/admin/dashboard`
- `GET /api/admin/courses`
- `POST /api/admin/courses`
- `GET /api/admin/courses/:courseId`
- `PATCH /api/admin/courses/:courseId`
- `DELETE /api/admin/courses/:courseId`
- `POST /api/admin/modules`
- `PATCH /api/admin/modules/:moduleId`
- `DELETE /api/admin/modules/:moduleId`
- `POST /api/admin/lessons`
- `PATCH /api/admin/lessons/:lessonId`
- `DELETE /api/admin/lessons/:lessonId`
- `POST /api/admin/materials`
- `PATCH /api/admin/materials/:materialId`
- `DELETE /api/admin/materials/:materialId`
- `POST /api/admin/enrollments`
- `PATCH /api/admin/enrollments/:enrollmentId`
- `DELETE /api/admin/enrollments/:enrollmentId`
- `GET /api/admin/users`
- `PATCH /api/admin/users/:userId`

## UI architecture

### Public routes
- `/`
- `/sign-in`
- `/architecture`

### Student routes
- `/dashboard`
- `/courses/[slug]`
- `/materials/[id]`

### Admin routes
- `/onboarding`
- `/admin`
- `/admin/courses`
- `/admin/courses/new`
- `/admin/courses/[courseId]`
- `/admin/users`

### Component boundaries
- `src/components/layout` for shell/navigation
- `src/components/courses` for learner course UI
- `src/components/materials` for the protected viewer flow
- `src/components/admin` for dashboard, forms, and CMS controls
- `src/server/queries` for read models
- `src/server/services` for auth and tokenized material access
- `src/lib` for infrastructure clients and helpers

## Local development
1. Copy `.env.example` to `.env`.
2. Create a Google OAuth client and set `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET`.
3. Create a Google service account with Drive access and set `GOOGLE_DRIVE_CLIENT_EMAIL` / `GOOGLE_DRIVE_PRIVATE_KEY`.
4. Share your course files or Shared Drive with that service account.
5. Start Postgres and set `DATABASE_URL`.
6. Run:

```bash
npm install
npm run db:generate
npm run db:migrate
npm run db:seed
npm run dev
```

### First-time setup
- set `SEED_ADMIN_EMAIL` before running `npm run db:seed`
- sign in with that Google account
- you will be redirected to `/onboarding`
- complete platform setup and optionally create the first course shell

## Docker deployment

### 1. Prepare environment
```bash
cp .env.docker.example .env.docker
```

Fill in your Google OAuth and Google Drive credentials inside `.env.docker`.

### 2. Start the stack
```bash
docker compose up --build
```

This starts:
- `db` → PostgreSQL 16
- `web` → the Next.js production container

If you want a bootstrap admin in Docker, set `SEED_ADMIN_EMAIL` in `.env.docker` and run:

```bash
DATABASE_URL='postgresql://postgres:postgres@localhost:5432/drive_lms?schema=public' npm run db:seed
```

At startup, the container runs:
- `prisma generate`
- `prisma migrate deploy`
- `node server.js`

### 3. Access the app
- App: `http://localhost:3000`
- Postgres: `localhost:5432`

### Common Docker commands
```bash
docker compose up --build
docker compose down
docker compose logs -f web
```

## Production notes
- deploy the container on Cloud Run, Fly.io, Railway, ECS, or Kubernetes,
- use managed Postgres in production,
- rotate `NEXTAUTH_SECRET` and material token secrets,
- keep Drive content private and service-account accessible only,
- add Redis for rate limiting and caching as traffic grows,
- move hot media delivery behind object storage + CDN when needed.

## Validation
Validated with:

```bash
npm run typecheck
npm run build
```
