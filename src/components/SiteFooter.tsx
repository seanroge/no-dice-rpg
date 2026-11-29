import Link from "next/link";
import Ornament from "@/components/Ornament";
import { footerLinks } from "@/config/site";

export default function SiteFooter() {
  return (
    <footer className="border-t border-border/70 py-8 text-center">
      <Ornament className="mb-4 opacity-60" />
      <nav aria-label="Footer" className="flex flex-wrap items-center justify-center gap-x-3 gap-y-2 font-caps text-xs tracking-[0.2em] text-muted">
        <span>© 2026 no-dice-rpg</span>
        {footerLinks.map((l) => (
          <span key={l.href} className="flex items-center gap-x-3">
            <span aria-hidden>·</span>
            <Link href={l.href} className="transition hover:text-accent">{l.label}</Link>
          </span>
        ))}
      </nav>
    </footer>
  );
}
