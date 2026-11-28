import { Sparkles, Check, RefreshCw, X, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function VerseSuggestion({ suggestion, onAccept, onRegenerate, onDismiss, loading }) {
  return (
    <div className="rounded-xl border border-primary/30 bg-primary/5 px-3 py-2.5 animate-in fade-in slide-in-from-top-1 duration-150">
      <div className="flex items-start gap-2">
        <Sparkles className="w-3.5 h-3.5 text-primary mt-0.5 shrink-0" />
        <div className="flex-1 min-w-0">
          <p className="text-[10px] uppercase tracking-wider text-primary/70 mb-1">Návrh pokračování</p>
          <p className="text-sm font-mono italic text-muted-foreground whitespace-pre-wrap">{suggestion}</p>
        </div>
      </div>
      <div className="flex items-center gap-1.5 mt-2.5 pl-5 flex-wrap">
        <Button size="sm" onClick={onAccept} className="h-7 text-xs gap-1.5">
          <Check className="w-3 h-3" /> Přijmout
          <kbd className="ml-1 hidden sm:inline text-[9px] px-1 rounded bg-primary-foreground/20">Tab</kbd>
        </Button>
        <Button size="sm" variant="ghost" onClick={onRegenerate} disabled={loading} className="h-7 text-xs gap-1.5">
          {loading ? <Loader2 className="w-3 h-3 animate-spin" /> : <RefreshCw className="w-3 h-3" />} Jiný
        </Button>
        <Button size="sm" variant="ghost" onClick={onDismiss} className="h-7 text-xs gap-1.5 text-muted-foreground">
          <X className="w-3 h-3" /> Zahodit
        </Button>
      </div>
    </div>
  );
}