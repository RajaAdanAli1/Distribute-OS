import { ALL_ROLES, UserRole } from "@/lib/roles";
import { jsonFail } from "./api";

export type AuthContext = {
  userId: string;
  tenantId: string;
  role: UserRole;
  name: string;
};

/**
 * Dev-friendly auth: reads x-tenant-id / x-user-id / x-role headers,
 * or falls back to demo credentials when AUTH_BYPASS=true.
 * In production, replace with Supabase JWT verification.
 */
export async function getAuthContext(request: Request): Promise<AuthContext | null> {
  const bypass = process.env.AUTH_BYPASS === "true" || process.env.NODE_ENV === "development";

  const tenantId = request.headers.get("x-tenant-id") ?? (bypass ? "tenant_demo" : null);
  const userId = request.headers.get("x-user-id") ?? (bypass ? "user_demo" : null);
  const roleRaw = request.headers.get("x-role") ?? (bypass ? "PURCHASE_MGR" : null);
  const name = request.headers.get("x-user-name") ?? "Rizwan Mehmood";

  if (!tenantId || !userId || !roleRaw) return null;

  if (!ALL_ROLES.includes(roleRaw as UserRole)) return null;
  const role = roleRaw as UserRole;

  return { userId, tenantId, role, name };
}

export function requireRoles(auth: AuthContext, allowed: UserRole[]) {
  if (!allowed.includes(auth.role) && auth.role !== UserRole.ADMIN) {
    return jsonFail("Forbidden: insufficient role", 403);
  }
  return null;
}

export async function withAuth(
  request: Request,
  allowed: UserRole[],
  handler: (auth: AuthContext) => Promise<Response>
): Promise<Response> {
  const auth = await getAuthContext(request);
  if (!auth) return jsonFail("Unauthorized", 401);
  const denied = requireRoles(auth, allowed);
  if (denied) return denied;
  return handler(auth);
}
