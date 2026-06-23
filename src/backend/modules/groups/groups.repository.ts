import { sql, type Kysely, type Transaction } from "kysely";
import { createTextId, db, nowDate, type Database } from "@/backend/utils/kysely";

type GroupSummaryRow = {
  id: string;
  key: string;
  name: string;
  description: string | null;
  isSystem: boolean;
  createdAt: Date;
  updatedAt: Date;
  userCount: string | number | bigint;
  permissionCount: string | number | bigint;
};

function mapGroupSummary(row: GroupSummaryRow) {
  return {
    id: row.id,
    key: row.key,
    name: row.name,
    description: row.description,
    isSystem: row.isSystem,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    _count: {
      users: Number(row.userCount),
      permissions: Number(row.permissionCount),
    },
  };
}

type DatabaseTransaction = Transaction<Database>;

function groupSummaryQuery(executor: Kysely<Database> | DatabaseTransaction = db) {
  return executor
    .selectFrom("groups as g")
    .leftJoin("User as u", "u.groupId", "g.id")
    .leftJoin("group_permissions as gp", "gp.groupId", "g.id")
    .select([
      "g.id",
      "g.key",
      "g.name",
      "g.description",
      "g.isSystem",
      "g.createdAt",
      "g.updatedAt",
      sql<string | number | bigint>`count(distinct ${sql.ref("u.id")})`.as("userCount"),
      sql<string | number | bigint>`count(distinct ${sql.ref("gp.id")})`.as("permissionCount"),
    ])
    .groupBy([
      "g.id",
      "g.key",
      "g.name",
      "g.description",
      "g.isSystem",
      "g.createdAt",
      "g.updatedAt",
    ]);
}

async function getGroupSummaryById(
  executor: Kysely<Database> | DatabaseTransaction,
  id: string
) {
  const row = await groupSummaryQuery(executor).where("g.id", "=", id).executeTakeFirst();
  return row ? mapGroupSummary(row) : undefined;
}

export async function findManyGroups() {
  const rows = await groupSummaryQuery().orderBy("g.name", "asc").execute();
  return rows.map(mapGroupSummary);
}

export async function findGroupById(id: string) {
  const group = await getGroupSummaryById(db, id);
  if (!group) return undefined;

  const permissions = await db
    .selectFrom("group_permissions as gp")
    .innerJoin("permissions as p", "p.id", "gp.permissionId")
    .select(["p.id as id", "p.key as key", "p.label as label"])
    .where("gp.groupId", "=", id)
    .orderBy("p.key", "asc")
    .execute();

  return {
    ...group,
    permissions: permissions.map((permission) => ({
      permission,
    })),
  };
}

export async function findGroupByKey(key: string) {
  return db
    .selectFrom("groups")
    .selectAll()
    .where("key", "=", key)
    .executeTakeFirst();
}

export async function createGroup(data: {
  key: string;
  name: string;
  description?: string | null;
  permissionIds: ReadonlyArray<string>;
}) {
  return db.transaction().execute(async (trx) => {
    const now = nowDate();
    const group = await trx
      .insertInto("groups")
      .values({
        id: createTextId(),
        key: data.key,
        name: data.name,
        description: data.description ?? null,
        updatedAt: now,
      })
      .returning("id")
      .executeTakeFirstOrThrow();

    if (data.permissionIds.length > 0) {
      await trx
        .insertInto("group_permissions")
        .values(
          data.permissionIds.map((permissionId) => ({
            id: createTextId(),
            groupId: group.id,
            permissionId,
          }))
        )
        .execute();
    }

    const created = await getGroupSummaryById(trx, group.id);
    if (!created) {
      throw new Error("Failed to load created group");
    }

    return created;
  });
}

export async function updateGroup(
  id: string,
  data: {
    name?: string;
    description?: string | null;
    permissionIds?: ReadonlyArray<string>;
  }
) {
  return db.transaction().execute(async (trx) => {
    const now = nowDate();
    const update: Record<string, unknown> = {};
    if (data.name !== undefined) update.name = data.name;
    if (data.description !== undefined) update.description = data.description ?? null;
    update.updatedAt = now;

    if (Object.keys(update).length > 0) {
      await trx.updateTable("groups").set(update).where("id", "=", id).executeTakeFirst();
    }

    if (data.permissionIds !== undefined) {
      await trx.deleteFrom("group_permissions").where("groupId", "=", id).execute();
      if (data.permissionIds.length > 0) {
        await trx
          .insertInto("group_permissions")
          .values(
            data.permissionIds.map((permissionId) => ({
              id: createTextId(),
              groupId: id,
              permissionId,
            }))
          )
          .execute();
      }
    }

    const updated = await getGroupSummaryById(trx, id);
    if (!updated) {
      throw new Error("Failed to load updated group");
    }

    return updated;
  });
}

export async function deleteGroup(id: string) {
  const group = await db
    .selectFrom("groups as g")
    .leftJoin("User as u", "u.groupId", "g.id")
    .select([
      "g.isSystem",
      sql<string | number | bigint>`count(${sql.ref("u.id")})`.as("userCount"),
    ])
    .where("g.id", "=", id)
    .groupBy("g.isSystem")
    .executeTakeFirst();

  if (!group) return { error: "Group tidak ditemukan", status: 404 as const };
  if (group.isSystem) return { error: "Group sistem tidak bisa dihapus", status: 403 as const };

  const userCount = Number(group.userCount);
  if (userCount > 0) {
    return {
      error: `Group masih dipakai oleh ${userCount} user`,
      status: 409 as const,
    };
  }

  await db.deleteFrom("groups").where("id", "=", id).executeTakeFirst();
  return { status: 200 as const };
}

export async function findManyPermissions() {
  return db
    .selectFrom("permissions")
    .select(["id", "key", "label"])
    .orderBy("key", "asc")
    .execute();
}
