import { useState, useMemo } from "react";
import { Search, Music, Disc, X, Check } from "lucide-react";
import { cn } from "@/lib/utils";

export default function AttachmentPicker({ tracks, albums, attached, onToggle, onClose }) {
  const [tab, setTab] = useState("tracks");
  const [query, setQuery] = useState("");

  const filteredTracks = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return tracks.slice(0, 50);
    return tracks.filter(t => t.title?.toLowerCase().includes(q)).slice(0, 50);
  }, [tracks, query]);

  const filteredAlbums = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return albums;
    return albums.filter(a => a.title?.toLowerCase().includes(q));
  }, [albums, query]);

  const isAttached = (kind, id) => attached.some(a => a.kind === kind && a.id === id);

  return (
    <div className="absolute bottom-full left-0 mb-2 w-[320px] bg-card border border-border/60 rounded-xl shadow-2xl flex flex-col overflow-hidden z-30">
      <div className="flex items-center justify-between px-3 py-2 border-b border-border/40">
        <span className="text-xs font-medium">Připojit kontext</span>
        <button onClick={onClose} className="text-muted-foreground hover:text-foreground p-0.5">
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="flex border-b border-border/40">
        <TabBtn active={tab === "tracks"} onClick={() => setTab("tracks")} icon={Music} label={`Skladby (${tracks.length})`} />
        <TabBtn active={tab === "albums"} onClick={() => setTab("albums")} icon={Disc} label={`Alba (${albums.length})`} />
      </div>

      <div className="px-2.5 py-2 border-b border-border/30">
        <div className="relative">
          <Search className="absolute left-2 top-1/2 -translate-y-1/2 w-3 h-3 text-muted-foreground" />
          <input
            autoFocus
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Hledat..."
            className="w-full h-7 pl-7 pr-2 bg-background/60 border border-border/40 rounded text-xs focus:outline-none focus:border-primary/40"
          />
        </div>
      </div>

      <div className="max-h-[280px] overflow-y-auto py-1">
        {tab === "tracks" && filteredTracks.map(t => (
          <Row
            key={t.id}
            title={t.title}
            subtitle={t.track_status || "—"}
            attached={isAttached("track", t.id)}
            onClick={() => onToggle({ kind: "track", id: t.id, title: t.title })}
          />
        ))}
        {tab === "albums" && filteredAlbums.map(a => (
          <Row
            key={a.id}
            title={a.title}
            subtitle={a.release_date || "neplánováno"}
            attached={isAttached("album", a.id)}
            onClick={() => onToggle({ kind: "album", id: a.id, title: a.title })}
          />
        ))}
        {((tab === "tracks" && filteredTracks.length === 0) || (tab === "albums" && filteredAlbums.length === 0)) && (
          <p className="text-[11px] text-muted-foreground/60 italic px-3 py-4 text-center">Nic nenalezeno</p>
        )}
      </div>
    </div>
  );
}

function TabBtn({ active, onClick, icon: Icon, label }) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "flex-1 flex items-center justify-center gap-1.5 px-2 py-1.5 text-[11px] transition-colors border-b-2",
        active
          ? "border-primary text-foreground"
          : "border-transparent text-muted-foreground hover:text-foreground"
      )}
    >
      <Icon className="w-3 h-3" />
      {label}
    </button>
  );
}

function Row({ title, subtitle, attached, onClick }) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "w-full flex items-center gap-2 px-3 py-1.5 text-left hover:bg-muted/30 transition-colors",
        attached && "bg-primary/5"
      )}
    >
      <div className={cn(
        "w-4 h-4 rounded border flex items-center justify-center shrink-0",
        attached ? "border-primary bg-primary text-primary-foreground" : "border-border/50"
      )}>
        {attached && <Check className="w-2.5 h-2.5" />}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-xs truncate">{title}</p>
        <p className="text-[10px] text-muted-foreground truncate">{subtitle}</p>
      </div>
    </button>
  );
}