import { Check, RotateCw, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function VariantPicker({ title, variants, onApply, onRetry, onDiscard, loading }) {
  if (!variants || variants.length === 0) return null;

  return (
    <div className="space-y-2 bg-card/40 border border-border/30 rounded-lg p-2.5">
      {title && (
        <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">{title}</p>
      )}
      <div className="space-y-2">
        {variants.map((v, i) => (
          <div key={i} className="bg-background/60 border border-border/30 rounded-md p-2">
            <pre className="text-[11px] font-mono whitespace-pre-wrap leading-relaxed text-foreground/90 mb-2">
              {v}
            </pre>
            <div className="flex items-center gap-1.5">
              <Button
                size="sm"
                onClick={() => onApply(v)}
                disabled={loading}
                className="h-6 text-[10px] gap-1 px-2"
              >
                <Check className="w-3 h-3" />
                Použít
              </Button>
              <span className="text-[10px] text-muted-foreground/60">varianta {i + 1}</span>
            </div>
          </div>
        ))}
      </div>
      <div className="flex items-center gap-2 pt-1">
        {onRetry && (
          <Button
            size="sm"
            variant="outline"
            onClick={onRetry}
            disabled={loading}
            className={cn("h-6 text-[10px] gap-1 px-2")}
          >
            <RotateCw className="w-3 h-3" />
            Zkusit jinak
          </Button>
        )}
        {onDiscard && (
          <Button
            size="sm"
            variant="ghost"
            onClick={onDiscard}
            disabled={loading}
            className="h-6 text-[10px] gap-1 px-2 text-muted-foreground"
          >
            <X className="w-3 h-3" />
            Zahodit
          </Button>
        )}
      </div>
    </div>
  );
}