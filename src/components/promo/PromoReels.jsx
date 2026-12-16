import { CalendarPlus } from "lucide-react";
import CopyButton from "./CopyButton";

const FORMAT_LABELS = { reel: "Reel", tiktok: "TikTok", story: "Story" };

function reelText(reel) {
  const lines = [reel.title, reel.concept];
  if (reel.hook) lines.push(`Hook: ${reel.hook}`);
  if (reel.prepare) lines.push(`Příprava: ${reel.prepare}`);
  if (reel.shoot_time) lines.push(`Natáčení: ${reel.shoot_time}`);
  (reel.scenes || []).forEach((scene) => {
    lines.push(
      [scene.seconds, scene.visual, scene.text_overlay ? `text: ${scene.text_overlay}` : "", scene.audio ? `audio: ${scene.audio}` : ""]
        .filter(Boolean)
        .join(" | ")
    );
  });
  if (reel.sound_moment) lines.push(`Zvuk: ${reel.sound_moment}`);
  if (reel.why_it_works) lines.push(`Proč to funguje: ${reel.why_it_works}`);
  if (reel.cta) lines.push(`Výzva: ${reel.cta}`);
  return lines.filter(Boolean).join("\n");
}

export default function PromoReels({ reels, onSchedule }) {
  if (!Array.isArray(reels) || reels.length === 0) return null;
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Nápady na Reels a TikToky</p>
        <span className="text-[10px] text-muted-foreground/70">jeden záběr · telefon · bez techniky</span>
      </div>
      {reels.map((reel, i) => (
        <div key={i} className="bg-card border border-border/40 rounded-xl p-3 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full bg-primary/15 text-primary">
              {FORMAT_LABELS[reel.format] || "Reel"}
            </span>
            <CopyButton text={reelText(reel)} />
          </div>

          {reel.title && <p className="text-sm font-semibold leading-snug">{reel.title}</p>}
          {reel.concept && <p className="text-xs text-foreground/70 leading-relaxed">{reel.concept}</p>}

          {(reel.prepare || reel.shoot_time) && (
            <div className="flex flex-wrap gap-1.5">
              {reel.prepare && (
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-muted/60 text-muted-foreground">
                  Příprava: {reel.prepare}
                </span>
              )}
              {reel.shoot_time && (
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-muted/60 text-muted-foreground">
                  {reel.shoot_time}
                </span>
              )}
            </div>
          )}

          {reel.hook && (
            <p className="text-xs leading-snug">
              <span className="text-muted-foreground">Hook: </span>
              <span className="text-primary">„{reel.hook}“</span>
            </p>
          )}

          {(reel.scenes || []).length > 0 && (
            <div className="space-y-1.5 pt-1">
              {reel.scenes.map((scene, si) => (
                <div key={si} className="flex gap-2 text-[11px] leading-snug">
                  <span className="shrink-0 w-11 text-muted-foreground tabular-nums">{scene.seconds || ""}</span>
                  <div className="min-w-0 space-y-0.5">
                    {scene.visual && <p className="text-foreground/80">{scene.visual}</p>}
                    {scene.text_overlay && <p className="text-primary/90">„{scene.text_overlay}“</p>}
                    {scene.audio && <p className="text-muted-foreground">{scene.audio}</p>}
                  </div>
                </div>
              ))}
            </div>
          )}

          {(onSchedule || reel.sound_moment || reel.cta) && (
            <div className="pt-2 border-t border-border/30 flex items-end justify-between gap-2">
              <div className="space-y-1 min-w-0">
                {reel.sound_moment && <p className="text-[11px] text-muted-foreground">Zvuk: {reel.sound_moment}</p>}
                {reel.why_it_works && <p className="text-[11px] text-muted-foreground">Proč to funguje: {reel.why_it_works}</p>}
                {reel.cta && <p className="text-[11px] text-muted-foreground">Výzva: {reel.cta}</p>}
              </div>
              {onSchedule && (
                <button
                  type="button"
                  onClick={() => onSchedule(reel)}
                  className="text-[11px] text-primary hover:underline flex items-center gap-1 shrink-0"
                >
                  <CalendarPlus className="w-3 h-3" /> Naplánovat
                </button>
              )}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}