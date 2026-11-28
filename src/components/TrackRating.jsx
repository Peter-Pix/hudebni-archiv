import { useState } from "react";
import { base44 } from "@/api/base44Client";
import { cn } from "@/lib/utils";

function ratingColor(r) {
  if (!r) return "text-muted-foreground/40 border-border/30";
  if (r <= 4) return "text-red-400 border-red-400/40 bg-red-400/10";
  if (r <= 6) return "text-amber-400 border-amber-400/40 bg-amber-400/10";
  if (r <= 8) return "text-emerald-400 border-emerald-400/40 bg-emerald-400/10";
  return "text-primary border-primary/40 bg-primary/10";
}

export default function TrackRating({ trackId, value, onChange, size = "sm" }) {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  async function setRating(r) {
    setSaving(true);
    const newVal = value === r ? null : r;
    await base44.entities.Track.update(trackId, { rating: newVal });
    onChange?.(newVal);
    setSaving(false);
    setOpen(false);
  }

  return (
    <div className="relative inline-flex">
      <button
        onClick={e => { e.preventDefault(); e.stopPropagation(); setOpen(v => !v); }}
        title={value ? `Hodnocení: ${value}/10` : "Ohodnotit"}
        className={cn(
          "rounded-full border font-semibold tabular-nums transition-all",
          size === "sm" ? "text-[10px] w-5 h-5" : "text-xs w-6 h-6",
          "flex items-center justify-center",
          ratingColor(value),
          !value && "opacity-100 md:opacity-0 md:group-hover:opacity-100"
        )}
      >
        {value || "·"}
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="absolute right-0 bottom-7 z-50 bg-card border border-border/50 rounded-xl shadow-xl p-2 flex gap-1">
            {[1,2,3,4,5,6,7,8,9,10].map(n => (
              <button
                key={n}
                disabled={saving}
                onClick={e => { e.preventDefault(); e.stopPropagation(); setRating(n); }}
                className={cn(
                  "w-7 h-7 rounded-lg text-xs font-semibold transition-all hover:scale-110",
                  value === n
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted/60 text-muted-foreground hover:bg-muted hover:text-foreground"
                )}
              >
                {n}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}