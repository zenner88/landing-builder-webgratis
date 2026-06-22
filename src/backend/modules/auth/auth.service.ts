import { createSessionToken, sessionCookieAttributes } from "@/backend/utils/auth";

export async function login(password: string) {
  const adminPassword = process.env.ADMIN_PASSWORD;

  if (!adminPassword) {
    return { error: "ADMIN_PASSWORD not configured", status: 500 as const };
  }

  if (!password || password !== adminPassword) {
    return { error: "Invalid password", status: 401 as const };
  }

  const token = await createSessionToken();
  const { name, options } = sessionCookieAttributes();

  return { token, cookieName: name, cookieOptions: options };
}

export async function logout() {
  const { name, options } = sessionCookieAttributes();
  return { cookieName: name, cookieOptions: { ...options, maxAge: 0 } };
}
