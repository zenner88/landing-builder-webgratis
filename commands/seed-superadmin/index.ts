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

  await pool.query(
    `INSERT INTO "User" (id, email, "displayName", "passwordHash", superadmin)
     VALUES (1, $1, $2, $3, true)
     ON CONFLICT (id) DO UPDATE SET
       email = $1,
       "displayName" = $2,
       "passwordHash" = $3,
       superadmin = true`,
    [email, displayName, passwordHash]
  );

  console.log(`Superadmin seeded: ${email} / ${password}`);
  await pool.end();
}

main().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
