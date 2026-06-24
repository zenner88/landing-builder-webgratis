import { db, nowDate } from "@/backend/utils/kysely";

export type DomainSummary = {
  id: number;
  host: string;
};

export type PageListItem = {
  id: number;
  slug: string;
  title: string;
  html: string;
  published: boolean;
  metaPixelId: string | null;
  updatedAt: Date;
  domainId: number | null;
  domain: DomainSummary | null;
};

export type TemplateListItem = {
  id: number;
  slug: string;
  title: string;
  description: string | null;
  thumbnail: string | null;
  updatedAt: Date;
  html: string;
};

export type PageRecord = {
  id: number;
  slug: string;
  title: string;
  html: string;
  metaPixelId: string | null;
  published: boolean;
  isTemplate: boolean;
  description: string | null;
  thumbnail: string | null;
  userId: number | null;
  domainId: number | null;
  domain: DomainSummary | null;
  createdAt: Date;
  updatedAt: Date;
};

function mapPageWithDomain<T extends {
  domainId: number | null;
  domain_id?: number | null;
  domain_host?: string | null;
}>(row: T) {
  return {
    ...row,
    domain:
      row.domain_id && row.domain_host
        ? {
            id: row.domain_id,
            host: row.domain_host,
          }
        : null,
  };
}

export async function createPage(data: {
  title: string;
  slug: string;
  html?: string;
  metaPixelId?: string | null;
  userId?: number;
  domainId?: number | null;
  isTemplate?: boolean;
  description?: string;
  thumbnail?: string;
}) {
  const now = nowDate();
  return db
    .insertInto("Page")
    .values({
      title: data.title,
      slug: data.slug,
      html: data.html ?? "",
      metaPixelId: data.metaPixelId ?? null,
      userId: data.userId,
      domainId: data.domainId ?? null,
      isTemplate: data.isTemplate ?? false,
      description: data.description ?? null,
      thumbnail: data.thumbnail ?? null,
      updatedAt: now,
    })
    .returning(["id", "slug", "title"])
    .executeTakeFirstOrThrow();
}

export async function updatePage(
  id: number,
  data: {
    html?: string;
    metaPixelId?: string | null;
    published?: boolean;
    title?: string;
    isTemplate?: boolean;
    description?: string | null;
    thumbnail?: string | null;
    domainId?: number | null;
    slug?: string;
  }
) {
  const now = nowDate();
  const update: Record<string, unknown> = {};
  if (data.html !== undefined) update.html = data.html;
  if (data.metaPixelId !== undefined) update.metaPixelId = data.metaPixelId;
  if (data.published !== undefined) update.published = data.published;
  if (data.title !== undefined) update.title = data.title;
  if (data.isTemplate !== undefined) update.isTemplate = data.isTemplate;
  if (data.description !== undefined) update.description = data.description;
  if (data.thumbnail !== undefined) update.thumbnail = data.thumbnail;
  if (data.domainId !== undefined) update.domainId = data.domainId;
  if (data.slug !== undefined) update.slug = data.slug;
  update.updatedAt = now;

  return db
    .updateTable("Page")
    .set(update)
    .where("id", "=", id)
    .returning([
      "id",
      "slug",
      "title",
      "published",
      "isTemplate",
      "description",
      "thumbnail",
      "updatedAt",
    ])
    .executeTakeFirstOrThrow();
}

export async function deletePage(id: number) {
  return db.deleteFrom("Page").where("id", "=", id).executeTakeFirst();
}

export async function findPageBySlug(slug: string) {
  return db
    .selectFrom("Page")
    .leftJoin("Domain as d", "d.id", "Page.domainId")
    .select([
      "Page.id",
      "Page.slug",
      "Page.title",
      "Page.html",
      "Page.metaPixelId",
      "Page.updatedAt",
      "Page.domainId",
      "d.id as domain_id",
      "d.host as domain_host",
    ])
    .where("Page.slug", "=", slug)
    .where("published", "=", true)
    .executeTakeFirst();
}

