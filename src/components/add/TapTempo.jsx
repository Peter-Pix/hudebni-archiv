import { useState, useEffect, useRef, useCallback } from "react";
import { cn } from "@/lib/utils";

const MAX_TAPS = 6;
const RESET_AFTER = 3000; // ms of silence → reset

// Smart BPM correction: snap to nearest common grid
function snapBpm(raw) {
  const common = [60, 63, 66, 70, 72, 75, 80, 84, 85, 88, 90, 92, 95, 96, 98, 100, 102, 104, 105,
    108, 110, 112, 114, 115, 116, 118, 120, 122, 124, 125, 126, 128, 130, 132, 134, 135,
    136, 138, 140, 142, 144, 145, 146, 148, 150, 152, 154, 155, 156, 158, 160, 162, 164,
    165, 166, 168, 170, 172, 174, 175, 176, 178, 180, 185, 190, 195, 200];
  // Find nearest
  let best = raw, bestDist = Infinity;
  for (const c of common) {
    const d = Math.abs(c - raw);
    if (d < bestDist) { bestDist = d; best = c; }
  }
  // Only snap if within 2 BPM
  return bestDist <= 2 ? best : Math.round(raw * 10) / 10;
}

function calcBpm(taps) {
  if (taps.length < 2) return null;
  const recent = taps.slice(-MAX_TAPS);
  const intervals = [];
  for (let i = 1; i < recent.length; i++) {
    intervals.push(recent[i] - recent[i - 1]);
  }
  const avg = intervals.reduce((a, b) => a + b, 0) / intervals.length;
  const raw = 60000 / avg;
  return snapBpm(raw);
}

export default function TapTempo({ onBpmDetected }) {
  const [taps, setTaps] = useState([]);
  const [bpm, setBpm] = useState(null);
  const [flash, setFlash] = useState(false);
  const resetTimer = useRef(null);

  const onBpmDetectedRef = useRef(onBpmDetected);
  onBpmDetectedRef.current = onBpmDetected;

  const handleTap = useCallback(() => {
    const now = Date.now();
    setFlash(true);
    setTimeout(() => setFlash(false), 100);

    setTaps(prev => {
      const next = [...prev, now];
      const computed = calcBpm(next);
      if (computed) {
        setBpm(computed);
        setTimeout(() => onBpmDetectedRef.current(computed), 0);
      }
      return next;
    });

    clearTimeout(resetTimer.current);
    resetTimer.current = setTimeout(() => {
      setTaps([]);
      setBpm(null);
    }, RESET_AFTER);
  }, [onBpmDetected]);

  // Spacebar listener
  useEffect(() => {
    const onKey = (e) => {
      if (e.code === 'Space' && e.target === document.body) {
        e.preventDefault();
        handleTap();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleTap]);

  useEffect(() => () => clearTimeout(resetTimer.current), []);

  const tapCount = Math.min(taps.length, MAX_TAPS);

  return (
    <div className="space-y-2">
      <button
        type="button"
        onPointerDown={handleTap}
        className={cn(
          "w-full h-12 rounded-xl border-2 text-sm font-semibold transition-all duration-75 select-none",
          flash
            ? "bg-primary/20 border-primary scale-[0.97]"
            : "bg-muted/40 border-border/50 hover:border-primary/50 hover:bg-muted/60 active:scale-[0.97]"
        )}
      >
        {bpm ? `${bpm} BPM` : taps.length === 0 ? 'Tap BPM' : taps.length === 1 ? 'Tap…' : 'Tapuji…'}
      </button>

      <div className="flex items-center justify-between px-1">
        <div className="flex gap-1">
          {Array.from({ length: MAX_TAPS }).map((_, i) => (
            <div
              key={i}
              className={cn(
                "w-2 h-2 rounded-full transition-colors",
                i < tapCount ? "bg-primary" : "bg-muted"
              )}
            />
          ))}
        </div>
        <span className="text-[10px] text-muted-foreground">mezerník nebo klik</span>
      </div>
    </div>
  );
}