import { Kysely, PostgresDialect, type Generated } from "kysely";
import { Pool } from "pg";

export type Database = {
  User: {
    id: Generated<number>;
    displayName: string;
    email: string;
    passwordHash: string;
    superadmin: Generated<boolean>;
    groupId: number | null;
    createdAt: Generated<Date>;
    updatedAt: Generated<Date>;
  };
  Session: {
    id: Generated<number>;
    userId: number;
    token: string;
    validUntil: Date;
    createdAt: Generated<Date>;
  };
  Page: {
    id: Generated<number>;
    slug: string;
    title: string;
    html: Generated<string>;
    metaPixelId: string | null;
    published: Generated<boolean>;
    isTemplate: Generated<boolean>;
    description: string | null;
    thumbnail: string | null;
    userId: number | null;
    domainId: number | null;
    createdAt: Generated<Date>;
    updatedAt: Generated<Date>;
  };
  Domain: {
    id: Generated<number>;
    host: string;
    createdAt: Generated<Date>;
    updatedAt: Generated<Date>;
  };
  UserDomain: {
    id: Generated<number>;
    userId: number;
    domainId: number;
    createdAt: Generated<Date>;
  };
  permissions: {
    id: Generated<number>;
    key: string;
    label: string;
    createdAt: Generated<Date>;
  };
  groups: {
    id: Generated<number>;
    key: string;
    name: string;
    description: string | null;
    isSystem: Generated<boolean>;
    createdAt: Generated<Date>;
    updatedAt: Generated<Date>;
  };
  group_permissions: {
    id: Generated<number>;
    groupId: number;
    permissionId: number;
    createdAt: Generated<Date>;
  };
};

declare global {
  var __landingBuilderDb: Kysely<Database> | undefined;
}

function createDb() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL environment variable is not set");
  }

  return new Kysely<Database>({
    dialect: new PostgresDialect({
      pool: new Pool({
        connectionString,
      }),
    }),
  });
}

function getDb(): Kysely<Database> {
  if (!globalThis.__landingBuilderDb) {
    globalThis.__landingBuilderDb = createDb();
  }
  return globalThis.__landingBuilderDb;
}

export const db = new Proxy({} as Kysely<Database>, {
  get(_target, prop, receiver) {
    const target = getDb();
    const value = Reflect.get(target, prop, receiver);
    return typeof value === "function" ? value.bind(target) : value;
  },
});

export function nowDate() {
  return new Date();
}
