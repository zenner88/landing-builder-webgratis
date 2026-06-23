import { createTextId, db, nowDate } from "@/backend/utils/kysely";

export type PageListItem = {
  id: string;
  slug: string;
  title: string;
  published: boolean;
  updatedAt: Date;
};

export type TemplateListItem = {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  thumbnail: string | null;
  updatedAt: Date;
};

export type PageRecord = {
  id: string;
  slug: string;
  title: string;
  html: string;
  published: boolean;
  isTemplate: boolean;
  description: string | null;
  thumbnail: string | null;
  userId: number | null;
  createdAt: Date;
  updatedAt: Date;
};

export async function createPage(data: {
  title: string;
  slug: string;
  html?: string;
  userId?: number;
  isTemplate?: boolean;
  description?: string;
  thumbnail?: string;
}) {
  const now = nowDate();
  return db
    .insertInto("Page")
    .values({
      id: createTextId(),
      title: data.title,
      slug: data.slug,
      html: data.html ?? "",
      userId: data.userId,
      isTemplate: data.isTemplate ?? false,
      description: data.description ?? null,
      thumbnail: data.thumbnail ?? null,
      updatedAt: now,
    })
    .returning(["id", "slug", "title"])
    .executeTakeFirstOrThrow();
}

export async function updatePage(
  id: string,
  data: {
    html?: string;
    published?: boolean;
    title?: string;
    isTemplate?: boolean;
    description?: string | null;
    thumbnail?: string | null;
  }
) {
  const now = nowDate();
  const update: Record<string, unknown> = {};
  if (data.html !== undefined) update.html = data.html;
  if (data.published !== undefined) update.published = data.published;
  if (data.title !== undefined) update.title = data.title;
  if (data.isTemplate !== undefined) update.isTemplate = data.isTemplate;
  if (data.description !== undefined) update.description = data.description;
  if (data.thumbnail !== undefined) update.thumbnail = data.thumbnail;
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

export async function deletePage(id: string) {
  return db.deleteFrom("Page").where("id", "=", id).executeTakeFirst();
}

export async function findPageBySlug(slug: string) {
  return db
    .selectFrom("Page")
    .select(["id", "slug", "title", "html", "updatedAt"])
    .where("slug", "=", slug)
    .where("published", "=", true)
    .executeTakeFirst();
}

export async function findManyPages(userId?: number) {
  let query = db
    .selectFrom("Page")
    .select(["id", "slug", "title", "published", "updatedAt"])
    .where("isTemplate", "=", false);

  if (userId !== undefined) {
    query = query.where("userId", "=", userId);
  }

  return query.orderBy("updatedAt", "desc").execute() as Promise<PageListItem[]>;
}

export async function findTemplates() {
  return db
    .selectFrom("Page")
    .select(["id", "slug", "title", "description", "thumbnail", "updatedAt"])
    .where("isTemplate", "=", true)
    .orderBy("updatedAt", "desc")
    .execute() as Promise<TemplateListItem[]>;
}

export async function findPageById(id: string) {
  return db
    .selectFrom("Page")
    .selectAll()
    .where("id", "=", id)
    .executeTakeFirst() as Promise<PageRecord | undefined>;
}

export async function countPages(userId?: number) {
  let query = db
    .selectFrom("Page")
    .select((eb) => eb.fn.count("id").as("count"))
    .where("isTemplate", "=", false);

  if (userId !== undefined) {
    query = query.where("userId", "=", userId);
  }

  const result = await query.executeTakeFirstOrThrow();
  return Number(result.count);
}

export async function countPublishedPages(userId?: number) {
  let query = db
    .selectFrom("Page")
    .select((eb) => eb.fn.count("id").as("count"))
    .where("published", "=", true)
    .where("isTemplate", "=", false);

  if (userId !== undefined) {
    query = query.where("userId", "=", userId);
  }

  const result = await query.executeTakeFirstOrThrow();
  return Number(result.count);
}

export async function countDraftPages(userId?: number) {
  let query = db
    .selectFrom("Page")
    .select((eb) => eb.fn.count("id").as("count"))
    .where("published", "=", false)
    .where("isTemplate", "=", false);

  if (userId !== undefined) {
    query = query.where("userId", "=", userId);
  }

  const result = await query.executeTakeFirstOrThrow();
  return Number(result.count);
}

export async function findRecentPages(take: number, userId?: number) {
  let query = db
    .selectFrom("Page")
    .select(["id", "slug", "title", "published", "updatedAt"])
    .where("isTemplate", "=", false);

  if (userId !== undefined) {
    query = query.where("userId", "=", userId);
  }

  return query
    .orderBy("updatedAt", "desc")
    .limit(take)
    .execute() as Promise<PageListItem[]>;
}
