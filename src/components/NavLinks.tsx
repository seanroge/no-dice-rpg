"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { navItems } from "@/config/site";

function isActive(pathname: string | null, href: string) {
  if (!pathname) return false;
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

/** Plain links with no active state — used as the Suspense fallback during prerender. */
export function NavLinksStatic() {
  return <NavList pathname={null} />;
}

export default function NavLinks() {
  return <NavList pathname={usePathname()} />;
}

function NavList({ pathname }: { pathname: string | null }) {
  return (
    <ul className="flex flex-wrap gap-x-6 gap-y-2 font-caps text-sm tracking-[0.12em]">
      {navItems.map(({ href, label }) => {
        const active = isActive(pathname, href);
        return (
          <li key={href}>
            <Link
              href={href}
              aria-current={active ? "page" : undefined}
              className={`relative pb-1 transition-colors hover:text-accent ${
                active
                  ? "text-accent after:absolute after:inset-x-0 after:-bottom-0.5 after:h-px after:bg-accent"
                  : "text-muted"
              }`}
            >
              {label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
