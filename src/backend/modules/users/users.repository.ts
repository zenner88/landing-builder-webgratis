import { sql } from "kysely";
import { db, nowDate } from "@/backend/utils/kysely";

type UserRow = {
  id: number;
  displayName: string;
  email: string;
  superadmin: boolean;
  groupId: number | null;
  createdAt: Date;
  group_id: number | null;
  group_name: string | null;
  group_key: string | null;
  domains_json: unknown;
};

type DomainSummary = {
  id: number;
  host: string;
};

function mapDomains(value: unknown): DomainSummary[] {
  if (!Array.isArray(value)) return [];

  return value.flatMap((item) => {
    if (
      typeof item === "object" &&
      item !== null &&
      "id" in item &&
      "host" in item &&
      typeof (item as { id: unknown }).id === "number" &&
      typeof (item as { host: unknown }).host === "string"
    ) {
      return [{ id: (item as { id: number }).id, host: (item as { host: string }).host }];
    }

    return [];
  });
}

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
    domains: mapDomains(row.domains_json),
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
      sql<unknown>`COALESCE((
        SELECT json_agg(json_build_object('id', d.id, 'host', d.host) ORDER BY d.host)
        FROM "UserDomain" ud
        INNER JOIN "Domain" d ON d.id = ud."domainId"
        WHERE ud."userId" = u.id
      ), '[]'::json)`.as("domains_json"),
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
  groupId: number | null;
  domainIds: ReadonlyArray<number>;
}) {
  const now = nowDate();
  const created = await db.transaction().execute(async (trx) => {
    const user = await trx
      .insertInto("User")
      .values({
        displayName: data.displayName,
        email: data.email,
        passwordHash: data.passwordHash,
        groupId: data.groupId,
        updatedAt: now,
      })
      .returning("id")
      .executeTakeFirstOrThrow();

    if (data.domainIds.length > 0) {
      await trx
        .insertInto("UserDomain")
        .values(data.domainIds.map((domainId) => ({ userId: user.id, domainId })))
        .execute();
    }

    return user;
  });

  return findUserById(created.id);
}

export async function updateUser(
  id: number,
  data: {
    displayName?: string;
    email?: string;
    passwordHash?: string;
    groupId?: number | null;
    domainIds?: ReadonlyArray<number>;
  }
) {
  const now = nowDate();
  await db.transaction().execute(async (trx) => {
    const update: Record<string, unknown> = {};
    if (data.displayName !== undefined) update.displayName = data.displayName;
    if (data.email !== undefined) update.email = data.email;
    if (data.passwordHash !== undefined) update.passwordHash = data.passwordHash;
    if (data.groupId !== undefined) update.groupId = data.groupId;
    update.updatedAt = now;

    await trx.updateTable("User").set(update).where("id", "=", id).executeTakeFirst();

    if (data.domainIds !== undefined) {
      await trx.deleteFrom("UserDomain").where("userId", "=", id).execute();
      if (data.domainIds.length > 0) {
        await trx
          .insertInto("UserDomain")
          .values(data.domainIds.map((domainId) => ({ userId: id, domainId })))
          .execute();
      }
    }
  });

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

export async function countDomainsByUser(userId: number) {
  const result = await db
    .selectFrom("UserDomain")
    .select((eb) => eb.fn.count("id").as("count"))
    .where("userId", "=", userId)
    .executeTakeFirstOrThrow();

  return Number(result.count);
}
