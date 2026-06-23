## Command Folder

`commands/` contains standalone CLI scripts that don't depend on backend code (`@/` imports).

Runtime app queries use Kysely via `src/backend/utils/kysely.ts`. Prisma is reserved for schema and migration tooling. Command scripts currently use direct `pg` access where needed, not the runtime backend modules.

Running:

```bash
npm run command:<name>
```

Adding a new script: create a `.ts` file in `command/`, then add an entry in `package.json`:

```json
"command:command-name": "npx tsx command/command-name.ts"
```

## Database Migration

```bash
npx prisma migrate dev --name "description"
npx prisma migrate deploy
npx prisma generate
```

Prisma remains the source of truth for:
- schema definition in `prisma/schema.prisma`
- SQL migration generation in `prisma/migrations/`
- generated types consumed by migration and tooling workflows

Kysely is the runtime query engine for application code under `src/backend/`.

## Type Checking

Use `tsgo` (Go-native TypeScript) for type checking, not `tsc`:

```bash
npx tsgo --noEmit        # type check only
npm run typecheck         # same as above
```

Next.js type checking is disabled in `next.config.ts` (`typescript.ignoreBuildErrors: true`) because it's handled by `tsgo --noEmit` in the `build` script.

## Environment Variables

Copy `.env.example` to `.env` and fill in the values. All secrets stay server-side only — never prefix with `NEXT_PUBLIC_`.

| Variable          | Used by                          | Purpose                                                |
| ----------------- | -------------------------------- | ------------------------------------------------------ |
| `DATABASE_URL`    | `prisma/schema.prisma`           | PostgreSQL connection string.                          |
| `JWT_SECRET`      | `src/backend/utils/auth.ts`      | HS256 signing key for session JWTs. Must be set or `createSession` throws. Generate with `node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"`. |
| `MINIO_ENDPOINT`  | `src/backend/utils/minio.ts`     | S3-compatible endpoint URL.                            |
| `MINIO_ACCESS_KEY`| `src/backend/utils/minio.ts`     | S3 access key.                                         |
| `MINIO_SECRET_KEY`| `src/backend/utils/minio.ts`     | S3 secret key.                                         |
| `MINIO_BUCKET`    | `src/backend/utils/minio.ts`     | Bucket name for uploads.                               |

### Why `JWT_SECRET` lives in env, not the DB

`JWT_SECRET` is the **session token signing key**, not a user password. User passwords are hashed and stored in `User.passwordHash` (see `command/seed-superadmin.ts`). The JWT secret must be available **before** any DB read happens (middleware, server components, route handlers verify tokens on every request), so it can't depend on the DB. Storing it in the DB would also defeat its purpose — anyone with DB read access could mint valid sessions for any user.

Rotate by setting a new value and restarting the app; all existing sessions become invalid.

## Performance Tips

### Server-side data fetching

Server components should call **service functions directly** (`@/backend/modules/...`), not `api()` from `@/lib/api`. The `api()` helper uses `fetch()` which on the server side performs a full HTTP roundtrip to `localhost:3000` (the same Next.js process) — adding 100–300 ms per page load. For client-side mutations `api()` is required.

```ts
// ❌ Server component — HTTP roundtrip to self
const stats = await api("/api/pages/stats");

// ✅ Server component — direct DB call
import { getPageStats } from "@/backend/modules/pages/pages.service";
const stats = await getPageStats(userId);
```

### Prisma query logging

By default Prisma logs only errors. This setting is mainly useful for migration/tooling flows that still instantiate Prisma. To inspect generated SQL during debugging, set `PRISMA_LOG=true` in `.env`. Otherwise leave it off — query logging adds noticeable overhead and noise in dev.

```
PRISMA_LOG=false   # default (only errors)
PRISMA_LOG=true    # verbose (queries + warnings + errors)
```
