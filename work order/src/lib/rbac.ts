export const roleCatalog = {
  OWNER: {
    code: "OWNER",
    name: "Owner",
    description: "Full access to platform operations, financials, and administration."
  },
  CEO: {
    code: "CEO",
    name: "CEO",
    description: "Executive oversight with operational and financial visibility."
  },
  MD: {
    code: "MD",
    name: "Managing Director",
    description: "Operational leadership across intake, fulfillment, and quality."
  },
  ACCOUNTANT: {
    code: "ACCOUNTANT",
    name: "Accountant",
    description: "Billing, payout, and profitability operations."
  },
  COORDINATOR: {
    code: "COORDINATOR",
    name: "Coordinator",
    description: "Contractor dispatch, reassignment, and routing control."
  },
  IMPORTER: {
    code: "IMPORTER",
    name: "Importer",
    description: "Work order intake and import operations."
  },
  PROCESSOR: {
    code: "PROCESSOR",
    name: "Processor",
    description: "Categorization, review, QC, and client submission prep."
  },
  CLIENT_MCS: {
    code: "CLIENT_MCS",
    name: "Client MCS",
    description: "Client-facing order visibility and communication."
  },
  CONTRACTOR: {
    code: "CONTRACTOR",
    name: "Contractor",
    description: "External field vendor access through the contractor portal."
  }
} as const;

export type AppRole = keyof typeof roleCatalog;
export const roles = Object.keys(roleCatalog) as AppRole[];

type PermissionDefinition = {
  name: string;
  description: string;
  category: string;
  roles: AppRole[];
};

