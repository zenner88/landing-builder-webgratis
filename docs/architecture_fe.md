# Frontend Architecture

```
src/
├── app/                          Next.js App Router pages & API
│   ├── admin/                    Admin dashboard (protected by middleware)
│   │   ├── page.tsx              Dashboard overview → api("/api/pages/stats")
│   │   ├── pages/                Halaman management (local components here)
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
│   ├── api.ts                    api<T>(path, {method?, body?}) — fetch ke internal API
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
    └── lib/api.ts → api<T>(path, {method?, body?})      fetch ke internal API
            └── app/api/xxx/route.ts      parse body, validasi, call service
                    └── backend/modules/   service → repository → prisma
```

## Rules

1. **Page TSX never queries DB directly** — always call API route via `api()`.
2. **`lib/api.ts` untuk semua HTTP calls ke internal API** — otomatis handle base URL (server) vs relative path (client), JSON serialize, error extraction.
3. **Local components** taroh di folder yang sama dengan `page.tsx` yang memakainya — bukan di `components/`.
4. **Client components** (ditandai `"use client"`) — untuk interaktivitas; data awal dari server component via props.
5. **Middleware** — hanya auth gate, no business logic.
