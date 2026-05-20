import bcrypt from "bcryptjs";

import { prisma } from "@/lib/db";
import { isDemoModeEnabled } from "@/lib/env";
import {
  applyPermissionOverrides,
  getPermissionsForRoles,
  isPermissionCode,
  normalizePermissions,
  normalizeRoles,
  type AppRole,
  type PermissionCode
} from "@/lib/rbac";
import { demoUsers } from "@/server/demo-data";

type AuthUserPayload = {
  id: string;
  name: string;
  email: string;
  roles: AppRole[];
  permissions: PermissionCode[];
  contractorId?: string | null;
};

const userAccessInclude = {
  roles: {
    include: {
      role: {
        include: {
          permissions: {
            include: {
              permission: true
            }
          }
        }
      }
    }
  },
  permissions: {
    include: {
      permission: true
    }
  },
  contractorProfile: true
} as const;

async function findUserByEmailWithAccess(email: string) {
  return prisma.user.findUnique({
    where: { email },
    include: userAccessInclude
  });
}

async function findUserByIdWithAccess(id: string) {
  return prisma.user.findUnique({
    where: { id },
    include: userAccessInclude
  });
}

type DatabaseUserWithAccess = NonNullable<Awaited<ReturnType<typeof findUserByIdWithAccess>>>;

export async function authenticateUser(email: string, password: string): Promise<AuthUserPayload | null> {
  if (isDemoModeEnabled()) {
    const demoUser = demoUsers.find((user) => user.email === email);

    if (!demoUser || demoUser.password !== password) {
      return null;
    }

    return {
      id: demoUser.id,
      name: demoUser.name,
      email: demoUser.email,
      roles: demoUser.roles,
      permissions: getPermissionsForRoles(demoUser.roles),
      contractorId: demoUser.contractorId ?? null
    };
  }

  const user = await findUserByEmailWithAccess(email);

  if (!user?.passwordHash) {
    return null;
  }

  const passwordMatches = await bcrypt.compare(password, user.passwordHash);

  if (!passwordMatches) {
    return null;
  }

  return toAuthUserPayload(user);
}

export async function getAccessContextForUserId(userId: string): Promise<AuthUserPayload | null> {
  if (isDemoModeEnabled()) {
    const demoUser = demoUsers.find((user) => user.id === userId);

    if (!demoUser) {
      return null;
    }

    return {
      id: demoUser.id,
      name: demoUser.name,
      email: demoUser.email,
      roles: demoUser.roles,
      permissions: getPermissionsForRoles(demoUser.roles),
      contractorId: demoUser.contractorId ?? null
    };
  }

  const user = await findUserByIdWithAccess(userId);

  if (!user) {
    return null;
  }

  return toAuthUserPayload(user);
}

function toAuthUserPayload(user: DatabaseUserWithAccess): AuthUserPayload {
  const roles = normalizeRoles(user.roles.map((entry) => entry.role.code));
  const rolePermissions = normalizePermissions(
    user.roles.flatMap((entry) =>
      entry.role.permissions.map((rolePermission) => rolePermission.permission.code)
    )
  );

  const directPermissionOverrides = user.permissions
    .map((entry) => ({
      code: entry.permission.code,
      granted: entry.granted
    }))
    .filter((entry): entry is { code: PermissionCode; granted: boolean } => isPermissionCode(entry.code));

  const permissions = applyPermissionOverrides(rolePermissions, directPermissionOverrides);

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    roles,
    permissions,
    contractorId: user.contractorProfile?.id ?? null
  };
}
