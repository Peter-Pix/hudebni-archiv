import { Undo2 } from "lucide-react";
import { cn } from "@/lib/utils";

export default function UndoButton({ onUndo, lastLabel, disabled, compact = false }) {
  const title = disabled
    ? "Není co vrátit"
    : lastLabel
      ? `Zpět: ${lastLabel}`
      : "Zpět";

  if (compact) {
    return (
      <button
        onClick={onUndo}
        disabled={disabled}
        title={title}
        className={cn(
          "h-8 px-2 rounded-md border border-border/40 bg-card/40 flex items-center gap-1.5 text-[11px] transition-colors",
          disabled
            ? "opacity-40 cursor-not-allowed"
            : "hover:bg-card hover:border-primary/40 text-muted-foreground hover:text-foreground"
        )}
      >
        <Undo2 className="w-3.5 h-3.5" />
        <span className="hidden sm:inline">Zpět</span>
      </button>
    );
  }

  return (
    <button
      onClick={onUndo}
      disabled={disabled}
      title={title}
      className={cn(
        "h-9 px-3 rounded-lg border border-border/40 bg-card/40 flex items-center gap-2 text-xs transition-colors",
        disabled
          ? "opacity-40 cursor-not-allowed"
          : "hover:bg-card hover:border-primary/40 text-muted-foreground hover:text-foreground"
      )}
    >
      <Undo2 className="w-3.5 h-3.5" />
      Zpět {lastLabel && !disabled && <span className="text-muted-foreground/70 truncate max-w-[10rem]">: {lastLabel}</span>}
    </button>
  );
}