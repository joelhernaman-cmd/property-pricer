"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import type { UserRole } from "@/types/user";

type TopNavLinksProps = {
  role: UserRole;
};

type NavItem = {
  href: string;
  label: string;
};

const PLAYER_NAV_ITEMS: NavItem[] = [
  { href: "/", label: "Home" },
  { href: "/leaderboard", label: "Leaderboard" },
  { href: "/profile", label: "Profile" },
  { href: "/rules", label: "Rules" },
];

const ADMIN_NAV_ITEMS: NavItem[] = [
  { href: "/admin", label: "Admin" },
  { href: "/admin/properties", label: "Properties" },
];

function isActivePath(pathname: string, href: string) {
  if (href === "/") {
    return pathname === "/";
  }

  return pathname === href || pathname.startsWith(`${href}/`);
}

export function TopNavLinks({ role }: TopNavLinksProps) {
  const pathname = usePathname();
  const navItems =
    role === "admin"
      ? [...PLAYER_NAV_ITEMS, ...ADMIN_NAV_ITEMS]
      : PLAYER_NAV_ITEMS;

  return (
    <nav className="-mx-1 mt-4 flex gap-2 overflow-x-auto px-1 pb-1 sm:mt-0 sm:justify-center">
      {navItems.map((item) => {
        const active = isActivePath(pathname, item.href);

        return (
          <Link
            aria-current={active ? "page" : undefined}
            className={cn(
              "focus-ring shrink-0 rounded-full border px-3 py-2 text-xs font-medium tracking-[0.18em] uppercase transition sm:text-[11px]",
              active
                ? "border-sky-300/35 bg-sky-300/12 text-sky-100"
                : "border-white/8 bg-white/4 text-slate-400 hover:border-white/15 hover:bg-white/8 hover:text-slate-200",
            )}
            href={item.href}
            key={item.href}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
