import { Disc3, Music, Share2, Inbox } from "lucide-react";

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
        const Icon = item.type === "album" ? Disc3 : item.type === "post" ? Share2 : Music;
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
                  {item.type === "album" ? "Album" : item.type === "post" ? `Post · ${item.data.platform || ""}` : item.data.track_status || "track"}
                </p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}