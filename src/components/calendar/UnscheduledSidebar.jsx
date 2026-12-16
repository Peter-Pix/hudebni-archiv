import { Disc3, Music, Share2, Flag, Megaphone, Inbox } from "lucide-react";

const ICONS = {
  album: Disc3,
  post: Share2,
  milestone: Flag,
  campaign: Megaphone,
  track: Music,
};

function subtitle(item) {
  if (item.type === "album") return "Album";
  if (item.type === "post") return `Post · ${item.data.platform || ""}`;
  if (item.type === "milestone") return `Milník · ${item.data.category || "jiné"}`;
  if (item.type === "campaign") return "Kampaň";
  return item.data.track_status || "track";
}

export default function UnscheduledSidebar({ items, onDragStart }) {
  if (items.length === 0) {
    return (
      <div className="text-center py-8">
        <Inbox className="w-6 h-6 mx-auto text-muted-foreground/40 mb-2" />
        <p className="text-xs text-muted-foreground">Vše naplánováno</p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {items.map(item => {
        const Icon = ICONS[item.type] || Music;
        return (
          <div
            key={`${item.type}-${item.data.id}`}
            draggable
            onDragStart={(e) => onDragStart(e, item)}
            className="bg-card/60 border border-border/40 rounded-lg p-2.5 cursor-grab active:cursor-grabbing hover:border-primary/40 transition-colors"
          >
            <div className="flex items-start gap-2">
              <Icon className="w-3.5 h-3.5 text-muted-foreground mt-0.5 shrink-0" />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium truncate">{item.title}</p>
                <p className="text-[10px] text-muted-foreground uppercase tracking-wider mt-0.5">
                  {subtitle(item)}
                </p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}