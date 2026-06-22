## Command Folder

`command/` berisi skrip CLI mandiri yang tidak bergantung pada kode backend (`@/` imports). Setiap skrip menggunakan `PrismaClient` langsung dari `@prisma/client`.

Menjalankan:

```bash
npm run command:<nama>
```

Menambah skrip baru: buat file `.ts` di `command/`, lalu tambahkan entry di `package.json`:

```json
"command:nama-perintah": "npx tsx command/nama-perintah.ts"
```

## Database Migration

```bash
npx prisma migrate dev --create-only --name "deskripsi"
npx prisma migrate deploy
npx prisma generate
```
