import { SignJWT, jwtVerify } from "jose";
import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { prisma } from "./prisma";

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
  const sessionId = randomBytes(24).toString("hex");
  const validUntil = new Date(Date.now() + SESSION_MAX_AGE_SECONDS * 1000);

  const token = await new SignJWT({ sessionId })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE_SECONDS}s`)
    .sign(getSecret());

  await prisma.session.create({
    data: { id: sessionId, userId, token, validUntil },
  });

  const { name, options } = sessionCookieAttributes();
  return { token, cookieName: name, cookieOptions: options };
}

export type SessionUser = {
  userId: number;
  superadmin: boolean;
  displayName: string;
  email: string;
  permissions: ReadonlyArray<string>;
};

export async function loadActorPermissions(userId: number): Promise<string[]> {
  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        superadmin: true,
        group: {
          select: {
            permissions: { select: { permission: { select: { key: true } } } },
          },
        },
      },
    });
    if (!user || user.superadmin) return [];
    if (!user.group) return [];
    return user.group.permissions.map((gp) => gp.permission.key);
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
    const sessionId = payload.sessionId as string;
    if (!sessionId) return null;

    const session = await prisma.session.findUnique({
      where: { id: sessionId },
      include: { user: { select: { id: true, superadmin: true, displayName: true, email: true } } },
    });

    if (!session || session.validUntil < new Date()) return null;

    const permissions = await loadActorPermissions(session.user.id);

    return {
      userId: session.user.id,
      superadmin: session.user.superadmin,
      displayName: session.user.displayName,
      email: session.user.email,
      permissions,
    };
  } catch {
    return null;
  }
}

export async function destroySession(token: string) {
  try {
    const session = await prisma.session.findFirst({ where: { token } });
    if (session) {
      await prisma.session.delete({ where: { id: session.id } });
    }
  } catch {
    // ignore
  }
}

export async function verifySessionToken(token: string): Promise<boolean> {
  try {
    const { payload } = await jwtVerify(token, getSecret());
    const sessionId = payload.sessionId as string;
    if (!sessionId) return false;
    const session = await prisma.session.findUnique({
      where: { id: sessionId },
    });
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
