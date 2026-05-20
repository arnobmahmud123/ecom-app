"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { platformNavigation } from "@/lib/navigation";
import { hasAccess, type AppRole, type PermissionCode } from "@/lib/rbac";
import { cn } from "@/lib/utils";

export function SidebarNav({
  permissions,
  roles
}: {
  permissions: PermissionCode[];
  roles: AppRole[];
}) {
  const activePath = usePathname();
  const items = platformNavigation.filter((item) =>
    hasAccess(
      {
        roles,
        permissions
      },
      item.requirement
    )
  );

  return (
    <nav className="space-y-2">
      {items.map((item) => {
        const isActive = activePath === item.href || activePath.startsWith(`${item.href}/`);

        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "flex items-center rounded-xl px-3 py-2 text-sm font-medium transition",
              isActive ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground"
            )}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
