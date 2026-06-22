## Command Folder

`command/` contains standalone CLI scripts that don't depend on backend code (`@/` imports). Each script uses `PrismaClient` directly from `@prisma/client`.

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

## Type Checking

Use `tsgo` (Go-native TypeScript) for type checking, not `tsc`:

```bash
npx tsgo --noEmit        # type check only
npm run typecheck         # same as above
```

Next.js type checking is disabled in `next.config.ts` (`typescript.ignoreBuildErrors: true`) because it's handled by `tsgo --noEmit` in the `build` script.
