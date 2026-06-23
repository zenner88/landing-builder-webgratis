# Backend Architecture

```
src/backend/
├── utils/
│   ├── kysely.ts              Kysely singleton & DB table types
│   ├── auth.ts                JWT sign/verify, session cookie helpers
│   └── storage.ts             File system abstraction (read/write/list)
│
└── modules/
    ├── auth/
    │   └── auth.service.ts     login(), logout()
    ├── pages/
    │   ├── pages.repository.ts  Kysely CRUD (create, update, delete, find, count)
    │   └── pages.service.ts     Business logic & error mapping
    └── assets/
        └── assets.service.ts    File upload/list/validation
```

## Layer Dependencies

```
API Route (route.ts)
    └── modules/*/xxx.service.ts       business logic & orchestration
            └── modules/*/xxx.repository.ts   data access (Kysely / filesystem)
                    └── utils/kysely.ts              Kysely client
```

- **Service cannot import another Service directly** — orchestration should stay at the route layer
- **Repository is pure data access** — no business logic, no validation
- **Utility is shared concern only** — Kysely client, auth helpers, storage abstraction
- **All file I/O goes through storage utility** — never import `fs/promises` directly in a module
- **Prisma is schema/migration tooling** — do not use Prisma as the runtime query engine

## Rules

1. **`route.ts` handles HTTP only** — parse request, validate input, call service, return response.
2. **Service layer handles business logic** — error mapping (P2002 → 409), orchestration.
3. **Repository layer handles data access** — Kysely queries, transactions, filesystem ops.
4. **Runtime DB reads/writes use `src/backend/utils/kysely.ts`** — repositories, auth helpers, and middleware should query through `db`.
5. **Prisma stays for schema and migrations only** — keep `prisma/schema.prisma`, `prisma migrate`, and `prisma generate`, but do not add new runtime Prisma queries.

## Pagination Pattern

Use the same contract for any future list endpoint that needs pagination.

### Query params

- `page` — 1-based page number
- `pageSize` — item count per page
- `search` — optional search string

### Response shape

```ts
{
  data: T[];
  pagination: {
    page: number;
    pageSize: number;
    totalItems: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  };
}
```

### Backend responsibilities

1. **Route parses HTTP query only** — convert `page` / `pageSize` from string to number and pass them to the service.
2. **Service normalizes pagination input** — default invalid values, clamp range, apply search/filter/sort, then slice the current page.
3. **Repository or utility returns the full filtered source of truth** — do not mix HTTP parsing into repository code.
4. **Search affects `totalItems`** — pagination metadata must represent the filtered result set, not the unfiltered list.
5. **Out-of-range pages do not 500** — return the nearest valid page metadata instead.
6. **Storage-backed listings must exhaust provider pagination** — for S3/MinIO `ListObjectsV2`, always follow continuation tokens until complete.
