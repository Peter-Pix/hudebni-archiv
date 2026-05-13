import { Sparkles, PenLine, Megaphone, CalendarClock, AlignLeft, ListChecks } from "lucide-react";

const ACTIONS = [
  { icon: ListChecks, label: "Zhodnoť poslední text", prompt: "Mrkni na můj poslední rozpracovaný text a řekni co s ním." },
  { icon: Sparkles, label: "Navrhni punchline", prompt: "Vymysli mi punchline ve stylu Willy Tea." },
  { icon: PenLine, label: "Uprav jednu řádku", prompt: "Pomoz mi přepsat jednu řádku — která ti přijde nejhorší v posledním tracku?" },
  { icon: AlignLeft, label: "Přeformátuj text", prompt: "Vezmi poslední text a navrhni jak ho čistěji rozdělit na sloky a refrén." },
  { icon: Megaphone, label: "Marketing post", prompt: "Vymysli krátký TikTok hook pro nejnovější track." },
  { icon: CalendarClock, label: "Naplánuj release", prompt: "Pojďme naplánovat další kroky pro nejbližší release." },
];

export default function QuickActions({ onAction }) {
  return (
    <div className="grid grid-cols-1 gap-1">
      {ACTIONS.map(a => {
        const Icon = a.icon;
        return (
          <button
            key={a.label}
            onClick={() => onAction(a.prompt)}
            className="flex items-center gap-2 px-2 py-1.5 rounded-md text-left text-xs text-foreground/80 hover:text-foreground hover:bg-card/60 transition-colors group"
          >
            <Icon className="w-3.5 h-3.5 text-primary/70 group-hover:text-primary shrink-0" />
            <span className="truncate">{a.label}</span>
          </button>
        );
      })}
    </div>
  );
}