export async function findManyPages(visibleDomainIds?: ReadonlyArray<number>) {
  let query = db
    .selectFrom("Page")
    .leftJoin("Domain as d", "d.id", "Page.domainId")
    .select([
      "Page.id",
      "Page.slug",
      "Page.title",
      "Page.html",
      "Page.published",
      "Page.metaPixelId",
      "Page.updatedAt",
      "Page.domainId",
      "d.id as domain_id",
      "d.host as domain_host",
    ])
    .where("Page.isTemplate", "=", false);

  if (visibleDomainIds !== undefined) {
    query =
      visibleDomainIds.length === 0
        ? query.where("Page.domainId", "is", null)
        : query.where((eb) =>
            eb.or([eb("Page.domainId", "is", null), eb("Page.domainId", "in", visibleDomainIds)])
          );
  }

  const rows = await query.orderBy("Page.updatedAt", "desc").execute();
  return rows.map((row) => mapPageWithDomain(row)) as PageListItem[];
}

export async function findTemplates() {
  return db
    .selectFrom("Page")
    .select(["id", "slug", "title", "description", "thumbnail", "updatedAt", "html"])
    .where("isTemplate", "=", true)
    .orderBy("updatedAt", "desc")
    .execute() as Promise<TemplateListItem[]>;
}

export async function findPageById(id: number) {
  const row = await db
    .selectFrom("Page")
    .leftJoin("Domain as d", "d.id", "Page.domainId")
    .select([
      "Page.id",
      "Page.slug",
      "Page.title",
      "Page.html",
      "Page.metaPixelId",
      "Page.published",
      "Page.isTemplate",
      "Page.description",
      "Page.thumbnail",
      "Page.userId",
      "Page.domainId",
      "Page.createdAt",
      "Page.updatedAt",
      "d.id as domain_id",
      "d.host as domain_host",
    ])
    .where("Page.id", "=", id)
    .executeTakeFirst();

  return row ? (mapPageWithDomain(row) as PageRecord) : undefined;
}

export async function countPages(visibleDomainIds?: ReadonlyArray<number>) {
  let query = db
    .selectFrom("Page")
    .select((eb) => eb.fn.count("id").as("count"))
    .where("isTemplate", "=", false);

  if (visibleDomainIds !== undefined) {
    query =
      visibleDomainIds.length === 0
        ? query.where("Page.domainId", "is", null)
        : query.where((eb) =>
            eb.or([eb("Page.domainId", "is", null), eb("Page.domainId", "in", visibleDomainIds)])
          );
  }

  const result = await query.executeTakeFirstOrThrow();
  return Number(result.count);
}

export async function countPublishedPages(visibleDomainIds?: ReadonlyArray<number>) {
  let query = db
    .selectFrom("Page")
    .select((eb) => eb.fn.count("id").as("count"))
    .where("published", "=", true)
    .where("isTemplate", "=", false);

  if (visibleDomainIds !== undefined) {
    query =
      visibleDomainIds.length === 0
        ? query.where("Page.domainId", "is", null)
        : query.where((eb) =>
            eb.or([eb("Page.domainId", "is", null), eb("Page.domainId", "in", visibleDomainIds)])
          );
  }

  const result = await query.executeTakeFirstOrThrow();
  return Number(result.count);
}

export async function countDraftPages(visibleDomainIds?: ReadonlyArray<number>) {
  let query = db
    .selectFrom("Page")
    .select((eb) => eb.fn.count("id").as("count"))
    .where("published", "=", false)
    .where("isTemplate", "=", false);

  if (visibleDomainIds !== undefined) {
    query =
      visibleDomainIds.length === 0
        ? query.where("Page.domainId", "is", null)
        : query.where((eb) =>
            eb.or([eb("Page.domainId", "is", null), eb("Page.domainId", "in", visibleDomainIds)])
          );
  }

  const result = await query.executeTakeFirstOrThrow();
  return Number(result.count);
}

export async function findRecentPages(take: number, visibleDomainIds?: ReadonlyArray<number>) {
  let query = db
    .selectFrom("Page")
    .leftJoin("Domain as d", "d.id", "Page.domainId")
    .select([
      "Page.id",
      "Page.slug",
      "Page.title",
      "Page.html",
      "Page.published",
      "Page.metaPixelId",
      "Page.updatedAt",
      "Page.domainId",
      "d.id as domain_id",
      "d.host as domain_host",
    ])
    .where("Page.isTemplate", "=", false);

  if (visibleDomainIds !== undefined) {
    query =
      visibleDomainIds.length === 0
        ? query.where("Page.domainId", "is", null)
        : query.where((eb) =>
            eb.or([eb("Page.domainId", "is", null), eb("Page.domainId", "in", visibleDomainIds)])
          );
  }

  const rows = await query.orderBy("Page.updatedAt", "desc").limit(take).execute();
  return rows.map((row) => mapPageWithDomain(row)) as PageListItem[];
}
