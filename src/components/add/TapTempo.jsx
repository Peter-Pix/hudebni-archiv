import { useState, useRef, useCallback } from "react";
import { Button } from "@/components/ui/button";

export default function TapTempo({ onBpmDetected }) {
  const [taps, setTaps] = useState([]);
  const [currentBpm, setCurrentBpm] = useState(null);
  const timeoutRef = useRef(null);

  const handleTap = useCallback(() => {
    const now = Date.now();
    
    // Reset if more than 3 seconds since last tap
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(() => {
      setTaps([]);
      setCurrentBpm(null);
    }, 3000);

    setTaps(prev => {
      const newTaps = [...prev, now].slice(-8); // Keep last 8 taps
      if (newTaps.length >= 2) {
        const intervals = [];
        for (let i = 1; i < newTaps.length; i++) {
          intervals.push(newTaps[i] - newTaps[i - 1]);
        }
        const avgInterval = intervals.reduce((a, b) => a + b, 0) / intervals.length;
        const bpm = Math.round((60000 / avgInterval) * 10) / 10;
        setCurrentBpm(bpm);
        onBpmDetected(bpm);
      }
      return newTaps;
    });
  }, [onBpmDetected]);

  return (
    <div className="flex items-center gap-3">
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={handleTap}
        className="px-4 active:scale-95 transition-transform"
      >
        Tap Tempo
      </Button>
      {currentBpm && (
        <span className="text-xs text-muted-foreground tabular-nums">{currentBpm} BPM</span>
      )}
    </div>
  );
}