import { SignJWT, jwtVerify } from "jose";
import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { db } from "./kysely";

const COOKIE_NAME = "lb_admin_session";
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7;

function getSecret(): Uint8Array {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("JWT_SECRET environment variable is not set");
  }
  return new TextEncoder().encode(secret);
}

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, key] = stored.split(":");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return timingSafeEqual(Buffer.from(hash), Buffer.from(key));
}

export async function createSession(userId: number) {
  const validUntil = new Date(Date.now() + SESSION_MAX_AGE_SECONDS * 1000);

  const session = await db
    .insertInto("Session")
    .values({ userId, token: "pending", validUntil })
    .returning("id")
    .executeTakeFirstOrThrow();

  const token = await new SignJWT({ sessionId: session.id })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE_SECONDS}s`)
    .sign(getSecret());

  await db.updateTable("Session").set({ token }).where("id", "=", session.id).execute();

  const { name, options } = sessionCookieAttributes();
  return { token, cookieName: name, cookieOptions: options };
}

export type SessionUser = {
  userId: number;
  superadmin: boolean;
  displayName: string;
  email: string;
  groupId: number | null;
  groupName: string | null;
  permissions: ReadonlyArray<string>;
};

export async function loadActorPermissions(userId: number): Promise<string[]> {
  try {
    const user = await db
      .selectFrom("User")
      .select(["id", "groupId"])
      .where("id", "=", userId)
      .executeTakeFirst();
    if (!user || !user.groupId) return [];

    const permissions = await db
      .selectFrom("group_permissions as gp")
      .innerJoin("permissions as p", "p.id", "gp.permissionId")
      .select("p.key")
      .where("gp.groupId", "=", user.groupId)
      .execute();

    return permissions.map((permission) => permission.key);
  } catch {
    return [];
  }
}

export async function getCurrentSession(): Promise<SessionUser | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(COOKIE_NAME)?.value;
    if (!token) return null;

    const { payload } = await jwtVerify(token, getSecret());
    const sessionId = Number(payload.sessionId);
    if (!sessionId) return null;

    const session = await db
      .selectFrom("Session as s")
      .innerJoin("User as u", "u.id", "s.userId")
      .leftJoin("groups as g", "g.id", "u.groupId")
      .select([
        "s.id as sessionId",
        "s.validUntil",
        "u.id as userId",
        "u.superadmin",
        "u.displayName",
        "u.email",
        "u.groupId",
        "g.name as groupName",
      ])
      .where("s.id", "=", sessionId)
      .executeTakeFirst();

    if (!session || session.validUntil < new Date()) return null;

    const permissions = await loadActorPermissions(session.userId);

    return {
      userId: session.userId,
      superadmin: session.superadmin,
      displayName: session.displayName,
      email: session.email,
      groupId: session.groupId,
      groupName: session.groupName,
      permissions,
    };
  } catch {
    return null;
  }
}

export async function destroySession(token: string) {
  try {
    const session = await db
      .selectFrom("Session")
      .select("id")
      .where("token", "=", token)
      .executeTakeFirst();
    if (session) {
      await db.deleteFrom("Session").where("id", "=", session.id).executeTakeFirst();
    }
  } catch {
    // ignore
  }
}

export async function verifySessionToken(token: string): Promise<boolean> {
  try {
    const { payload } = await jwtVerify(token, getSecret());
    const sessionId = Number(payload.sessionId);
    if (!sessionId) return false;
    const session = await db
      .selectFrom("Session")
      .select(["id", "validUntil"])
      .where("id", "=", sessionId)
      .executeTakeFirst();
    return !!session && session.validUntil > new Date();
  } catch {
    return false;
  }
}

export function sessionCookieAttributes(): {
  name: string;
  options: {
    httpOnly: true;
    sameSite: "lax";
    path: string;
    maxAge: number;
    secure: boolean;
  };
} {
  return {
    name: COOKIE_NAME,
    options: {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: SESSION_MAX_AGE_SECONDS,
      secure: process.env.NODE_ENV === "production",
    },
  };
}

export const SESSION_COOKIE_NAME = COOKIE_NAME;
