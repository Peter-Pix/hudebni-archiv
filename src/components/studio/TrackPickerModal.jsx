import { useState, useEffect } from "react";
import { Search, Loader2, Inbox } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

const LYRICS_DOT = {
  draft: "bg-muted-foreground/40",
  in_progress: "bg-amber-400",
  needs_work: "bg-red-400",
  good: "bg-teal-400",
  done: "bg-emerald-400",
};

function lineCount(text) {
  if (!text) return 0;
  return text.split("\n").filter(l => l.trim()).length;
}

export default function TrackPickerModal({ open, onClose, onPick, currentTrackId }) {
  const [tracks, setTracks] = useState([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");

  useEffect(() => {
    if (!open) return;
    let active = true;
    setLoading(true);
    setSearch("");
    (async () => {
      try {
        const all = await base44.entities.Track.list("-updated_date");
        if (!active) return;
        setTracks(all);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, [open]);

  const q = search.trim().toLowerCase();
  const filtered = q
    ? tracks.filter(t =>
        t.title?.toLowerCase().includes(q) ||
        (t.genre || []).some(g => g.toLowerCase().includes(q))
      )
    : tracks;

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Načíst z katalogu</DialogTitle>
          <DialogDescription>Vyber skladbu, jejíž text chceš upravovat.</DialogDescription>
        </DialogHeader>

        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground/60" />
          <Input
            placeholder="Hledat skladbu…"
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="pl-9 h-9"
            autoFocus
          />
        </div>

        <div className="max-h-[50vh] overflow-y-auto -mx-1 px-1 space-y-0.5">
          {loading && (
            <div className="flex items-center justify-center py-10">
              <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
            </div>
          )}
          {!loading && filtered.length === 0 && (
            <div className="text-center py-10 text-muted-foreground">
              <Inbox className="w-8 h-8 mx-auto mb-2 opacity-30" />
              <p className="text-sm">{search ? "Žádné výsledky" : "Katalog je prázdný"}</p>
            </div>
          )}
          {!loading && filtered.map(t => {
            const isCurrent = t.id === currentTrackId;
            const lines = lineCount(t.lyrics);
            return (
              <button
                key={t.id}
                onClick={() => onPick(t)}
                className={cn(
                  "w-full flex items-center gap-3 px-2.5 py-2 rounded-lg text-left transition-colors",
                  isCurrent ? "bg-primary/10 ring-1 ring-primary/30" : "hover:bg-muted/40"
                )}
              >
                <span className={cn("w-2 h-2 rounded-full shrink-0", LYRICS_DOT[t.lyrics_status] || LYRICS_DOT.draft)} />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate flex items-center gap-1.5">
                    {t.title}
                    {isCurrent && <span className="text-[10px] text-primary font-normal">· aktuální</span>}
                  </p>
                  <p className="text-[11px] text-muted-foreground truncate">
                    {(t.genre || []).join(", ") || "bez žánru"}
                  </p>
                </div>
                <span className="text-[10px] text-muted-foreground shrink-0 tabular-nums">
                  {lines > 0 ? `${lines} ř.` : "bez textu"}
                </span>
              </button>
            );
          })}
        </div>
      </DialogContent>
    </Dialog>
  );
}