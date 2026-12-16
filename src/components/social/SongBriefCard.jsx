import { BookOpen } from "lucide-react";

export default function SongBriefCard({ brief }) {
  if (!brief?.theme) return null;
  const chips = [brief.emotion, ...(brief.tone_words || [])].filter(Boolean);
  return (
    <div className="bg-muted/20 border border-border/40 rounded-xl p-4 space-y-2">
      <div className="flex items-center gap-2">
        <BookOpen className="w-4 h-4 text-primary" />
        <p className="text-xs font-semibold uppercase tracking-wider">O čem skladba je</p>
      </div>
      <p className="text-sm leading-relaxed">{brief.theme}</p>
      {brief.story && <p className="text-xs text-muted-foreground leading-relaxed">{brief.story}</p>}
      {chips.length > 0 && (
        <div className="flex flex-wrap gap-1.5 pt-1">
          {chips.map((word, i) => (
            <span key={i} className="text-[10px] px-2 py-0.5 rounded-full bg-primary/10 text-primary">{word}</span>
          ))}
        </div>
      )}
      {(brief.key_lines?.length > 0 || brief.visual_motifs?.length > 0) && (
        <div className="space-y-1 pt-1">
          {brief.key_lines?.length > 0 && (
            <p className="text-[11px] text-muted-foreground">Verše: „{brief.key_lines[0]}“</p>
          )}
          {brief.best_part && (
            <p className="text-[11px] text-muted-foreground">Nejlepší místo: {brief.best_part}</p>
          )}
          {brief.mood && (
            <p className="text-[11px] text-muted-foreground">Nálada: {brief.mood}</p>
          )}
          {brief.visual_motifs?.length > 0 && (
            <p className="text-[11px] text-muted-foreground">Motivy: {brief.visual_motifs.join(" · ")}</p>
          )}
        </div>
      )}
    </div>
  );
}