export const permissionCatalog = {
  "dashboard.view": {
    name: "View internal dashboards",
    description: "Access internal operational and executive dashboards.",
    category: "dashboard",
    roles: ["OWNER", "CEO", "MD", "ACCOUNTANT", "COORDINATOR", "IMPORTER", "PROCESSOR", "CLIENT_MCS"]
  },
  "users.manage": {
    name: "Manage users",
    description: "Create, update, and assign internal users and contractor-linked users.",
    category: "admin",
    roles: ["OWNER", "CEO", "MD"]
  },
  "roles.manage": {
    name: "Manage roles",
    description: "Administer roles, permission assignments, and direct permission overrides.",
    category: "admin",
    roles: ["OWNER", "CEO"]
  },
  "clients.view": {
    name: "View clients",
    description: "View client portfolios and client-specific business rules.",
    category: "clients",
    roles: ["OWNER", "CEO", "MD", "COORDINATOR", "IMPORTER", "PROCESSOR", "CLIENT_MCS"]
  },
  "clients.manage": {
    name: "Manage clients",
    description: "Create and maintain client records and rule sets.",
    category: "clients",
    roles: ["OWNER", "CEO", "MD", "COORDINATOR"]
  },
  "contractors.view": {
    name: "View contractors",
    description: "Review contractor profiles, scores, coverage, and compliance status.",
    category: "contractors",
    roles: ["OWNER", "CEO", "MD", "COORDINATOR", "PROCESSOR"]
  },
  "contractors.manage": {
    name: "Manage contractors",
    description: "Create, onboard, update, and suspend contractors.",
    category: "contractors",
    roles: ["OWNER", "CEO", "MD", "COORDINATOR"]
  },
  "work-orders.view": {
    name: "View internal work orders",
    description: "Access the internal work order queue and detail screens.",
    category: "work-orders",
    roles: ["OWNER", "CEO", "MD", "ACCOUNTANT", "COORDINATOR", "IMPORTER", "PROCESSOR", "CLIENT_MCS"]
  },
  "work-orders.create": {
    name: "Create work orders",
    description: "Create or import new work orders.",
    category: "work-orders",
    roles: ["OWNER", "CEO", "MD", "IMPORTER", "PROCESSOR"]
  },
  "work-orders.update": {
    name: "Update work orders",
    description: "Edit work order metadata, statuses, and processor details.",
    category: "work-orders",
    roles: ["OWNER", "CEO", "MD", "COORDINATOR", "PROCESSOR"]
  },
  "work-orders.assign": {
    name: "Assign work orders",
    description: "Assign and reassign contractors to work orders.",
    category: "work-orders",
    roles: ["OWNER", "CEO", "MD", "COORDINATOR"]
  },
  "notes.manage": {
    name: "Manage notes",
    description: "Create and review internal, client-facing, and contractor-facing notes.",
    category: "work-orders",
    roles: ["OWNER", "CEO", "MD", "COORDINATOR", "IMPORTER", "PROCESSOR", "CLIENT_MCS", "CONTRACTOR"]
  },
  "tasks.manage": {
    name: "Manage work order tasks",
    description: "Create, assign, and update work-order tasks inside the central case file.",
    category: "work-orders",
    roles: ["OWNER", "CEO", "MD", "COORDINATOR", "IMPORTER", "PROCESSOR"]
  },
  "attachments.manage": {
    name: "Manage attachments",
    description: "Upload and maintain files attached to work orders and notes.",
    category: "files",
    roles: ["OWNER", "CEO", "MD", "COORDINATOR", "IMPORTER", "PROCESSOR", "CLIENT_MCS", "CONTRACTOR"]
  },
  "photos.manage": {
    name: "Manage photos",
    description: "Upload and review work order photo packages.",
    category: "files",
    roles: ["OWNER", "CEO", "MD", "COORDINATOR", "PROCESSOR", "CONTRACTOR"]
  },
  "bids.manage": {
    name: "Manage bids",
    description: "Submit, review, approve, and reject bids and rebids.",
    category: "bids",
    roles: ["OWNER", "CEO", "MD", "COORDINATOR", "PROCESSOR", "CLIENT_MCS", "CONTRACTOR"]
  },
  "qc.review": {
    name: "Review QC",
    description: "Review field submissions and record QC outcomes.",
    category: "qc",
    roles: ["OWNER", "CEO", "MD", "PROCESSOR"]
  },
  "client-sync.view": {
    name: "View client sync logs",
    description: "Review export attempts, client responses, and submission history.",
    category: "client-sync",
    roles: ["OWNER", "CEO", "MD", "PROCESSOR", "CLIENT_MCS"]
  },
  "property-history.view": {
    name: "View property history",
    description: "Review prior work orders and property-level historical activity.",
    category: "work-orders",
    roles: ["OWNER", "CEO", "MD", "COORDINATOR", "PROCESSOR", "CLIENT_MCS"]
  },
  "accounting.view": {
    name: "View accounting",
    description: "View billing, payout, and profitability data.",
    category: "accounting",
    roles: ["OWNER", "CEO", "MD", "ACCOUNTANT"]
  },
  "accounting.manage": {
    name: "Manage accounting",
    description: "Create invoices, approve payouts, and manage accounting records.",
    category: "accounting",
    roles: ["OWNER", "CEO", "MD", "ACCOUNTANT"]
  },
  "audit.view": {
    name: "View audit logs",
    description: "Access entity-level audit and operational event history.",
    category: "audit",
    roles: ["OWNER", "CEO", "MD"]
  },
  "notifications.view": {
    name: "View notifications",
    description: "Review user notifications and workflow alerts.",
    category: "notifications",
    roles: ["OWNER", "CEO", "MD", "ACCOUNTANT", "COORDINATOR", "IMPORTER", "PROCESSOR", "CLIENT_MCS"]
  },
  "portal.access": {
    name: "Access contractor portal",
    description: "Enter the external contractor portal.",
    category: "portal",
    roles: ["CONTRACTOR"]
  },
  "portal.dashboard.view": {
    name: "View contractor portal dashboard",
    description: "View contractor portal overview and assigned workload.",
    category: "portal",
    roles: ["CONTRACTOR"]
  },
  "portal.work-orders.view": {
    name: "View contractor work orders",
    description: "View assigned contractor work orders in the external portal.",
    category: "portal",
    roles: ["CONTRACTOR"]
  },
  "portal.work-orders.transition": {
    name: "Transition contractor work orders",
    description: "Accept, start, and submit assigned contractor work orders.",
    category: "portal",
    roles: ["CONTRACTOR"]
  },
  "portal.photos.manage": {
    name: "Manage contractor portal photos",
    description: "Upload and review assigned work order photos in the contractor portal.",
    category: "portal",
    roles: ["CONTRACTOR"]
  },
  "portal.profile.view": {
    name: "View contractor portal profile",
    description: "Review contractor profile, coverage, and compliance information.",
    category: "portal",
    roles: ["CONTRACTOR"]
  }
} satisfies Record<string, PermissionDefinition>;

export type PermissionCode = keyof typeof permissionCatalog;

export type AccessContext = {
  roles: readonly string[];
  permissions: readonly string[];
};

export type AccessRequirement = {
  anyRoles?: readonly AppRole[];
  allRoles?: readonly AppRole[];
  anyPermissions?: readonly PermissionCode[];
  allPermissions?: readonly PermissionCode[];
};

export type RouteAccessPolicy = {
  pattern: string;
  match: "exact" | "prefix";
  requirement: AccessRequirement;
};

