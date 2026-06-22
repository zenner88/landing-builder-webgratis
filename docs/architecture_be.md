# Backend Architecture

```
src/backend/
├── utils/
│   ├── prisma.ts              Prisma client singleton
│   ├── auth.ts                JWT sign/verify, session cookie helpers
│   └── storage.ts             File system abstraction (read/write/list)
│
└── modules/
    ├── auth/
    │   └── auth.service.ts     login(), logout()
    ├── pages/
    │   ├── pages.repository.ts  Prisma CRUD (create, update, delete, find, count)
    │   └── pages.service.ts     Business logic & error mapping
    └── assets/
        └── assets.service.ts    File upload/list/validation
```

## Layer Dependencies

```
API Route (route.ts)
    └── modules/*/xxx.service.ts       business logic & orchestration
            └── modules/*/xxx.repository.ts   data access (Prisma / filesystem)
                    └── utils/prisma.ts              Prisma client
```

- **Service cannot import another Service directly** — orchestration should stay at the route layer
- **Repository is pure data access** — no business logic, no validation
- **Utility is shared concern only** — prisma client, auth helpers, storage abstraction
- **All file I/O goes through storage utility** — never import `fs/promises` directly in a module

## Rules

1. **`route.ts` handles HTTP only** — parse request, validate input, call service, return response.
2. **Service layer handles business logic** — error mapping (P2002 → 409), orchestration.
3. **Repository layer handles data access** — Prisma queries, filesystem ops.
4. **Never import `prisma` outside `src/backend/`** — API routes & page components must go through backend module.
