import { redirect } from "next/navigation";
import { auth } from "./server";

type SessionUser = {
  id: string;
  email: string;
  name?: string | null;
  role?: string | null;
};

export type AdminSession = {
  user: SessionUser;
  session: unknown;
};

function adminEmails(): string[] {
  return (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
}

export function isAdminUser(user: {
  email?: string | null;
  role?: string | null;
}): boolean {
  if (user.role === "admin") return true;

  const email = user.email?.trim().toLowerCase();
  return email !== undefined && adminEmails().includes(email);
}

/**
 * Reads the Neon Auth session and only returns it for an admin. The role is
 * set on the Neon Auth user; ADMIN_EMAILS is a break-glass allowlist for the
 * single-operator deployment.
 */
export async function getAdminSession(): Promise<AdminSession | null> {
  try {
    const { data } = await auth.getSession();
    if (!data?.user) return null;

    const user = data.user as unknown as SessionUser;
    if (!isAdminUser(user)) return null;

    return { user, session: data.session };
  } catch {
    return null;
  }
}

/** Server components and server actions: redirect to the login screen. */
export async function requireAdmin(): Promise<AdminSession> {
  const session = await getAdminSession();
  if (!session) redirect("/admin/login");
  return session;
}

/**
 * Route handlers cannot redirect into an HTML login page. They call this and
 * return 401 when it is null.
 */
export async function requireAdminApi(): Promise<AdminSession | null> {
  return getAdminSession();
}

/** Reject cross-site writes to route handlers. Server actions check origin. */
export function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true;

  const host = request.headers.get("host");
  if (!host) return false;

  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}
