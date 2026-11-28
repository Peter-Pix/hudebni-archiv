import { Disc3, Music, Share2 } from "lucide-react";
import { cn } from "@/lib/utils";

const STYLES = {
  album: "bg-rose-500/20 text-rose-200 border-rose-500/30",
  released: "bg-teal-500/20 text-teal-200 border-teal-500/30",
  planned: "bg-amber-500/20 text-amber-200 border-amber-500/30",
  in_progress: "bg-muted/60 text-muted-foreground border-border/40",
  post: "bg-violet-500/15 text-violet-800 border-violet-500/40",
};

export default function CalendarPill({ item, onDragStart, onClick }) {
  const Icon = item.type === "album" ? Disc3 : item.type === "post" ? Share2 : Music;
  const variant = item.type === "album"
    ? "album"
    : item.type === "post"
      ? "post"
      : item.data.track_status === "released"
        ? "released"
        : item.data.track_status === "done"
          ? "planned"
          : "in_progress";

  return (
    <button
      draggable
      onDragStart={(e) => onDragStart(e, item)}
      onClick={(e) => { e.stopPropagation(); onClick?.(item); }}
      className={cn(
        "w-full flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] border truncate cursor-grab active:cursor-grabbing transition-colors hover:brightness-125",
        STYLES[variant]
      )}
      title={item.title}
    >
      <Icon className="w-2.5 h-2.5 shrink-0" />
      <span className="truncate">{item.title}</span>
    </button>
  );
}