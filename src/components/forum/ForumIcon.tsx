import {
  BookCheck,
  CircleHelp,
  Coffee,
  DoorOpen,
  Eye,
  Flame,
  Hammer,
  Map as MapIcon,
  MessagesSquare,
  Palette,
  ScrollText,
  Skull,
  Sparkles,
  Scale,
  Star,
  Swords,
  TrendingUp,
  Users,
  type LucideIcon,
} from "lucide-react";

/** Icons for sections (by id), boards (by "section/board" id), and the discover lists. */
const ICONS: Record<string, LucideIcon> = {
  games: Swords,
  workshop: Hammer,
  general: MessagesSquare,
  "games/open-games": DoorOpen,
  "games/full-games": Users,
  "games/quests": ScrollText,
  "games/completed": BookCheck,
  "workshop/modules": MapIcon,
  "workshop/custom-content": Sparkles,
  "workshop/custom-rules": Scale,
  "workshop/monsters-and-sheets": Skull,
  "general/chat": MessagesSquare,
  "general/questions": CircleHelp,
  "general/art": Palette,
  "general/off-topic": Coffee,
  viewed: Eye,
  popular: Flame,
  rated: Star,
  rising: TrendingUp,
};

/** A plain icon for a section, board, or list. Falls back to a speech bubble. */
export function ForumIcon({ id, className = "h-5 w-5" }: { id: string; className?: string }) {
  const Icon = ICONS[id] ?? MessagesSquare;
  return <Icon className={className} aria-hidden strokeWidth={1.6} />;
}

/** The icon inside a gold diamond, matching the site's ornaments. */
export function ForumEmblem({ id, size = "lg" }: { id: string; size?: "lg" | "sm" }) {
  const box = size === "lg" ? "h-14 w-14" : "h-10 w-10";
  const icon = size === "lg" ? "h-6 w-6" : "h-[1.1rem] w-[1.1rem]";
  return (
    <span className={`relative grid shrink-0 place-items-center text-accent ${box}`} aria-hidden>
      <span className="forum-emblem absolute inset-[14%] rotate-45 transition-colors" />
      <ForumIcon id={id} className={`relative ${icon}`} />
    </span>
  );
}

/** Small gold corner marks, as on the site's panels. Place inside a `relative` box. */
export function Corners() {
  const c = "forum-corner pointer-events-none absolute h-3 w-3";
  return (
    <>
      <span className={`${c} left-1.5 top-1.5 border-l border-t`} aria-hidden />
      <span className={`${c} right-1.5 top-1.5 border-r border-t`} aria-hidden />
      <span className={`${c} bottom-1.5 left-1.5 border-b border-l`} aria-hidden />
      <span className={`${c} bottom-1.5 right-1.5 border-b border-r`} aria-hidden />
    </>
  );
}
