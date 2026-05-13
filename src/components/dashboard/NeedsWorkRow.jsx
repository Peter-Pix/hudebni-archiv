import { Link } from "react-router-dom";
import { Music, AlertTriangle } from "lucide-react";
import TrackStatusBadge from "@/components/TrackStatusBadge";
import { getScoreColor } from "@/lib/statusConfig";
import { cn } from "@/lib/utils";

export default function NeedsWorkRow({ tracks }) {
  const needs = tracks
    .filter(t => ["draft", "needs_work", "in_progress"].includes(t.lyrics_status || "draft") && t.track_status !== "released")
    .slice(0, 10);

  if (needs.length === 0) return null;

  return (
    <section>
      <div className="flex items-center gap-2 mb-3">
        <AlertTriangle className="w-4 h-4 text-amber-400" />
        <h2 className="text-sm font-medium uppercase tracking-wider text-amber-300">Potřebuje práci ({needs.length})</h2>
      </div>
      <div className="flex gap-2 overflow-x-auto pb-2 -mx-2 px-2">
        {needs.map(t => (
          <Link
            key={t.id}
            to={`/track/${t.id}`}
            className="shrink-0 w-52 bg-card/40 border border-amber-500/20 hover:border-amber-500/40 rounded-xl p-3 transition-colors"
          >
            <div className="flex items-center gap-2 mb-2">
              <div className="w-8 h-8 rounded-md overflow-hidden bg-muted flex items-center justify-center shrink-0">
                {t.cover_image
                  ? <img src={t.cover_image} alt="" className="w-full h-full object-cover" />
                  : <Music className="w-3.5 h-3.5 text-muted-foreground" />
                }
              </div>
              <p className="text-sm font-medium truncate flex-1">{t.title}</p>
            </div>
            <div className="flex items-center justify-between gap-2">
              <TrackStatusBadge status={t.lyrics_status || "draft"} kind="lyrics" />
              {t.lyrics_score != null && (
                <span className={cn("text-[10px] font-bold tabular-nums px-1.5 py-0.5 rounded border", getScoreColor(t.lyrics_score))}>
                  {t.lyrics_score}
                </span>
              )}
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}