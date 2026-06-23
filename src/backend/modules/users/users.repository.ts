import { db, nowDate } from "@/backend/utils/kysely";

type UserRow = {
  id: number;
  displayName: string;
  email: string;
  superadmin: boolean;
  groupId: string | null;
  createdAt: Date;
  group_id: string | null;
  group_name: string | null;
  group_key: string | null;
};

function mapUser(row: UserRow) {
  return {
    id: row.id,
    displayName: row.displayName,
    email: row.email,
    superadmin: row.superadmin,
    groupId: row.groupId,
    group: row.group_id
      ? {
          id: row.group_id,
          name: row.group_name ?? "",
          key: row.group_key ?? "",
        }
      : null,
    createdAt: row.createdAt,
  };
}

function userSummaryQuery() {
  return db
    .selectFrom("User as u")
    .leftJoin("groups as g", "g.id", "u.groupId")
    .select([
      "u.id",
      "u.displayName",
      "u.email",
      "u.superadmin",
      "u.groupId",
      "u.createdAt",
      "g.id as group_id",
      "g.name as group_name",
      "g.key as group_key",
    ]);
}

export async function findManyUsers() {
  const rows = await userSummaryQuery().orderBy("u.id", "asc").execute();
  return rows.map(mapUser);
}

export async function findUserById(id: number) {
  const row = await userSummaryQuery().where("u.id", "=", id).executeTakeFirst();
  return row ? mapUser(row) : undefined;
}

export async function findUserByEmail(email: string) {
  return db
    .selectFrom("User")
    .selectAll()
    .where("email", "=", email)
    .executeTakeFirst();
}

export async function createUser(data: {
  displayName: string;
  email: string;
  passwordHash: string;
  groupId: string | null;
}) {
  const now = nowDate();
  const created = await db
    .insertInto("User")
    .values({
      ...data,
      updatedAt: now,
    })
    .returning("id")
    .executeTakeFirstOrThrow();

  return findUserById(created.id);
}

export async function updateUser(
  id: number,
  data: {
    displayName?: string;
    email?: string;
    passwordHash?: string;
    groupId?: string | null;
  }
) {
  const now = nowDate();
  const update: Record<string, unknown> = {};
  if (data.displayName !== undefined) update.displayName = data.displayName;
  if (data.email !== undefined) update.email = data.email;
  if (data.passwordHash !== undefined) update.passwordHash = data.passwordHash;
  if (data.groupId !== undefined) update.groupId = data.groupId;
  update.updatedAt = now;

  await db.updateTable("User").set(update).where("id", "=", id).executeTakeFirst();
  return findUserById(id);
}

export async function deleteUser(id: number) {
  return db.deleteFrom("User").where("id", "=", id).executeTakeFirst();
}

export async function countPagesByUser(userId: number) {
  const result = await db
    .selectFrom("Page")
    .select((eb) => eb.fn.count("id").as("count"))
    .where("userId", "=", userId)
    .executeTakeFirstOrThrow();

  return Number(result.count);
}
