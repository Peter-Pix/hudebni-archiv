import { useState, useEffect } from "react";
import { Sparkles, Loader2, Check, X } from "lucide-react";
import { getUIPrefs } from "@/config/uiPrefs";
import { Button } from "@/components/ui/button";
import { base44 } from "@/api/base44Client";
import { rateLyrics } from "@/lib/agents/ratingAgent";
import { getScoreColor } from "@/lib/statusConfig";
import { cn } from "@/lib/utils";
import TrackStatusBadge from "@/components/TrackStatusBadge";

const BREAKDOWN_LABELS = {
  rhymes: "Rýmy",
  rhythm: "Rytmus",
  imagery: "Obraznost",
  hooks: "Hooky"
};

export default function LyricsRatingPanel({ track, onUpdated }) {
  const [loading, setLoading] = useState(false);
  const [showBreakdown, setShowBreakdown] = useState(getUIPrefs().showScoreBreakdown);

  useEffect(() => {
    const h = () => setShowBreakdown(getUIPrefs().showScoreBreakdown);
    window.addEventListener("ui_prefs_changed", h);
    return () => window.removeEventListener("ui_prefs_changed", h);
  }, []);

  let stored = null;
  try { stored = track.lyrics_notes ? JSON.parse(track.lyrics_notes) : null; } catch { stored = null; }

  const score = track.lyrics_score;

  async function runRating() {
    if (!track.lyrics) return;
    setLoading(true);
    const result = await rateLyrics(track.lyrics, track.title);
    await base44.entities.Track.update(track.id, {
      lyrics_score: result.score,
      lyrics_status: result.status,
      lyrics_notes: JSON.stringify(result)
    });
    setLoading(false);
    onUpdated?.();
  }

  return (
    <div className="bg-card/40 border border-border/50 rounded-xl p-5 space-y-4">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-3">
          <h3 className="text-base font-medium">Hodnocení textu</h3>
          <TrackStatusBadge status={track.lyrics_status || "draft"} kind="lyrics" />
        </div>
        <Button size="sm" onClick={runRating} disabled={loading || !track.lyrics} className="gap-1.5">
          {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
          {score != null ? "Ohodnotit znovu" : "Ohodnotit text"}
        </Button>
      </div>

      {!track.lyrics && (
        <p className="text-xs text-muted-foreground">Nejdřív přidejte text písně.</p>
      )}

      {score != null && stored && (
        <div className="grid grid-cols-1 sm:grid-cols-[auto_1fr] gap-5 pt-2">
          {/* Score circle */}
          <div className="flex flex-col items-center gap-2">
            <div className={cn(
              "w-24 h-24 rounded-full border-4 flex items-center justify-center",
              getScoreColor(score)
            )}>
              <span className="text-3xl font-bold tabular-nums">{score}</span>
            </div>
            <span className="text-[10px] uppercase tracking-wider text-muted-foreground">/ 100</span>
          </div>

          {/* Breakdown */}
          {showBreakdown && <div className="space-y-2 flex-1 min-w-0">
            {Object.entries(stored.breakdown || {}).map(([k, v]) => (
              <div key={k}>
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="text-muted-foreground">{BREAKDOWN_LABELS[k] || k}</span>
                  <span className="tabular-nums text-foreground/70">{v}/25</span>
                </div>
                <div className="h-1.5 bg-muted/30 rounded-full overflow-hidden">
                  <div className="h-full bg-primary/60" style={{ width: `${(v / 25) * 100}%` }} />
                </div>
              </div>
            ))}
          </div>}
        </div>
      )}

      {stored && (stored.strengths?.length > 0 || stored.weaknesses?.length > 0 || stored.next_steps?.length > 0) && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-border/30">
          {stored.strengths?.length > 0 && (
            <div>
              <p className="text-[10px] uppercase tracking-wider text-muted-foreground mb-2">Silné stránky</p>
              <ul className="space-y-1.5">
                {stored.strengths.map((s, i) => (
                  <li key={i} className="flex items-start gap-2 text-xs">
                    <Check className="w-3 h-3 text-emerald-400 mt-0.5 shrink-0" />
                    <span>{s}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {stored.weaknesses?.length > 0 && (
            <div>
              <p className="text-[10px] uppercase tracking-wider text-muted-foreground mb-2">Slabiny</p>
              <ul className="space-y-1.5">
                {stored.weaknesses.map((w, i) => (
                  <li key={i} className="flex items-start gap-2 text-xs">
                    <X className="w-3 h-3 text-red-400 mt-0.5 shrink-0" />
                    <span>{w}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {stored.next_steps?.length > 0 && (
            <div className="sm:col-span-2">
              <p className="text-[10px] uppercase tracking-wider text-muted-foreground mb-2">Další kroky</p>
              <ul className="space-y-1 text-xs text-foreground/80">
                {stored.next_steps.map((n, i) => <li key={i} className="border-l-2 border-primary/40 pl-2.5">{n}</li>)}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}