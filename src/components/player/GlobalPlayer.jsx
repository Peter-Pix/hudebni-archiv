import { useEffect } from "react";
import {
  Play, Pause, SkipForward, SkipBack, Repeat, Repeat1, Music,
  Volume2, VolumeX, Volume1, Shuffle, ListMusic, ChevronDown, ChevronUp, X, Loader2,
} from "lucide-react";
import { usePlayer } from "@/lib/player/usePlayer";
import { formatDuration } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import PlayerProgress from "./PlayerProgress";
import QueuePanel from "./QueuePanel";

export default function GlobalPlayer() {
  const p = usePlayer();

  // Keyboard shortcuts (Space, arrow keys)
  useEffect(() => {
    function onKey(e) {
      if (!p.isOpen) return;
      const tag = (e.target?.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || e.target?.isContentEditable) return;
      if (e.code === 'Space') { e.preventDefault(); p.togglePlay(); }
      else if (e.code === 'ArrowRight' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); p.next(); }
      else if (e.code === 'ArrowLeft' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); p.previous(); }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [p.isOpen, p.togglePlay, p.next, p.previous]);

  if (!p.isOpen || p.queue.length === 0) return null;

  const current = p.queue[p.index];
  if (!current) return null;

  return (
    <>
      <QueuePanel />
      {p.isMinimized ? <MiniPlayer /> : <FullPlayer />}
    </>
  );
}

