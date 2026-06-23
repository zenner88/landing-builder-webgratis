import pg from "pg";
import { randomBytes, scryptSync } from "node:crypto";
import { env } from "node:process";

const { Pool } = pg;

function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

async function main() {
  const url = env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is required");

  const pool = new Pool({ connectionString: url });
  const email = "superadmin@gmail.com";
  const password = "superadmin";
  const displayName = "Superadmin";
  const passwordHash = hashPassword(password);

  const now = new Date().toISOString();

  const { rows: groupRows } = await pool.query<{ id: string }>(
    `SELECT id FROM groups WHERE key = 'superadmin' LIMIT 1`
  );
  const superadminGroupId = groupRows[0]?.id ?? null;

  await pool.query(
    `INSERT INTO "User" (id, email, "displayName", "passwordHash", superadmin, "groupId", "createdAt", "updatedAt")
     VALUES (1, $1, $2, $3, true, $4, $5, $5)
     ON CONFLICT (id) DO UPDATE SET
       email = $1,
       "displayName" = $2,
       "passwordHash" = $3,
       superadmin = true,
       "groupId" = $4,
       "updatedAt" = $5`,
    [email, displayName, passwordHash, superadminGroupId, now]
  );

  console.log(`Superadmin seeded: ${email} / ${password}${superadminGroupId ? " (group: Superadmin)" : ""}`);
  await pool.end();
}

main().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
