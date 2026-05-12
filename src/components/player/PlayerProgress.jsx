import { useRef, useState, useCallback } from "react";
import { formatDuration } from "@/lib/formatters";
import { cn } from "@/lib/utils";

/**
 * Interactive seek bar with hover preview and buffered indicator.
 */
export default function PlayerProgress({
  currentTime, duration, buffered, onSeek, showTimes = true, compact = false,
}) {
  const ref = useRef(null);
  const [hover, setHover] = useState(null); // 0..1

  const progress = duration > 0 ? (currentTime / duration) : 0;
  const buf = duration > 0 ? (buffered / duration) : 0;

  const handleClick = useCallback((e) => {
    if (!ref.current || !duration) return;
    const rect = ref.current.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    onSeek?.(ratio);
  }, [duration, onSeek]);

  const handleMove = useCallback((e) => {
    if (!ref.current || !duration) return;
    const rect = ref.current.getBoundingClientRect();
    setHover(Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)));
  }, [duration]);

  return (
    <div className={cn("w-full", compact ? "space-y-0" : "space-y-1.5")}>
      <div
        ref={ref}
        onClick={handleClick}
        onMouseMove={handleMove}
        onMouseLeave={() => setHover(null)}
        className={cn(
          "relative w-full bg-muted/40 rounded-full cursor-pointer group/seek overflow-visible",
          compact ? "h-1" : "h-1.5"
        )}
      >
        {/* Buffered */}
        <div
          className="absolute inset-y-0 left-0 bg-muted-foreground/30 rounded-full pointer-events-none"
          style={{ width: `${buf * 100}%` }}
        />
        {/* Played */}
        <div
          className="absolute inset-y-0 left-0 bg-primary rounded-full pointer-events-none transition-[width] duration-75 ease-linear"
          style={{ width: `${progress * 100}%` }}
        />
        {/* Hover preview */}
        {hover !== null && (
          <div
            className="absolute inset-y-0 left-0 bg-primary/30 rounded-full pointer-events-none"
            style={{ width: `${hover * 100}%` }}
          />
        )}
        {/* Scrubber thumb */}
        <div
          className="absolute top-1/2 -translate-y-1/2 w-3 h-3 bg-primary rounded-full shadow-md shadow-primary/40 opacity-0 group-hover/seek:opacity-100 transition-opacity pointer-events-none"
          style={{ left: `${progress * 100}%`, transform: 'translate(-50%, -50%)' }}
        />
        {/* Hover tooltip */}
        {hover !== null && duration > 0 && (
          <div
            className="absolute -top-7 pointer-events-none text-[10px] bg-card border border-border/50 rounded px-1.5 py-0.5 tabular-nums shadow whitespace-nowrap"
            style={{ left: `${hover * 100}%`, transform: 'translateX(-50%)' }}
          >
            {formatDuration(Math.floor(hover * duration))}
          </div>
        )}
      </div>
      {showTimes && (
        <div className="flex justify-between text-[10px] tabular-nums text-muted-foreground">
          <span>{formatDuration(Math.floor(currentTime))}</span>
          <span>{formatDuration(Math.floor(duration))}</span>
        </div>
      )}
    </div>
  );
}