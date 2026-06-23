import { db } from "@/backend/utils/kysely";
import { verifyPassword, createSession, destroySession, getCurrentSession } from "@/backend/utils/auth";

export async function login(email: string, password: string) {
  const user = await db
    .selectFrom("User")
    .select(["id", "superadmin", "displayName", "email", "passwordHash"])
    .where("email", "=", email)
    .executeTakeFirst();

  if (!user) {
    return { error: "Invalid email or password", status: 401 as const };
  }

  if (!verifyPassword(password, user.passwordHash)) {
    return { error: "Invalid email or password", status: 401 as const };
  }

  try {
    const session = await createSession(user.id);
    return { ...session, user: { id: user.id, superadmin: user.superadmin, displayName: user.displayName, email: user.email } };
  } catch (err) {
    if (process.env.NODE_ENV !== "production") {
      console.error("createSession failed:", err);
    }
    return { error: "Failed to create session", status: 500 as const };
  }
}

export async function logout(token: string) {
  await destroySession(token);
  const { name, options } = await import("@/backend/utils/auth").then((m) =>
    m.sessionCookieAttributes()
  );
  return { cookieName: name, cookieOptions: { ...options, maxAge: 0 } };
}

export async function logoutAllUserSessions(userId: number) {
  await db.deleteFrom("Session").where("userId", "=", userId).execute();
}

export { getCurrentSession };
