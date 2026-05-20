import { UserRole } from "@prisma/client";

const adminRoles: UserRole[] = [UserRole.ADMIN, UserRole.PHARMACIST, UserRole.STAFF];

export function canAccessAdmin(role?: UserRole | null) {
  if (!role) return false;
  return adminRoles.includes(role);
}

export function canEditInventory(role?: UserRole | null) {
  if (!role) return false;
  const inventoryRoles: UserRole[] = [UserRole.ADMIN, UserRole.PHARMACIST];
  return inventoryRoles.includes(role);
}

export function isCustomer(role?: UserRole | null) {
  return role === UserRole.CUSTOMER;
}
