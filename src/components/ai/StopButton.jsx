import { Square } from "lucide-react";
import { cn } from "@/lib/utils";

export default function StopButton({ onStop, compact = false }) {
  if (compact) {
    return (
      <button
        onClick={onStop}
        className="h-8 w-8 shrink-0 rounded-md border border-border/50 bg-card/40 hover:bg-destructive/15 hover:border-destructive/40 hover:text-destructive flex items-center justify-center transition-colors"
        title="Zastavit generování"
      >
        <Square className="w-3 h-3" fill="currentColor" />
      </button>
    );
  }
  return (
    <button
      onClick={onStop}
      className={cn(
        "h-10 w-10 shrink-0 rounded-xl border border-border/50 bg-card/40",
        "hover:bg-destructive/15 hover:border-destructive/40 hover:text-destructive",
        "flex items-center justify-center transition-colors"
      )}
      title="Zastavit generování"
    >
      <Square className="w-3.5 h-3.5" fill="currentColor" />
    </button>
  );
}