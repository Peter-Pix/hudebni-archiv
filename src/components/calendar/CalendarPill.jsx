import { Disc3, Music, Share2, Flag, Megaphone } from "lucide-react";
import { cn } from "@/lib/utils";

const STYLES = {
  album: "bg-rose-500/20 text-rose-200 border-rose-500/30",
  released: "bg-teal-500/20 text-teal-200 border-teal-500/30",
  planned: "bg-amber-500/20 text-amber-200 border-amber-500/30",
  in_progress: "bg-muted/60 text-muted-foreground border-border/40",
  post: "bg-violet-500/15 text-violet-800 border-violet-500/40",
  milestone: "bg-sky-500/15 text-sky-800 border-sky-500/40",
  campaign: "bg-orange-500/15 text-orange-800 border-orange-500/40",
};

const ICONS = {
  album: Disc3,
  post: Share2,
  milestone: Flag,
  campaign: Megaphone,
  track: Music,
};

function getVariant(item) {
  if (item.type === "album") return "album";
  if (item.type === "post") return "post";
  if (item.type === "milestone") return "milestone";
  if (item.type === "campaign") return "campaign";
  if (item.data.track_status === "released") return "released";
  if (item.data.track_status === "done") return "planned";
  return "in_progress";
}

export default function CalendarPill({ item, onDragStart, onClick }) {
  const Icon = ICONS[item.type] || Music;

  return (
    <button
      draggable
      onDragStart={(e) => onDragStart(e, item)}
      onClick={(e) => { e.stopPropagation(); onClick?.(item); }}
      className={cn(
        "w-full flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] border truncate cursor-grab active:cursor-grabbing transition-colors hover:brightness-125",
        STYLES[getVariant(item)]
      )}
      title={item.title}
    >
      <Icon className="w-2.5 h-2.5 shrink-0" />
      <span className="truncate">{item.title}</span>
    </button>
  );
}