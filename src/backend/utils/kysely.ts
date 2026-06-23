import { Kysely, PostgresDialect, type Generated } from "kysely";
import { randomUUID } from "node:crypto";
import { Pool } from "pg";

export type Database = {
  User: {
    id: Generated<number>;
    displayName: string;
    email: string;
    passwordHash: string;
    superadmin: Generated<boolean>;
    groupId: string | null;
    createdAt: Generated<Date>;
    updatedAt: Generated<Date>;
  };
  Session: {
    id: Generated<string>;
    userId: number;
    token: string;
    validUntil: Date;
    createdAt: Generated<Date>;
  };
  Page: {
    id: Generated<string>;
    slug: string;
    title: string;
    html: string;
    published: Generated<boolean>;
    isTemplate: Generated<boolean>;
    description: string | null;
    thumbnail: string | null;
    userId: number | null;
    createdAt: Generated<Date>;
    updatedAt: Generated<Date>;
  };
  permissions: {
    id: Generated<string>;
    key: string;
    label: string;
    createdAt: Generated<Date>;
  };
  groups: {
    id: Generated<string>;
    key: string;
    name: string;
    description: string | null;
    isSystem: Generated<boolean>;
    createdAt: Generated<Date>;
    updatedAt: Generated<Date>;
  };
  group_permissions: {
    id: Generated<string>;
    groupId: string;
    permissionId: string;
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

export const db = globalThis.__landingBuilderDb ?? createDb();

if (process.env.NODE_ENV !== "production") {
  globalThis.__landingBuilderDb = db;
}

export function createTextId() {
  return randomUUID();
}

export function nowDate() {
  return new Date();
}
