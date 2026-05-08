import { useEffect, useRef, useState, useCallback } from "react";
import { Play, Pause, Loader2 } from "lucide-react";
import { formatDuration } from "@/lib/formatters";
import { cn } from "@/lib/utils";

export default function WaveformPlayer({ audioUrl }) {
  const canvasRef = useRef(null);
  const audioRef = useRef(null);
  const animFrameRef = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [loading, setLoading] = useState(true);
  const [waveform, setWaveform] = useState(null);
  const [hoveredRatio, setHoveredRatio] = useState(null);

  useEffect(() => {
    if (!audioUrl) return;
    const audio = new Audio();
    audioRef.current = audio;
    audio.src = audioUrl;
    audio.crossOrigin = 'anonymous';
    audio.onloadedmetadata = () => setDuration(audio.duration);
    audio.onended = () => { setPlaying(false); setCurrentTime(0); };
    setLoading(true);
    setWaveform(null);
    setCurrentTime(0);
    setDuration(0);
    setPlaying(false);

    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    const actx = new AudioCtx();
    const safeClose = () => { try { if (actx.state !== 'closed') actx.close(); } catch {} };
    const timeout = setTimeout(() => { setLoading(false); safeClose(); }, 10000);

    const xhr = new XMLHttpRequest();
    xhr.open('GET', audioUrl, true);
    xhr.responseType = 'arraybuffer';
    xhr.onload = () => {
      clearTimeout(timeout);
      actx.decodeAudioData(xhr.response)
        .then(decoded => {
          const data = decoded.getChannelData(0);
          setWaveform(buildPeaks(data, 300));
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

  useEffect(() => {
    if (playing) {
      const tick = () => {
        if (audioRef.current) setCurrentTime(audioRef.current.currentTime);
        animFrameRef.current = requestAnimationFrame(tick);
      };
      animFrameRef.current = requestAnimationFrame(tick);
    } else {
      cancelAnimationFrame(animFrameRef.current);
    }
    return () => cancelAnimationFrame(animFrameRef.current);
  }, [playing]);

  // Draw waveform on canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const W = canvas.width;
    const H = canvas.height;
    const progress = duration > 0 ? currentTime / duration : 0;
    const hoverProgress = hoveredRatio ?? -1;

    ctx.clearRect(0, 0, W, H);

    if (!waveform) {
      // Loading skeleton
      for (let i = 0; i < 60; i++) {
        const x = i * (W / 60);
        const h = Math.random() * H * 0.4 + H * 0.1;
        ctx.fillStyle = 'hsl(150 6% 18%)';
        ctx.beginPath();
        ctx.roundRect(x + 1, H / 2 - h / 2, Math.max(2, W / 60 - 2), h, 2);
        ctx.fill();
      }
      return;
    }

    const barW = W / waveform.length;
    const midY = H / 2;

    waveform.forEach((peak, i) => {
      const x = i * barW;
      const ratio = i / waveform.length;
      const barH = Math.max(2, peak * H * 0.88);

      let color;
      if (ratio < progress) {
        // played — bright primary
        const alpha = 0.7 + peak * 0.3;
        color = `hsla(160 60% 50% / ${alpha})`;
      } else if (hoverProgress > 0 && ratio < hoverProgress) {
        // hover preview
        color = 'hsl(160 40% 35%)';
      } else {
        // unplayed
        const alpha = 0.2 + peak * 0.4;
        color = `hsla(150 6% 55% / ${alpha})`;
      }

      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.roundRect(x + 1, midY - barH / 2, Math.max(1.5, barW - 2), barH, 2);
      ctx.fill();
    });

    // Playhead
    if (progress > 0) {
      const px = progress * W;
      const grad = ctx.createLinearGradient(px - 1, 0, px + 2, H);
      grad.addColorStop(0, 'hsl(160 80% 70%)');
      grad.addColorStop(1, 'hsl(160 60% 45%)');
      ctx.fillStyle = grad;
      ctx.fillRect(px - 1, 0, 2, H);
      // glow
      ctx.shadowColor = 'hsl(160 80% 60%)';
      ctx.shadowBlur = 8;
      ctx.fillRect(px - 1, 0, 2, H);
      ctx.shadowBlur = 0;
    }
  }, [waveform, currentTime, duration, hoveredRatio]);

  const seek = useCallback((e) => {
    const canvas = canvasRef.current;
    const audio = audioRef.current;
    if (!canvas || !audio || !duration) return;
    const rect = canvas.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    audio.currentTime = ratio * duration;
    setCurrentTime(audio.currentTime);
    if (!playing) { audio.play(); setPlaying(true); }
  }, [duration, playing]);

  const handleMouseMove = useCallback((e) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    setHoveredRatio((e.clientX - rect.left) / rect.width);
  }, []);

  function togglePlay() {
    const audio = audioRef.current;
    if (!audio) return;
    if (playing) { audio.pause(); setPlaying(false); }
    else { audio.play(); setPlaying(true); }
  }

  if (!audioUrl) return null;

  return (
    <div className="bg-gradient-to-b from-card/60 to-card/30 border border-border/40 rounded-2xl p-5 space-y-4">
      {/* Waveform */}
      <div className="relative">
        {loading && !waveform ? (
          <div className="flex items-center gap-2 h-16 text-xs text-muted-foreground">
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
            Načítám audio…
          </div>
        ) : (
          <canvas
            ref={canvasRef}
            width={1200}
            height={80}
            onClick={seek}
            onMouseMove={handleMouseMove}
            onMouseLeave={() => setHoveredRatio(null)}
            className="w-full h-[72px] cursor-pointer rounded-lg"
          />
        )}
      </div>

      {/* Progress bar */}
      <div className="space-y-1.5">
        <div
          className="w-full h-1 bg-muted/50 rounded-full cursor-pointer relative overflow-hidden"
          onClick={seek}
        >
          <div
            className="absolute left-0 top-0 h-full bg-primary rounded-full transition-all duration-75"
            style={{ width: duration > 0 ? `${(currentTime / duration) * 100}%` : '0%' }}
          />
        </div>
        <div className="flex justify-between text-[10px] tabular-nums text-muted-foreground">
          <span>{formatDuration(Math.floor(currentTime))}</span>
          <span>{formatDuration(Math.floor(duration))}</span>
        </div>
      </div>

      {/* Controls */}
      <div className="flex items-center justify-center">
        <button
          onClick={togglePlay}
          disabled={loading && !waveform}
          className={cn(
            "w-12 h-12 rounded-full flex items-center justify-center transition-all duration-200",
            "bg-primary text-primary-foreground shadow-lg shadow-primary/30",
            "hover:scale-105 hover:shadow-primary/50 active:scale-95",
            "disabled:opacity-40 disabled:cursor-not-allowed"
          )}
        >
          {playing
            ? <Pause className="w-5 h-5 fill-current" />
            : <Play className="w-5 h-5 fill-current ml-0.5" />
          }
        </button>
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
  const globalMax = Math.max(...peaks, 0.001);
  return peaks.map(p => p / globalMax);
}