import { useMemo } from "react";
import { Disc3, Music, AlertTriangle } from "lucide-react";
import TrackStatusBadge from "@/components/TrackStatusBadge";
import { cn } from "@/lib/utils";

const STATUS_GROUPS = [
  { key: "released", label: "Vydáno" },
  { key: "done",     label: "Hotové" },
  { key: "in_progress", label: "Ve výrobě" },
  { key: "recording", label: "Nahrávání" },
  { key: "mixing", label: "Mixing" },
  { key: "idea", label: "Nápady" }
];

export default function CatalogPanel({ tracks, albums, onPickTrack, onPickAlbum }) {
  const stats = useMemo(() => {
    const done = tracks.filter(t => t.track_status === "done" || t.track_status === "released").length;
    const released = tracks.filter(t => t.track_status === "released").length;
    const scored = tracks.filter(t => typeof t.lyrics_score === "number");
    const avg = scored.length > 0 ? Math.round(scored.reduce((s, t) => s + t.lyrics_score, 0) / scored.length) : 0;
    return {
      total: tracks.length,
      donePct: tracks.length ? Math.round((done / tracks.length) * 100) : 0,
      releasedPct: tracks.length ? Math.round((released / tracks.length) * 100) : 0,
      avg
    };
  }, [tracks]);

  const grouped = useMemo(() => {
    const out = {};
    STATUS_GROUPS.forEach(g => {
      out[g.key] = tracks.filter(t => (t.track_status || "idea") === g.key);
    });
    return out;
  }, [tracks]);

  const unfinished = tracks.filter(t =>
    ["draft", "needs_work", "in_progress"].includes(t.lyrics_status || "draft")
    && t.track_status !== "released"
  );

  return (
    <div className="h-full overflow-y-auto p-4 space-y-5">
      {/* Stats row */}
      <div className="grid grid-cols-2 gap-2">
        <Stat label="Tracky" value={stats.total} />
        <Stat label="% Hotových" value={`${stats.donePct}%`} />
        <Stat label="% Vydaných" value={`${stats.releasedPct}%`} />
        <Stat label="Ø skóre" value={stats.avg || "—"} />
      </div>

      {/* Unfinished — highlighted */}
      {unfinished.length > 0 && (
        <section>
          <div className="flex items-center gap-2 mb-2">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
            <h3 className="text-xs uppercase tracking-wider font-medium text-amber-300">Nedokončené ({unfinished.length})</h3>
          </div>
          <div className="space-y-1.5">
            {unfinished.slice(0, 6).map(t => (
              <TrackRow key={t.id} track={t} onClick={() => onPickTrack(t)} amber />
            ))}
          </div>
        </section>
      )}

      {/* Albums */}
      {albums.length > 0 && (
        <section>
          <h3 className="text-xs uppercase tracking-wider font-medium text-muted-foreground mb-2">Alba</h3>
          <div className="space-y-1.5">
            {albums.map(a => (
              <button
                key={a.id}
                onClick={() => onPickAlbum(a)}
                className="w-full flex items-center gap-2.5 p-2 rounded-lg bg-card/40 border border-border/50 hover:border-border text-left"
              >
                <Disc3 className="w-3.5 h-3.5 text-primary shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-medium truncate">{a.title}</p>
                  <p className="text-[10px] text-muted-foreground">{a.release_date || "bez data"}</p>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Tracks grouped by status */}
      <section className="space-y-3">
        <h3 className="text-xs uppercase tracking-wider font-medium text-muted-foreground">Tracky podle stavu</h3>
        {STATUS_GROUPS.map(g => {
          const list = grouped[g.key];
          if (!list || list.length === 0) return null;
          return (
            <div key={g.key}>
              <div className="flex items-center justify-between mb-1.5">
                <p className="text-[10px] uppercase tracking-wider text-muted-foreground">{g.label}</p>
                <span className="text-[10px] text-muted-foreground">{list.length}</span>
              </div>
              <div className="space-y-1">
                {list.slice(0, 3).map(t => <TrackRow key={t.id} track={t} onClick={() => onPickTrack(t)} />)}
              </div>
            </div>
          );
        })}
      </section>
    </div>
  );
}

function Stat({ label, value }) {
  return (
    <div className="bg-card/40 border border-border/50 rounded-lg p-2.5">
      <p className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</p>
      <p className="text-base font-medium tabular-nums mt-0.5">{value}</p>
    </div>
  );
}

function TrackRow({ track, onClick, amber }) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "w-full flex items-center gap-2 p-2 rounded-lg border text-left transition-colors",
        amber
          ? "bg-amber-500/5 border-amber-500/20 hover:bg-amber-500/10"
          : "bg-card/30 border-border/40 hover:border-border"
      )}
    >
      <Music className="w-3 h-3 text-muted-foreground shrink-0" />
      <span className="text-xs flex-1 min-w-0 truncate">{track.title}</span>
      {track.lyrics_score != null && (
        <span className="text-[10px] text-muted-foreground tabular-nums shrink-0">{track.lyrics_score}</span>
      )}
      <TrackStatusBadge status={track.lyrics_status || "draft"} kind="lyrics" />
    </button>
  );
}