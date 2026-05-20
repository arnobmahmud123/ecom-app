import type { AccessRequirement } from "@/lib/rbac";

export type NavItem = {
  href: string;
  label: string;
  requirement: AccessRequirement;
};

export const platformNavigation: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", requirement: { allPermissions: ["dashboard.view"] } },
  { href: "/work-orders", label: "Work Orders", requirement: { allPermissions: ["work-orders.view"] } },
  { href: "/clients", label: "Clients", requirement: { allPermissions: ["clients.view"] } },
  { href: "/contractors", label: "Contractors", requirement: { allPermissions: ["contractors.view"] } },
  { href: "/bids", label: "Bids", requirement: { allPermissions: ["bids.manage"] } },
  { href: "/qc", label: "QC", requirement: { allPermissions: ["qc.review"] } },
  { href: "/accounting", label: "Accounting", requirement: { allPermissions: ["accounting.view"] } },
  { href: "/notifications", label: "Notifications", requirement: { allPermissions: ["notifications.view"] } },
  { href: "/audit-logs", label: "Audit Logs", requirement: { allPermissions: ["audit.view"] } },
  { href: "/settings/users", label: "Users", requirement: { allPermissions: ["users.manage"] } },
  { href: "/settings/roles", label: "Roles", requirement: { allPermissions: ["roles.manage"] } }
];
