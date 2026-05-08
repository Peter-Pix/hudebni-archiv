import { useState, useEffect, useRef, useCallback } from "react";
import { Play, Pause, SkipForward, SkipBack, Repeat, Repeat1, X, Music, Volume2, VolumeX } from "lucide-react";
import { setQueue, subscribe, playNext, playPrev, getCurrentQueueItem, getLoopMode, setLoopMode, stopAll, isPlaying, getQueue, getQueueIndex } from "@/lib/audioManager";
import { formatDuration } from "@/lib/formatters";
import { cn } from "@/lib/utils";

// Internal mini-audio ref that drives the global audioManager
function usePlayerState() {
  const [playing, setPlaying] = useState(false);
  const [current, setCurrent] = useState(null);
  const [loop, setLoop] = useState(() => getLoopMode());
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const animRef = useRef(null);
  const internalAudioRef = useRef(null);

  // Keep ref to current queue audio for time tracking
  useEffect(() => {
    function findAudio() {
      // Look for globally playing audio element by polling audioManager
      const item = getCurrentQueueItem();
      if (!item) return;
      // We need a direct handle — monkey-patch audioManager's audio
      internalAudioRef.current = window.__amAudio;
    }
    findAudio();
  });

  useEffect(() => {
    const unsub = subscribe(({ url, playing: p }) => {
      setPlaying(p);
      const item = getCurrentQueueItem();
      setCurrent(item);
      // Grab audio ref from global
      const audio = window.__amAudio;
      if (audio) {
        setDuration(audio.duration || 0);
        internalAudioRef.current = audio;
      }
    });
    return unsub;
  }, []);

  // Animation tick for progress
  useEffect(() => {
    if (playing) {
      const tick = () => {
        const audio = internalAudioRef.current || window.__amAudio;
        if (audio) {
          setCurrentTime(audio.currentTime);
          setDuration(audio.duration || 0);
        }
        animRef.current = requestAnimationFrame(tick);
      };
      animRef.current = requestAnimationFrame(tick);
    } else {
      cancelAnimationFrame(animRef.current);
    }
    return () => cancelAnimationFrame(animRef.current);
  }, [playing]);

  return { playing, current, loop, setLoop, currentTime, setCurrentTime, duration, internalAudioRef };
}

