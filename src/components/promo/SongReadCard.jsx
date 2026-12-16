import { BookOpen } from "lucide-react";

export default function SongReadCard({ read }) {
  if (!read?.theme) return null;
  const chips = [read.emotion, read.mood].filter(Boolean);
  return (
    <div className="bg-primary/5 border border-primary/20 rounded-xl p-4 space-y-2">
      <div className="flex items-center gap-2">
        <BookOpen className="w-4 h-4 text-primary" />
        <p className="text-xs font-semibold uppercase tracking-wider">Jak AI čte tuhle skladbu</p>
      </div>
      <p className="text-sm leading-relaxed">{read.theme}</p>
      {chips.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {chips.map((word, i) => (
            <span key={i} className="text-[10px] px-2 py-0.5 rounded-full bg-primary/10 text-primary">{word}</span>
          ))}
        </div>
      )}
      {read.best_lines?.length > 0 && (
        <p className="text-[11px] text-muted-foreground leading-relaxed">
          Nejsilnější verše: „{read.best_lines.join("“ · „")}“
        </p>
      )}
      {read.best_moment && (
        <p className="text-[11px] text-muted-foreground">Zvuk na pozadí: {read.best_moment}</p>
      )}
      {read.promo_angle && (
        <p className="text-xs text-foreground/70 leading-relaxed border-l-2 border-primary/30 pl-2.5">{read.promo_angle}</p>
      )}
    </div>
  );
}