function FullPlayer() {
  const p = usePlayer();
  const current = p.queue[p.index];
  const VolumeIcon = p.muted || p.volume === 0 ? VolumeX : p.volume < 0.5 ? Volume1 : Volume2;

  return (
    <div className="fixed bottom-16 md:bottom-0 left-0 right-0 md:left-64 z-40 pointer-events-none">
      {/* On mobile, sits above the 64px bottom nav. On desktop, flush to bottom. */}
      <div className="bg-card/95 backdrop-blur-xl border-t border-border/60 shadow-2xl shadow-black/40 pointer-events-auto">
        {/* Top progress bar */}
        <div className="px-3 sm:px-5 pt-2">
          <PlayerProgress
            currentTime={p.currentTime}
            duration={p.duration}
            buffered={p.buffered}
            onSeek={p.seekRatio}
            showTimes={false}
            compact
          />
        </div>

        <div className="px-3 sm:px-5 py-2 grid grid-cols-[1fr,auto,1fr] items-center gap-3">
          {/* LEFT: track info */}
          <div className="flex items-center gap-3 min-w-0">
            <div className={cn(
              "relative w-11 h-11 sm:w-12 sm:h-12 rounded-lg overflow-hidden flex-shrink-0 bg-muted",
              p.isPlaying && "ring-1 ring-primary/40"
            )}>
              {current.cover_image
                ? <img src={current.cover_image} alt="" className="w-full h-full object-cover" />
                : <div className="w-full h-full flex items-center justify-center"><Music className="w-4 h-4 text-muted-foreground" /></div>
              }
              {p.isLoading && (
                <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                  <Loader2 className="w-4 h-4 text-white animate-spin" />
                </div>
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold truncate leading-tight">{current.title}</p>
              <p className="text-[11px] text-muted-foreground tabular-nums">
                {formatDuration(Math.floor(p.currentTime))}
                {p.duration > 0 && <span className="opacity-50"> / {formatDuration(Math.floor(p.duration))}</span>}
              </p>
            </div>
          </div>

          {/* CENTER: controls */}
          <div className="flex items-center gap-0.5 sm:gap-1">
            <CtrlBtn onClick={p.toggleShuffle} active={p.shuffle} title="Shuffle" hideMobile>
              <Shuffle className="w-4 h-4" />
            </CtrlBtn>
            <CtrlBtn onClick={p.previous} title="Předchozí">
              <SkipBack className="w-4 h-4 fill-current" />
            </CtrlBtn>
            <button
              onClick={p.togglePlay}
              className={cn(
                "w-10 h-10 sm:w-11 sm:h-11 rounded-full flex items-center justify-center",
                "bg-primary text-primary-foreground shadow-lg shadow-primary/30",
                "hover:scale-105 active:scale-95 transition-all"
              )}
            >
              {p.isLoading
                ? <Loader2 className="w-5 h-5 animate-spin" />
                : p.isPlaying
                  ? <Pause className="w-5 h-5 fill-current" />
                  : <Play className="w-5 h-5 fill-current ml-0.5" />
              }
            </button>
            <CtrlBtn onClick={() => p.next()} title="Další">
              <SkipForward className="w-4 h-4 fill-current" />
            </CtrlBtn>
            <CtrlBtn onClick={p.toggleRepeat} active={p.repeat !== 'off'} title={p.repeat} hideMobile>
              {p.repeat === 'one' ? <Repeat1 className="w-4 h-4" /> : <Repeat className="w-4 h-4" />}
            </CtrlBtn>
          </div>

          {/* RIGHT: secondary controls */}
          <div className="flex items-center justify-end gap-1">
            {/* Volume */}
            <div className="hidden md:flex items-center gap-1.5 mr-1 group">
              <button onClick={p.toggleMute} className="w-8 h-8 flex items-center justify-center rounded-lg text-muted-foreground hover:text-foreground transition-colors">
                <VolumeIcon className="w-4 h-4" />
              </button>
              <input
                type="range" min="0" max="1" step="0.01"
                value={p.muted ? 0 : p.volume}
                onChange={e => p.setVolume(parseFloat(e.target.value))}
                className="w-20 h-1 accent-primary cursor-pointer"
              />
            </div>

            <CtrlBtn onClick={p.toggleQueuePanel} active={p.queuePanelOpen} title="Fronta">
              <ListMusic className="w-4 h-4" />
            </CtrlBtn>
            <CtrlBtn onClick={p.toggleMinimize} title="Minimalizovat">
              <ChevronDown className="w-4 h-4" />
            </CtrlBtn>
            <CtrlBtn onClick={p.close} title="Zavřít">
              <X className="w-4 h-4" />
            </CtrlBtn>
          </div>
        </div>
      </div>
    </div>
  );
}

function MiniPlayer() {
  const p = usePlayer();
  const current = p.queue[p.index];
  const pct = p.duration > 0 ? (p.currentTime / p.duration) * 100 : 0;

  return (
    <div className="fixed bottom-20 right-4 md:bottom-6 md:right-6 z-40 animate-in slide-in-from-bottom-5 fade-in">
      <div className="bg-card/95 backdrop-blur-xl border border-border/60 rounded-full shadow-2xl shadow-black/50 pl-1.5 pr-2 py-1.5 flex items-center gap-2 max-w-[320px]">
        {/* Cover w/ progress ring */}
        <div className="relative w-10 h-10 flex-shrink-0">
          <svg className="absolute inset-0 -rotate-90" viewBox="0 0 40 40">
            <circle cx="20" cy="20" r="18" stroke="hsl(var(--muted))" strokeWidth="2" fill="none" />
            <circle
              cx="20" cy="20" r="18" stroke="hsl(var(--primary))" strokeWidth="2" fill="none"
              strokeDasharray={2 * Math.PI * 18}
              strokeDashoffset={2 * Math.PI * 18 * (1 - pct / 100)}
              strokeLinecap="round"
              className="transition-[stroke-dashoffset] duration-75 ease-linear"
            />
          </svg>
          <div className="absolute inset-1 rounded-full overflow-hidden bg-muted">
            {current.cover_image
              ? <img src={current.cover_image} alt="" className="w-full h-full object-cover" />
              : <div className="w-full h-full flex items-center justify-center"><Music className="w-3.5 h-3.5 text-muted-foreground" /></div>
            }
          </div>
        </div>

        {/* Title (clickable to expand) */}
        <button onClick={p.toggleMinimize} className="flex-1 min-w-0 text-left">
          <p className="text-xs font-semibold truncate leading-tight">{current.title}</p>
          <p className="text-[10px] text-muted-foreground tabular-nums leading-tight">
            {formatDuration(Math.floor(p.currentTime))} / {formatDuration(Math.floor(p.duration))}
          </p>
        </button>

        {/* Controls */}
        <button onClick={p.togglePlay} className="w-9 h-9 rounded-full bg-primary text-primary-foreground flex items-center justify-center shadow hover:scale-105 active:scale-95 transition-transform flex-shrink-0">
          {p.isLoading
            ? <Loader2 className="w-4 h-4 animate-spin" />
            : p.isPlaying
              ? <Pause className="w-4 h-4 fill-current" />
              : <Play className="w-4 h-4 fill-current ml-0.5" />
          }
        </button>
        <button onClick={p.toggleMinimize} className="w-7 h-7 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors flex-shrink-0">
          <ChevronUp className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}

function CtrlBtn({ children, onClick, active, title, hideMobile }) {
  return (
    <button
      onClick={onClick}
      title={title}
      className={cn(
        "w-8 h-8 sm:w-9 sm:h-9 rounded-lg flex items-center justify-center transition-all",
        active
          ? "text-primary bg-primary/10"
          : "text-muted-foreground hover:text-foreground hover:bg-muted/50",
        hideMobile && "hidden sm:flex"
      )}
    >
      {children}
    </button>
  );
}