import { db, nowDate } from "@/backend/utils/kysely";

export type DomainSummary = {
  id: number;
  host: string;
  createdAt: Date;
  updatedAt: Date;
};

export async function findManyDomains() {
  return db.selectFrom("Domain").selectAll().orderBy("host", "asc").execute() as Promise<DomainSummary[]>;
}

export async function findDomainById(id: number) {
  return db.selectFrom("Domain").selectAll().where("id", "=", id).executeTakeFirst() as Promise<DomainSummary | undefined>;
}

export async function findDomainByHost(host: string) {
  return db.selectFrom("Domain").selectAll().where("host", "=", host).executeTakeFirst() as Promise<DomainSummary | undefined>;
}

export async function findDomainsByIds(ids: ReadonlyArray<number>) {
  if (ids.length === 0) return [];
  return db.selectFrom("Domain").selectAll().where("id", "in", ids).execute() as Promise<DomainSummary[]>;
}

export async function findAssignedDomainIdsByUserId(userId: number) {
  const rows = await db
    .selectFrom("UserDomain")
    .select("domainId")
    .where("userId", "=", userId)
    .orderBy("domainId", "asc")
    .execute();

  return rows.map((row) => row.domainId);
}

export async function createDomain(host: string) {
  const now = nowDate();
  return db
    .insertInto("Domain")
    .values({ host, updatedAt: now })
    .returningAll()
    .executeTakeFirstOrThrow() as Promise<DomainSummary>;
}

export async function updateDomain(id: number, host: string) {
  const now = nowDate();
  return db
    .updateTable("Domain")
    .set({ host, updatedAt: now })
    .where("id", "=", id)
    .returningAll()
    .executeTakeFirstOrThrow() as Promise<DomainSummary>;
}

export async function countUsersByDomainId(domainId: number) {
  const result = await db
    .selectFrom("UserDomain")
    .select((eb) => eb.fn.count("id").as("count"))
    .where("domainId", "=", domainId)
    .executeTakeFirstOrThrow();

  return Number(result.count);
}

export async function countPagesByDomainId(domainId: number) {
  const result = await db
    .selectFrom("Page")
    .select((eb) => eb.fn.count("id").as("count"))
    .where("domainId", "=", domainId)
    .executeTakeFirstOrThrow();

  return Number(result.count);
}

export async function deleteDomain(id: number) {
  return db.deleteFrom("Domain").where("id", "=", id).executeTakeFirst();
}
