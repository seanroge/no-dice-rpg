import type { MentionNodeAttrs } from "@tiptap/extension-mention";
import type { SuggestionOptions, SuggestionProps } from "@tiptap/suggestion";

export type MentionUser = { id: string; label: string };

/** "@" suggestions: a small dropdown of matching members, driven by the keyboard or mouse. */
export function mentionSuggestion(getUsers: () => MentionUser[]): Omit<SuggestionOptions<MentionUser, MentionNodeAttrs>, "editor"> {
  return {
    char: "@",
    items: ({ query }) => {
      const q = query.toLowerCase();
      return getUsers()
        .filter((u) => u.label.toLowerCase().includes(q))
        .sort((a, b) => Number(!a.label.toLowerCase().startsWith(q)) - Number(!b.label.toLowerCase().startsWith(q)) || a.label.localeCompare(b.label))
        .slice(0, 8);
    },
    command: ({ editor, range, props }) => {
      editor.chain().focus().insertContentAt(range, [{ type: "mention", attrs: props }, { type: "text", text: " " }]).run();
    },
    render: () => {
      let el: HTMLDivElement | null = null;
      let props: SuggestionProps<MentionUser, MentionNodeAttrs> | null = null;
      let index = 0;

      const draw = () => {
        if (!el || !props) return;
        el.replaceChildren();
        if (!props.items.length) {
          const p = document.createElement("p");
          p.className = "px-3 py-2 text-sm text-muted";
          p.textContent = "No member with that name.";
          el.append(p);
        }
        props.items.forEach((u, i) => {
          const b = document.createElement("button");
          b.type = "button";
          b.className = `block w-full px-3 py-1.5 text-left text-sm ${i === index ? "bg-accent text-accent-fg" : "text-fg hover:bg-surface-2"}`;
          b.textContent = `@${u.label}`;
          b.onmousedown = (e) => e.preventDefault();
          b.onclick = () => props!.command({ id: u.id, label: u.label });
          el!.append(b);
        });
        const r = props.clientRect?.();
        if (r) {
          el.style.left = `${Math.min(r.left, window.innerWidth - 240)}px`;
          el.style.top = `${r.bottom + 6}px`;
        }
      };

      return {
        onStart: (p) => {
          props = p;
          index = 0;
          el = document.createElement("div");
          el.className = "fixed z-[80] w-56 border border-border bg-surface py-1 shadow-2xl shadow-black/40";
          el.setAttribute("role", "listbox");
          document.body.append(el);
          draw();
        },
        onUpdate: (p) => {
          props = p;
          index = Math.min(index, Math.max(0, p.items.length - 1));
          draw();
        },
        onKeyDown: ({ event }) => {
          if (!props) return false;
          if (event.key === "ArrowDown") return (index = (index + 1) % Math.max(1, props.items.length)), draw(), true;
          if (event.key === "ArrowUp") return (index = (index - 1 + props.items.length) % Math.max(1, props.items.length)), draw(), true;
          if (event.key === "Enter" || event.key === "Tab") {
            const u = props.items[index];
            if (u) props.command({ id: u.id, label: u.label });
            return true;
          }
          if (event.key === "Escape") {
            el?.remove();
            el = null;
            return true;
          }
          return false;
        },
        onExit: () => {
          el?.remove();
          el = null;
          props = null;
        },
      };
    },
  };
}
