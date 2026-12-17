import { cookies } from "next/headers";
import { jwtVerify } from "jose";
import { prisma } from "@/lib/prisma";

const SECRET = new TextEncoder().encode(process.env.JWT_SECRET || 'v3ry_s3cur3_s3cr3t');

export async function verifyAdminToken(token: string | undefined) {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, SECRET);
    if (payload.mfaVerified !== true || !payload.sub) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

export async function requirePermission(permissionId: string) {
  const cookieStore = await cookies();
  const token = cookieStore.get("adminToken")?.value;
  const payload = await verifyAdminToken(token);
  if (!payload || !payload.sub) return false;

  try {
    // Fetch real-time permissions from DB in case token is stale or user was revoked
    const dbUser = await prisma.user.findUnique({ where: { id: parseInt(payload.sub as string, 10) } });
    if (!dbUser) return false;

    // Overview is accessible to all MFA-verified logged-in admins
    if (permissionId === 'overview') return true;

    if (dbUser.role === 'SUPERADMIN') return true;
    
    let perms: string[] = [];
    const rawPerms = (dbUser as any).permissions;
    if (typeof rawPerms === 'string') {
      try { perms = JSON.parse(rawPerms); } catch (e) {}
    } else if (Array.isArray(rawPerms)) {
      perms = rawPerms as string[];
    }
    
    return perms.includes(permissionId);
  } catch(e) {
    return false;
  }
}

export async function checkIsSuperAdmin() {
  const cookieStore = await cookies();
  const token = cookieStore.get("adminToken")?.value;
  const payload = await verifyAdminToken(token);
  if (!payload || !payload.sub) return false;

  try {
    const dbUser = await prisma.user.findUnique({ where: { id: parseInt(payload.sub as string, 10) } });
    if (!dbUser) return false;

    return dbUser.role === 'SUPERADMIN';
  } catch(e) {
    return false;
  }
}
