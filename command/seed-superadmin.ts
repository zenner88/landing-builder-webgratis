import { PrismaClient } from "@prisma/client";
import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

const prisma = new PrismaClient();

function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

async function main() {
  const email = "superadmin@gmail.com";
  const password = "superadmin";
  const displayName = "Superadmin";

  const passwordHash = hashPassword(password);

  await prisma.user.upsert({
    where: { id: 1 },
    update: { email, displayName, passwordHash, superadmin: true },
    create: { id: 1, email, displayName, passwordHash, superadmin: true },
  });

  console.log(`Superadmin seeded: ${email} / ${password}`);
  await prisma.$disconnect();
}

main().catch((err) => {
  console.error("Seed failed:", err);
  prisma.$disconnect();
  process.exit(1);
});
