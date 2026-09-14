import pg from "pg";
import { env } from "node:process";

const { Pool } = pg;

const PERMISSIONS: ReadonlyArray<{ key: string; label: string }> = [
  { key: "pages.view", label: "Lihat halaman" },
  { key: "pages.create", label: "Buat halaman" },
  { key: "pages.update", label: "Edit halaman" },
  { key: "pages.delete", label: "Hapus halaman" },
  { key: "templates.view", label: "Lihat template" },
  { key: "templates.create", label: "Buat template" },
  { key: "templates.update", label: "Edit template" },
  { key: "templates.delete", label: "Hapus template" },
  { key: "media.view", label: "Lihat media" },
  { key: "media.create", label: "Upload media" },
  { key: "media.update", label: "Edit media" },
  { key: "media.delete", label: "Hapus media" },
  { key: "users.view", label: "Lihat user" },
  { key: "users.create", label: "Buat user" },
  { key: "users.update", label: "Edit user" },
  { key: "users.delete", label: "Hapus user" },
  { key: "groups.view", label: "Lihat group" },
  { key: "groups.create", label: "Buat group" },
  { key: "groups.update", label: "Edit group" },
  { key: "groups.delete", label: "Hapus group" },
  { key: "domains.view", label: "Lihat domain" },
  { key: "domains.create", label: "Buat domain" },
  { key: "domains.update", label: "Edit domain" },
  { key: "domains.delete", label: "Hapus domain" },
];

const ALL_PERMISSION_KEYS = PERMISSIONS.map((p) => p.key);

const GROUPS: ReadonlyArray<{
  id?: number;
  key: string;
  name: string;
  description: string;
  isSystem: boolean;
  permissions: ReadonlyArray<string>;
}> = [
  {
    id: 1,
    key: "superadmin",
    name: "Superadmin",
    description: "Akses penuh ke seluruh sistem. Reserved untuk owner/pemilik aplikasi.",
    isSystem: true,
    permissions: ALL_PERMISSION_KEYS,
  },
  {
    key: "admin",
    name: "Admin",
    description: "Akses penuh ke seluruh modul (kecuali manajemen group & user).",
    isSystem: false,
    permissions: ALL_PERMISSION_KEYS.filter((k) => !k.startsWith("groups.")),
  },
  {
    key: "editor",
    name: "Editor",
    description: "Lihat, buat, dan edit halaman, template, dan media. Tidak bisa hapus.",
    isSystem: false,
    permissions: [
      "pages.view",
      "pages.create",
      "pages.update",
      "templates.view",
      "templates.create",
      "templates.update",
      "media.view",
      "media.create",
      "media.update",
    ],
  },
  {
    key: "author",
    name: "Author",
    description: "Lihat, buat, dan edit halaman sendiri. Upload media.",
    isSystem: false,
    permissions: [
      "pages.view",
      "pages.create",
      "pages.update",
      "media.view",
      "media.create",
      "media.update",
    ],
  },
];

async function main() {
  const url = env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is required");

  const pool = new Pool({ connectionString: url });

  console.log("Upserting permissions...");
  for (const p of PERMISSIONS) {
    await pool.query(
      `INSERT INTO permissions (key, label, "createdAt")
       VALUES ($1, $2, NOW())
       ON CONFLICT (key) DO UPDATE SET label = $2`,
      [p.key, p.label]
    );
  }
  console.log(`  ${PERMISSIONS.length} permissions ready`);

  const { rows: permRows } = await pool.query<{ id: number; key: string }>(
    `SELECT id, key FROM permissions`
  );
  const permIdByKey = new Map(permRows.map((r) => [r.key, r.id]));

  console.log("Upserting default groups...");
  for (const g of GROUPS) {
    const query =
      g.id === 1
        ? `INSERT INTO groups (id, key, name, description, "isSystem", "createdAt", "updatedAt")
           VALUES ($1, $2, $3, $4, $5, NOW(), NOW())
           ON CONFLICT (id) DO UPDATE SET
             key = EXCLUDED.key,
             name = EXCLUDED.name,
             description = EXCLUDED.description,
             "isSystem" = EXCLUDED."isSystem",
             "updatedAt" = NOW()
           RETURNING id`
        : `INSERT INTO groups (key, name, description, "isSystem", "createdAt", "updatedAt")
           VALUES ($1, $2, $3, $4, NOW(), NOW())
           ON CONFLICT (key) DO UPDATE SET
             name = $2,
             description = $3,
             "isSystem" = $4,
             "updatedAt" = NOW()
           RETURNING id`;

    const params =
      g.id === 1
        ? [g.id, g.key, g.name, g.description, g.isSystem]
        : [g.key, g.name, g.description, g.isSystem];

    const { rows: grpRows } = await pool.query<{ id: number }>(query, params);
    const existingId = grpRows[0].id;

    if (g.id) {
      await pool.query(
        `SELECT setval(pg_get_serial_sequence('groups', 'id'), COALESCE((SELECT MAX(id) FROM groups), 1))`
      );
    }

    await pool.query(`DELETE FROM group_permissions WHERE "groupId" = $1`, [existingId]);
    for (const permKey of g.permissions) {
      const permId = permIdByKey.get(permKey);
      if (!permId) continue;
      await pool.query(
        `INSERT INTO group_permissions ("groupId", "permissionId", "createdAt")
         VALUES ($1, $2, NOW())
         ON CONFLICT ("groupId", "permissionId") DO NOTHING`,
        [existingId, permId]
      );
    }
    console.log(`  Group "${g.name}" (${g.permissions.length} permissions)${g.isSystem ? " • System" : ""}`);
  }

  console.log("Done!");
  await pool.end();
}

main().catch((err) => {
  console.error("Seed groups failed:", err);
  process.exit(1);
});
