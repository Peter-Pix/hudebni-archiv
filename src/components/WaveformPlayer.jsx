import { useEffect, useRef, useState, useCallback } from "react";
import { Play, Pause, Loader2 } from "lucide-react";
import { formatDuration } from "@/lib/formatters";
import { cn } from "@/lib/utils";

export default function WaveformPlayer({ audioUrl }) {
  const canvasRef = useRef(null);
  const [audio] = useState(() => new Audio());
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [loading, setLoading] = useState(true);
  const [waveform, setWaveform] = useState(null);
  const animFrameRef = useRef(null);

  // Decode audio and build waveform peaks
  useEffect(() => {
    if (!audioUrl) return;
    setLoading(true);

    audio.src = audioUrl;
    audio.crossOrigin = 'anonymous';
    audio.onloadedmetadata = () => setDuration(audio.duration);
    audio.onended = () => setPlaying(false);

    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    const ctx = new AudioCtx();

    // Fallback: if decoding takes too long, just show player without waveform
    const safeClose = () => { if (ctx.state !== 'closed') ctx.close(); };

    const timeout = setTimeout(() => {
      setLoading(false);
      safeClose();
    }, 8000);

    const xhr = new XMLHttpRequest();
    xhr.open('GET', audioUrl, true);
    xhr.responseType = 'arraybuffer';
    xhr.onload = () => {
      clearTimeout(timeout);
      ctx.decodeAudioData(xhr.response)
        .then(decoded => {
          const data = decoded.getChannelData(0);
          const peaks = buildPeaks(data, 200);
          setWaveform(peaks);
          safeClose();
          setLoading(false);
        })
        .catch(() => { safeClose(); setLoading(false); });
    };
    xhr.onerror = () => { clearTimeout(timeout); safeClose(); setLoading(false); };
    xhr.send();

    return () => {
      clearTimeout(timeout);
      audio.pause();
      audio.src = '';
      cancelAnimationFrame(animFrameRef.current);
      safeClose();
    };
  }, [audioUrl]);

  // Animation loop for playhead
  useEffect(() => {
    if (playing) {
      const tick = () => {
        setCurrentTime(audio.currentTime);
        animFrameRef.current = requestAnimationFrame(tick);
      };
      animFrameRef.current = requestAnimationFrame(tick);
    } else {
      cancelAnimationFrame(animFrameRef.current);
    }
    return () => cancelAnimationFrame(animFrameRef.current);
  }, [playing]);

  // Draw waveform
  useEffect(() => {
    if (!waveform || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const W = canvas.width;
    const H = canvas.height;
    const progress = duration > 0 ? currentTime / duration : 0;

    ctx.clearRect(0, 0, W, H);

    const barWidth = W / waveform.length;
    const midY = H / 2;

    waveform.forEach((peak, i) => {
      const x = i * barWidth;
      const barH = Math.max(2, peak * H * 0.9);
      const played = i / waveform.length < progress;

      ctx.fillStyle = played
        ? 'hsl(160 60% 45%)'
        : 'hsl(150 6% 28%)';

      ctx.beginPath();
      ctx.rect(x + 1, midY - barH / 2, Math.max(1, barWidth - 2), barH);
      ctx.fill();
    });

    // Playhead line
    if (progress > 0) {
      const px = progress * W;
      ctx.fillStyle = 'hsl(160 60% 65%)';
      ctx.fillRect(px - 1, 0, 2, H);
    }
  }, [waveform, currentTime, duration]);

  const handleCanvasClick = useCallback((e) => {
    const canvas = canvasRef.current;
    if (!canvas || !duration) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const ratio = x / rect.width;
    const seekTime = ratio * duration;
    audio.currentTime = seekTime;
    setCurrentTime(seekTime);
    if (!playing) {
      audio.play();
      setPlaying(true);
    }
  }, [duration, playing]);

  function togglePlay() {
    if (playing) {
      audio.pause();
      setPlaying(false);
    } else {
      audio.play();
      setPlaying(true);
    }
  }

  if (!audioUrl) return null;

  return (
    <div className="bg-card/40 border border-border/30 rounded-xl p-4 space-y-3">
      {/* Controls row */}
      <div className="flex items-center gap-3">
        <button
          onClick={togglePlay}
          disabled={loading}
          className={cn(
            "w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 transition-colors",
            "bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
          )}
        >
          {loading
            ? <Loader2 className="w-4 h-4 animate-spin" />
            : playing
              ? <Pause className="w-4 h-4" />
              : <Play className="w-4 h-4 fill-current" />
          }
        </button>

        <div className="flex-1 min-w-0">
          {loading ? (
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              Načítám waveform…
            </div>
          ) : (
            <canvas
              ref={canvasRef}
              width={800}
              height={60}
              onClick={handleCanvasClick}
              className="w-full h-[48px] cursor-pointer"
            />
          )}
        </div>

        <span className="text-xs tabular-nums text-muted-foreground flex-shrink-0 w-20 text-right">
          {formatDuration(Math.floor(currentTime))} / {formatDuration(Math.floor(duration))}
        </span>
      </div>
    </div>
  );
}

function buildPeaks(data, numBars) {
  const blockSize = Math.floor(data.length / numBars);
  const peaks = [];
  for (let i = 0; i < numBars; i++) {
    let max = 0;
    for (let j = 0; j < blockSize; j++) {
      const v = Math.abs(data[i * blockSize + j]);
      if (v > max) max = v;
    }
    peaks.push(max);
  }
  // Normalize
  const globalMax = Math.max(...peaks, 0.001);
  return peaks.map(p => p / globalMax);
}