export const routeAccessPolicies: RouteAccessPolicy[] = [
  { pattern: "/settings/roles", match: "exact", requirement: { allPermissions: ["roles.manage"] } },
  { pattern: "/settings/users", match: "exact", requirement: { allPermissions: ["users.manage"] } },
  { pattern: "/dashboard", match: "prefix", requirement: { allPermissions: ["dashboard.view"] } },
  { pattern: "/clients", match: "prefix", requirement: { allPermissions: ["clients.view"] } },
  { pattern: "/contractors", match: "prefix", requirement: { allPermissions: ["contractors.view"] } },
  { pattern: "/work-orders", match: "prefix", requirement: { allPermissions: ["work-orders.view"] } },
  { pattern: "/bids", match: "prefix", requirement: { allPermissions: ["bids.manage"] } },
  { pattern: "/qc", match: "prefix", requirement: { allPermissions: ["qc.review"] } },
  { pattern: "/accounting", match: "prefix", requirement: { allPermissions: ["accounting.view"] } },
  { pattern: "/notifications", match: "prefix", requirement: { allPermissions: ["notifications.view"] } },
  { pattern: "/audit-logs", match: "prefix", requirement: { allPermissions: ["audit.view"] } },
  { pattern: "/portal/work-orders", match: "prefix", requirement: { allPermissions: ["portal.work-orders.view"] } },
  { pattern: "/portal/photos", match: "prefix", requirement: { allPermissions: ["portal.photos.manage"] } },
  { pattern: "/portal/profile", match: "prefix", requirement: { allPermissions: ["portal.profile.view"] } },
  { pattern: "/portal", match: "prefix", requirement: { allPermissions: ["portal.access", "portal.dashboard.view"] } }
];

const defaultRouteOrder = [
  "/dashboard",
  "/work-orders",
  "/clients",
  "/contractors",
  "/bids",
  "/qc",
  "/accounting",
  "/notifications",
  "/audit-logs",
  "/settings/users",
  "/settings/roles",
  "/portal"
] as const;

export function getPermissionsForRoles(activeRoles: readonly AppRole[]) {
  return Object.entries(permissionCatalog)
    .filter(([, definition]) => definition.roles.some((role) => activeRoles.includes(role)))
    .map(([code]) => code as PermissionCode);
}

export function getRoleDisplayName(role: AppRole) {
  return roleCatalog[role].name;
}

export function isAppRole(value: string): value is AppRole {
  return value in roleCatalog;
}

export function isPermissionCode(value: string): value is PermissionCode {
  return value in permissionCatalog;
}

export function normalizeRoles(values: readonly string[]) {
  return Array.from(new Set(values.filter(isAppRole))) as AppRole[];
}

export function normalizePermissions(values: readonly string[]) {
  return Array.from(new Set(values.filter(isPermissionCode))) as PermissionCode[];
}

export function applyPermissionOverrides(
  basePermissions: readonly PermissionCode[],
  overrides: readonly { code: PermissionCode; granted: boolean }[]
) {
  const effective = new Set(basePermissions);

  for (const override of overrides) {
    if (override.granted) {
      effective.add(override.code);
      continue;
    }

    effective.delete(override.code);
  }

  return Array.from(effective) as PermissionCode[];
}

export function hasRole(activeRoles: readonly string[], role: AppRole) {
  return activeRoles.includes(role);
}

export function hasAnyRole(activeRoles: readonly string[], requiredRoles: readonly AppRole[]) {
  return requiredRoles.some((role) => hasRole(activeRoles, role));
}

export function hasAllRoles(activeRoles: readonly string[], requiredRoles: readonly AppRole[]) {
  return requiredRoles.every((role) => hasRole(activeRoles, role));
}

export function hasPermission(activePermissions: readonly string[], permission: PermissionCode) {
  return activePermissions.includes(permission);
}

export function hasAnyPermission(activePermissions: readonly string[], requiredPermissions: readonly PermissionCode[]) {
  return requiredPermissions.some((permission) => hasPermission(activePermissions, permission));
}

export function hasAllPermissions(activePermissions: readonly string[], requiredPermissions: readonly PermissionCode[]) {
  return requiredPermissions.every((permission) => hasPermission(activePermissions, permission));
}

export function hasAccess(accessContext: AccessContext, requirement: AccessRequirement) {
  if (requirement.anyRoles && !hasAnyRole(accessContext.roles, requirement.anyRoles)) {
    return false;
  }

  if (requirement.allRoles && !hasAllRoles(accessContext.roles, requirement.allRoles)) {
    return false;
  }

  if (requirement.anyPermissions && !hasAnyPermission(accessContext.permissions, requirement.anyPermissions)) {
    return false;
  }

  if (requirement.allPermissions && !hasAllPermissions(accessContext.permissions, requirement.allPermissions)) {
    return false;
  }

  return true;
}

export function getRouteAccessPolicy(pathname: string) {
  return routeAccessPolicies
    .filter((policy) => matchesRoutePolicy(pathname, policy))
    .sort((left, right) => right.pattern.length - left.pattern.length)[0] ?? null;
}

export function canAccessPath(accessContext: AccessContext, pathname: string) {
  const policy = getRouteAccessPolicy(pathname);

  if (!policy) {
    return true;
  }

  return hasAccess(accessContext, policy.requirement);
}

export function getDefaultAuthorizedPath(accessContext: AccessContext) {
  return (
    defaultRouteOrder.find((pathname) => canAccessPath(accessContext, pathname)) ??
    "/sign-in"
  );
}

function matchesRoutePolicy(pathname: string, policy: RouteAccessPolicy) {
  if (policy.match === "exact") {
    return pathname === policy.pattern;
  }

  return pathname === policy.pattern || pathname.startsWith(`${policy.pattern}/`);
}
