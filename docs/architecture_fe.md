# Frontend Architecture

```
src/
├── app/                          Next.js App Router pages & API
│   ├── admin/                    Admin dashboard (protected by middleware)
│   │   ├── page.tsx              Dashboard overview → api("/api/pages/stats")
│   │   ├── pages/                Page management (local components here)
│   │   │   ├── page.tsx          Pages list → api("/api/pages")
│   │   │   ├── create-page-dialog.tsx   "New page" modal (used by dashboard too)
│   │   │   ├── pages-list-client.tsx   Client-side search & filter
│   │   │   ├── delete-page-button.tsx
│   │   │   └── [id]/edit/
│   │   │       ├── page.tsx            Editor → api("/api/pages/${id}")
│   │   │       ├── editor-shell.tsx    Client: api() for save/publish calls
│   │   │       └── destack-editor.tsx
│   │   ├── login/page.tsx       Login form
│   │   └── layout.tsx
│   ├── api/                      API Routes (thin, delegate to backend)
│   │   ├── pages/route.ts        GET list, POST create
│   │   ├── pages/[id]/route.ts   GET, PATCH, DELETE
│   │   ├── pages/stats/route.ts  GET dashboard stats
│   │   ├── pages/public/[slug]/route.ts  GET published page
│   │   ├── auth/route.ts         POST login, DELETE logout
│   │   └── assets/route.ts       GET list, POST upload
│   └── p/[slug]/page.tsx         Public landing page renderer
│
├── lib/                          Frontend utilities
│   ├── api.ts                    api<T>(path, {method?, body?}) — fetch to internal API
│   └── utils.ts                  cn() — tailwind class merge
│
├── components/                   Global UI components (shared across app)
│   ├── ui/                       shadcn/ui primitives
│   └── grapes-editor.tsx
│
├── hooks/                        Custom hooks
│   └── use-mobile.ts
│
├── middleware.ts                 Next.js middleware (auth gate for /admin)
└── types/                        TypeScript declarations
```

## Data Flow

```
Page/Component (server or client)
    └── lib/api.ts → api<T>(path, {method?, body?})      fetch to internal API
            └── app/api/xxx/route.ts      parse body, validate, call service
                    └── backend/modules/   service → repository → prisma
```

## Rules

1. **Page TSX never queries DB directly** — always call API route via `api()`.
2. **`lib/api.ts` for all HTTP calls to internal API** — automatically handles base URL (server) vs relative path (client), JSON serialize, error extraction.
3. **Local components** go in the same folder as the `page.tsx` that uses them — not in `components/`.
4. **Client components** (marked `"use client"`) — for interactivity; initial data from server component via props.
5. **Middleware** — auth gate only, no business logic.

## Pagination Pattern

When a list screen needs pagination, follow the same client contract across admin pages.

### API contract expected by FE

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

### Frontend responsibilities

1. **Treat pagination as server-side state** — do not fetch all rows and paginate only in the client.
2. **Send `page`, `pageSize`, and `search` to the API together** so totals and current results always match.
3. **Reset to page 1 when search or page size changes**.
4. **Keep `page`, `pageSize`, and `search` in the URL query string** for reload and back/forward consistency.
5. **Render counts from `pagination.totalItems`** — never infer totals from the current page array.
6. **After mutations, refetch the active list params** and fall back to the nearest valid page if the current page becomes empty.

### Suggested UI behavior

- Use the shared pagination UI component in `src/components/ui/pagination.tsx`.
- Prefer fixed page-size options for admin lists so FE and BE can share the same allowed values.