export default function AlbumPlayer({ tracks, onClose }) {
  const { playing, current, loop, setLoop, currentTime, setCurrentTime, duration, internalAudioRef } = usePlayerState();
  const [waveform, setWaveform] = useState(null);
  const [waveLoading, setWaveLoading] = useState(false);
  const [volume, setVolume] = useState(1);
  const [muted, setMuted] = useState(false);
  const canvasRef = useRef(null);
  const animDraw = useRef(null);
  const hoveredRatioRef = useRef(null);
  const [hoveredRatio, setHoveredRatio] = useState(null);

  // Init queue on mount
  useEffect(() => {
    const valid = tracks.filter(t => t.audio_file);
    if (valid.length === 0) return;
    const q = valid.map(t => ({ url: t.audio_file, title: t.title, cover: t.cover_image, duration: t.duration_seconds, index: valid.indexOf(t) }));
    setQueue(q, 0);
  }, []);

  // Load waveform when track changes
  useEffect(() => {
    if (!current?.url) return;
    setWaveform(null);
    setWaveLoading(true);
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    const actx = new AudioCtx();
    const safeClose = () => { try { actx.close(); } catch {} };
    const timeout = setTimeout(() => { setWaveLoading(false); safeClose(); }, 12000);
    const xhr = new XMLHttpRequest();
    xhr.open('GET', current.url, true);
    xhr.responseType = 'arraybuffer';
    xhr.onload = () => {
      clearTimeout(timeout);
      actx.decodeAudioData(xhr.response)
        .then(decoded => {
          const data = decoded.getChannelData(0);
          setWaveform(buildPeaks(data, 200));
          safeClose();
          setWaveLoading(false);
        })
        .catch(() => { safeClose(); setWaveLoading(false); });
    };
    xhr.onerror = () => { clearTimeout(timeout); safeClose(); setWaveLoading(false); };
    xhr.send();
    return () => { clearTimeout(timeout); safeClose(); };
  }, [current?.url]);

  // Draw waveform
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !waveform) return;
    cancelAnimationFrame(animDraw.current);

    const draw = () => {
      const ctx = canvas.getContext('2d');
      const W = canvas.width;
      const H = canvas.height;
      const progress = duration > 0 ? currentTime / duration : 0;
      const hover = hoveredRatioRef.current ?? -1;

      ctx.clearRect(0, 0, W, H);
      const barW = W / waveform.length;
      const midY = H / 2;

      waveform.forEach((peak, i) => {
        const x = i * barW;
        const ratio = i / waveform.length;
        const barH = Math.max(2, peak * H * 0.85);

        let color;
        if (ratio < progress) {
          color = `hsla(160, 65%, ${48 + peak * 12}%, ${0.8 + peak * 0.2})`;
        } else if (hover > 0 && ratio < hover) {
          color = 'hsl(160 35% 32%)';
        } else {
          color = `hsla(150, 8%, ${30 + peak * 20}%, ${0.25 + peak * 0.4})`;
        }

        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.roundRect(x + 1, midY - barH / 2, Math.max(1.5, barW - 2), barH, 2);
        ctx.fill();
      });

      // Playhead glow
      if (progress > 0) {
        const px = progress * W;
        ctx.shadowColor = 'hsl(160 80% 65%)';
        ctx.shadowBlur = 12;
        ctx.fillStyle = 'hsl(160 90% 70%)';
        ctx.fillRect(px - 1, 0, 2.5, H);
        ctx.shadowBlur = 0;
      }
      animDraw.current = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(animDraw.current);
  }, [waveform, currentTime, duration, hoveredRatio]);

  // Draw loading skeleton
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || waveform || !waveLoading) return;
    const ctx = canvas.getContext('2d');
    const W = canvas.width;
    const H = canvas.height;
    let frame = 0;
    const anim = setInterval(() => {
      ctx.clearRect(0, 0, W, H);
      for (let i = 0; i < 50; i++) {
        const x = i * (W / 50);
        const h = (Math.sin(i * 0.5 + frame * 0.1) * 0.3 + 0.5) * H * 0.6;
        ctx.fillStyle = 'hsl(150 6% 18%)';
        ctx.beginPath();
        ctx.roundRect(x + 2, H / 2 - h / 2, Math.max(2, W / 50 - 4), h, 3);
        ctx.fill();
      }
      frame++;
    }, 60);
    return () => clearInterval(anim);
  }, [waveform, waveLoading]);

  const seek = useCallback((e) => {
    const canvas = canvasRef.current;
    const audio = window.__amAudio;
    if (!canvas || !audio || !duration) return;
    const rect = canvas.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    audio.currentTime = ratio * duration;
    setCurrentTime(ratio * duration);
  }, [duration]);

  const handleMouseMove = useCallback((e) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const r = (e.clientX - rect.left) / rect.width;
    hoveredRatioRef.current = r;
    setHoveredRatio(r);
  }, []);

  function togglePlay() {
    const audio = window.__amAudio;
    if (!audio) return;
    if (audio.paused) { audio.play(); }
    else { audio.pause(); }
  }

  function cycleLoop() {
    const next = loop === 'none' ? 'all' : loop === 'all' ? 'single' : 'none';
    setLoop(next);
    setLoopMode(next);
  }

  function handleVolume(e) {
    const v = parseFloat(e.target.value);
    setVolume(v);
    const audio = window.__amAudio;
    if (audio) audio.volume = v;
    if (v > 0) setMuted(false);
  }

  function toggleMute() {
    const audio = window.__amAudio;
    if (!audio) return;
    const m = !muted;
    setMuted(m);
    audio.volume = m ? 0 : volume;
  }

  function handleClose() {
    stopAll();
    onClose();
  }

  const queue = getQueue();
  const qIdx = getQueueIndex();
  const progress = duration > 0 ? (currentTime / duration) * 100 : 0;

  return (
    <div className="fixed bottom-0 left-0 right-0 md:left-64 z-50">
      {/* Backdrop blur bar */}
      <div className="bg-gradient-to-t from-background via-card/98 to-card/90 backdrop-blur-2xl border-t border-border/40 shadow-2xl shadow-black/60">
        {/* Micro progress bar at very top */}
        <div className="h-0.5 bg-border/20 relative">
          <div
            className="absolute left-0 top-0 h-full bg-primary transition-all duration-75"
            style={{ width: `${progress}%` }}
          />
        </div>

        <div className="max-w-5xl mx-auto px-4 pt-2 pb-3">
          {/* Waveform */}
          <div className="mb-3 relative">
            <canvas
              ref={canvasRef}
              width={1600}
              height={56}
              onClick={seek}
              onMouseMove={handleMouseMove}
              onMouseLeave={() => { hoveredRatioRef.current = null; setHoveredRatio(null); }}
              className="w-full h-[44px] cursor-pointer rounded-lg"
            />
            {/* Time hover tooltip */}
            {hoveredRatio !== null && duration > 0 && (
              <div
                className="absolute -top-6 pointer-events-none text-[10px] bg-card border border-border/50 rounded px-1.5 py-0.5 text-foreground tabular-nums shadow"
                style={{ left: `${hoveredRatio * 100}%`, transform: 'translateX(-50%)' }}
              >
                {formatDuration(Math.floor(hoveredRatio * duration))}
              </div>
            )}
          </div>

          {/* Main row */}
          <div className="flex items-center gap-3 md:gap-5">
            {/* Track info */}
            <div className="flex items-center gap-3 flex-1 min-w-0">
              <div className={cn(
                "w-10 h-10 rounded-xl flex-shrink-0 overflow-hidden flex items-center justify-center",
                "ring-1 ring-border/30",
                playing && "ring-primary/50 shadow-md shadow-primary/20"
              )}>
                {current?.cover
                  ? <img src={current.cover} alt="" className="w-full h-full object-cover" />
                  : <div className="w-full h-full bg-muted flex items-center justify-center"><Music className="w-4 h-4 text-muted-foreground" /></div>
                }
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold truncate leading-tight">{current?.title || '—'}</p>
                <p className="text-[10px] text-muted-foreground tabular-nums">
                  {formatDuration(Math.floor(currentTime))}
                  {duration > 0 && <span className="opacity-50"> / {formatDuration(Math.floor(duration))}</span>}
                </p>
              </div>
            </div>

            {/* Controls */}
            <div className="flex items-center gap-1 flex-shrink-0">
              <button
                onClick={playPrev}
                className="w-9 h-9 flex items-center justify-center rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-all"
              >
                <SkipBack className="w-4 h-4 fill-current" />
              </button>
              <button
                onClick={togglePlay}
                className={cn(
                  "w-11 h-11 rounded-full flex items-center justify-center transition-all duration-200",
                  "bg-primary text-primary-foreground",
                  "shadow-lg shadow-primary/30 hover:shadow-primary/50",
                  "hover:scale-105 active:scale-95"
                )}
              >
                {playing
                  ? <Pause className="w-5 h-5 fill-current" />
                  : <Play className="w-5 h-5 fill-current ml-0.5" />
                }
              </button>
              <button
                onClick={playNext}
                className="w-9 h-9 flex items-center justify-center rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-all"
              >
                <SkipForward className="w-4 h-4 fill-current" />
              </button>
              <button
                onClick={cycleLoop}
                title={loop === 'none' ? 'Bez opakování' : loop === 'all' ? 'Opakovat album' : 'Opakovat skladbu'}
                className={cn(
                  "w-9 h-9 flex items-center justify-center rounded-lg transition-all",
                  loop !== 'none' ? "text-primary bg-primary/10" : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
                )}
              >
                {loop === 'single' ? <Repeat1 className="w-4 h-4" /> : <Repeat className="w-4 h-4" />}
              </button>
            </div>

            {/* Volume + close */}
            <div className="hidden md:flex items-center gap-2 flex-shrink-0">
              <button onClick={toggleMute} className="text-muted-foreground hover:text-foreground transition-colors w-7 h-7 flex items-center justify-center">
                {muted || volume === 0 ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
              <input
                type="range" min="0" max="1" step="0.01"
                value={muted ? 0 : volume}
                onChange={handleVolume}
                className="w-20 h-1 accent-primary cursor-pointer"
              />
            </div>

            {/* Track list indicator */}
            {queue.length > 1 && (
              <div className="hidden sm:flex items-center gap-1 flex-shrink-0">
                {queue.slice(0, 8).map((_, i) => (
                  <div key={i} className={cn(
                    "h-1.5 rounded-full transition-all",
                    i === qIdx ? "bg-primary w-4" : "bg-border/50 w-1.5"
                  )} />
                ))}
                {queue.length > 8 && <span className="text-[10px] text-muted-foreground ml-1">+{queue.length - 8}</span>}
              </div>
            )}

            <button onClick={handleClose} className="text-muted-foreground hover:text-foreground transition-colors w-7 h-7 flex items-center justify-center flex-shrink-0">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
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