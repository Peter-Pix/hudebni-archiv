import { useEffect, useRef, useState, useCallback } from "react";
import { Play, Pause, Loader2 } from "lucide-react";
import { formatDuration } from "@/lib/formatters";
import { useTrackPlayback, usePlayer } from "@/lib/player/usePlayer";
import { cn } from "@/lib/utils";

/**
 * Track-detail waveform viewer.
 * Renders a decoded waveform and acts as an extended seek surface for the global player.
 * It does NOT own its own audio element — playback is always handled by the global player.
 */
export default function WaveformPlayer({ track }) {
  const audioUrl = track?.audio_file;
  const canvasRef = useRef(null);
  const [waveform, setWaveform] = useState(null);
  const [loading, setLoading] = useState(true);
  const [hoveredRatio, setHoveredRatio] = useState(null);

  const { isCurrent, isPlaying, playTrack, togglePlay } = useTrackPlayback(track?.id);
  const { currentTime, duration, seekRatio } = usePlayer();

  // Only show progress when this track is actually playing in the global player
  const activeTime = isCurrent ? currentTime : 0;
  const activeDur = isCurrent ? duration : (track?.duration_seconds || 0);

  // Decode waveform once per URL
  useEffect(() => {
    if (!audioUrl) return;
    setLoading(true);
    setWaveform(null);

    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) { setLoading(false); return; }
    const actx = new AudioCtx();
    const safeClose = () => { try { if (actx.state !== 'closed') actx.close(); } catch {} };
    const timeout = setTimeout(() => { setLoading(false); safeClose(); }, 12000);

    const xhr = new XMLHttpRequest();
    xhr.open('GET', audioUrl, true);
    xhr.responseType = 'arraybuffer';
    xhr.onload = () => {
      clearTimeout(timeout);
      actx.decodeAudioData(xhr.response)
        .then(decoded => {
          setWaveform(buildPeaks(decoded.getChannelData(0), 300));
          safeClose();
          setLoading(false);
        })
        .catch(() => { safeClose(); setLoading(false); });
    };
    xhr.onerror = () => { clearTimeout(timeout); safeClose(); setLoading(false); };
    xhr.send();

    return () => { clearTimeout(timeout); safeClose(); };
  }, [audioUrl]);

  // Draw
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const W = canvas.width;
    const H = canvas.height;
    const progress = activeDur > 0 ? activeTime / activeDur : 0;
    const hover = hoveredRatio ?? -1;

    ctx.clearRect(0, 0, W, H);

    if (!waveform) {
      // skeleton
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
        color = `hsla(160 60% 50% / ${0.7 + peak * 0.3})`;
      } else if (hover > 0 && ratio < hover) {
        color = 'hsl(160 40% 35%)';
      } else {
        color = `hsla(150 6% 55% / ${0.2 + peak * 0.4})`;
      }
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.roundRect(x + 1, midY - barH / 2, Math.max(1.5, barW - 2), barH, 2);
      ctx.fill();
    });

    if (progress > 0) {
      const px = progress * W;
      ctx.shadowColor = 'hsl(160 80% 60%)';
      ctx.shadowBlur = 8;
      ctx.fillStyle = 'hsl(160 90% 70%)';
      ctx.fillRect(px - 1, 0, 2, H);
      ctx.shadowBlur = 0;
    }
  }, [waveform, activeTime, activeDur, hoveredRatio]);

  const handleClick = useCallback((e) => {
    if (!audioUrl) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));

    if (!isCurrent) {
      // Start track in global player, then seek once duration is known
      playTrack(track);
      // Try to seek after a moment — the store will load and the listener picks up
      setTimeout(() => seekRatio(ratio), 250);
    } else {
      seekRatio(ratio);
    }
  }, [audioUrl, isCurrent, playTrack, seekRatio, track]);

  const handleMove = useCallback((e) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    setHoveredRatio((e.clientX - rect.left) / rect.width);
  }, []);

  function handleToggle() {
    if (!audioUrl) return;
    if (isCurrent) togglePlay();
    else playTrack(track);
  }

  if (!audioUrl) return null;

  return (
    <div className="bg-gradient-to-b from-card/60 to-card/30 border border-border/40 rounded-2xl p-5 space-y-4">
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
            onClick={handleClick}
            onMouseMove={handleMove}
            onMouseLeave={() => setHoveredRatio(null)}
            className="w-full h-[72px] cursor-pointer rounded-lg"
          />
        )}
      </div>

      <div className="flex items-center justify-between text-[10px] tabular-nums text-muted-foreground">
        <span>{formatDuration(Math.floor(activeTime))}</span>
        <span>{formatDuration(Math.floor(activeDur))}</span>
      </div>

      <div className="flex items-center justify-center">
        <button
          onClick={handleToggle}
          disabled={loading && !waveform}
          className={cn(
            "w-12 h-12 rounded-full flex items-center justify-center transition-all duration-200",
            "bg-primary text-primary-foreground shadow-lg shadow-primary/30",
            "hover:scale-105 hover:shadow-primary/50 active:scale-95",
            "disabled:opacity-40 disabled:cursor-not-allowed"
          )}
        >
          {isCurrent && isPlaying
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