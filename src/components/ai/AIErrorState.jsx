import { AlertCircle, RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";

export default function AIErrorState({ message, onRetry, compact = false }) {
  return (
    <div className={cn(
      "rounded-lg border border-destructive/30 bg-destructive/10 px-2.5 py-2 flex items-start gap-2",
      compact ? "text-[11px]" : "text-xs"
    )}>
      <AlertCircle className="w-3.5 h-3.5 text-destructive shrink-0 mt-0.5" />
      <div className="flex-1 min-w-0">
        <p className="text-destructive/90 break-words">{message || "Něco se nepovedlo."}</p>
        {onRetry && (
          <button
            onClick={onRetry}
            className="mt-1 inline-flex items-center gap-1 text-destructive hover:text-destructive/80 font-medium"
          >
            <RotateCcw className="w-3 h-3" />
            Zkusit znovu
          </button>
        )}
      </div>
    </div>
  );
}