import { Suspense } from "react";
import Link from "next/link";
import AccountButton from "@/components/auth/AccountButton";
import NavLinks, { NavLinksStatic } from "@/components/NavLinks";
import ThemeToggle from "@/components/ThemeToggle";

export default function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-bg/85 backdrop-blur-md">
      <div className="page-wrap flex flex-wrap items-center justify-between gap-x-8 gap-y-3 py-3">
        {/* Top-left mark always returns to the main page */}
        <Link href="/" className="font-display text-xl tracking-wide text-fg">
          no-dice<span className="text-rubric">·</span>rpg
        </Link>

        <div className="order-3 w-full sm:order-2 sm:w-auto sm:flex-1 sm:px-4">
          <nav aria-label="Main">
            <Suspense fallback={<NavLinksStatic />}>
              <NavLinks />
            </Suspense>
          </nav>
        </div>

        <div className="order-2 flex items-center gap-3 sm:order-3">
          <AccountButton />
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
