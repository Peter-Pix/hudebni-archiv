import { Music, Disc, X } from "lucide-react";

export default function AttachmentChips({ attachments, onRemove }) {
  if (!attachments || attachments.length === 0) return null;

  return (
    <div className="flex flex-wrap gap-1.5 mb-2">
      {attachments.map(a => {
        const Icon = a.kind === "album" ? Disc : Music;
        return (
          <span
            key={`${a.kind}-${a.id}`}
            className="inline-flex items-center gap-1 pl-2 pr-1 py-0.5 rounded-full bg-primary/10 border border-primary/30 text-[11px] text-foreground/90"
          >
            <Icon className="w-2.5 h-2.5 text-primary" />
            <span className="max-w-[160px] truncate">{a.title}</span>
            <button
              onClick={() => onRemove(a)}
              className="ml-0.5 w-3.5 h-3.5 rounded-full hover:bg-destructive/20 text-muted-foreground hover:text-destructive flex items-center justify-center"
            >
              <X className="w-2.5 h-2.5" />
            </button>
          </span>
        );
      })}
    </div>
  );
}