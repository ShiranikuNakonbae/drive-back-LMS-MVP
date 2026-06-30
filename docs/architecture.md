# LMS MVP Architecture

## Goal
Build a production-ready startup MVP for a learning management system where:

1. students sign in with Google,
2. learning materials remain stored in Google Drive,
3. materials are only reachable through LMS authorization.

## Architecture choice
This implementation uses a **modular monolith**:

- **Frontend + API:** `Next.js App Router`
- **Auth:** `NextAuth` with Google OAuth
- **Database:** `PostgreSQL` via `Prisma`
- **Content source:** `Google Drive API` through a server-side service account
- **Authorization boundary:** the LMS backend, not Google Drive sharing permissions

This is the smallest architecture that is still safe, maintainable, and scalable.

## High-level system diagram

```mermaid
flowchart TD
    Student[Student Browser] --> App[Next.js App]
    Instructor[Instructor/Admin Browser] --> App
    App --> Auth[Google OAuth via NextAuth]
    App --> DB[(PostgreSQL)]
    App --> Drive[Google Drive API]

    DB --> Users[Users / Accounts / Sessions]
    DB --> Courses[Courses / Modules / Lessons]
    DB --> Access[Enrollments / Progress / Access Logs]

    App --> Admin[Admin dashboard and CMS routes]
    App --> ProtectedMedia[Protected content route]
    ProtectedMedia --> Drive
```

## Request flow for protected materials

```mermaid
sequenceDiagram
    participant U as Student
    participant W as LMS Web App
    participant DB as PostgreSQL
    participant D as Google Drive

    U->>W: Open course material
    W->>DB: Verify session + enrollment + lesson access
    DB-->>W: Authorized
    W-->>U: Short-lived media access token
    U->>W: GET protected content endpoint with token
    W->>DB: Re-check entitlement + log access
    W->>D: Fetch file bytes / stream
    D-->>W: File stream
    W-->>U: Same-origin streamed response
```

## Why this is the right MVP architecture

### Good for speed
- single deployable application,
- one database,
- no microservice coordination,
- easy local development.

### Good for scale
- stateless app tier can scale horizontally,
- Postgres handles transactional LMS workloads well,
- Google Drive remains the system of record for course assets,
- protected media route can later evolve into a dedicated media service or cached object-storage/CDN layer.

### Good for security
- students never get direct public Google Drive links,
- Google login is handled through OAuth/OIDC,
- authorization lives in the LMS,
- media access is short-lived and same-origin.

## Data model
Core entities:

- `User`
- `Account` / `Session` / `VerificationToken` for authentication
- `AppConfig` for platform identity and onboarding completion state
- `Course`
- `Module`
- `Lesson`
- `Material`
- `Enrollment`
- `LessonProgress`
- `MaterialAccessLog`

## Control plane and deployment

### Admin control plane
The admin surface lives inside the same Next.js app under `/admin` and is protected by server-side role checks.

Capabilities implemented in this repo:
- seeded bootstrap admin support,
- first-time onboarding flow,
- course creation and updates,
- module / lesson / material management,
- Google Drive file linking,
- enrollment management,
- user role management for admins.

### Container deployment
The repo includes:
- `Dockerfile` for a multi-stage production image,
- `docker-compose.yml` for app + Postgres,
- `docker/entrypoint.sh` to run `prisma migrate deploy` on boot,
- Prisma SQL migrations in `prisma/migrations`.

This gives a clean local-to-production path and avoids relying on schema pushes at runtime.

## Scalability roadmap

### Phase 1 - current repo
- single Next.js app,
- Prisma + Postgres,
- protected media proxy from Google Drive,
- RBAC and enrollment authorization.

### Phase 2
- Redis for rate limiting and cache,
- background jobs for Drive metadata sync,
- admin CMS workflows,
- analytics rollups.

### Phase 3
- private object storage as delivery cache,
- CDN in front of media,
- video transcoding pipeline,
- dedicated worker/media services.

## Security notes
- Never share course materials publicly from Google Drive.
- Use a service account or tightly controlled Google Workspace account with least privilege.
- Store only Drive file IDs in the database.
- Always authorize material access server-side before streaming bytes.
- A browser can still capture visible content, so this design prevents bypassing the LMS but does not provide perfect DRM.
