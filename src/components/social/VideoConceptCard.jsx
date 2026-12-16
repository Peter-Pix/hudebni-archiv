import { Film, Zap } from "lucide-react";

export default function VideoConceptCard({ concept }) {
  if (!concept) return null;
  return (
    <div className="bg-card/40 border border-border/50 rounded-xl p-4 space-y-3">
      <div className="flex items-center gap-2 pb-2 border-b border-border/30">
        <Film className="w-4 h-4 text-primary" />
        <p className="text-xs font-semibold uppercase tracking-wider">Video Koncept</p>
      </div>

      {concept.concept && (
        <p className="text-sm text-foreground/80 italic">"{concept.concept}"</p>
      )}

      {(concept.scenes || []).length > 0 && (
        <div className="space-y-2">
          {concept.scenes.map((s, i) => (
            <div key={i} className="flex gap-3 p-2.5 rounded-lg bg-muted/20 border border-border/20">
              <div className="shrink-0 w-12 text-center">
                <p className="text-[10px] text-muted-foreground uppercase">Záběr</p>
                <p className="text-xs font-mono font-bold">{s.seconds}</p>
              </div>
              <div className="flex-1 min-w-0 text-xs space-y-1">
                {s.visual && <p><span className="text-muted-foreground">Vizuál:</span> {s.visual}</p>}
                {s.text_overlay && <p><span className="text-muted-foreground">Text:</span> "{s.text_overlay}"</p>}
                {s.audio && <p><span className="text-muted-foreground">Audio:</span> {s.audio}</p>}
              </div>
            </div>
          ))}
        </div>
      )}

      {concept.hook_moment && (
        <div className="flex items-start gap-2 p-2.5 rounded-lg bg-primary/10 border border-primary/20">
          <Zap className="w-3.5 h-3.5 text-primary mt-0.5 shrink-0" />
          <div className="text-xs">
            <span className="text-muted-foreground">Hook moment:</span> {concept.hook_moment}
          </div>
        </div>
      )}

      {concept.setup && (
        <p className="text-xs"><span className="text-muted-foreground">Příprava:</span> {concept.setup}</p>
      )}

      {concept.shoot_time && (
        <p className="text-xs"><span className="text-muted-foreground">Natáčení:</span> {concept.shoot_time}</p>
      )}

      {concept.vibe && (
        <p className="text-xs text-muted-foreground border-l-2 border-border/50 pl-2.5">
          Vibe: {concept.vibe}
        </p>
      )}

      {concept.why_it_works && (
        <p className="text-xs text-muted-foreground">{concept.why_it_works}</p>
      )}
    </div>
  );
}