import { useState, useEffect } from "react";
import { Play, Pause, SkipForward, SkipBack, Repeat, Repeat1, X, Music } from "lucide-react";
import { setQueue, subscribe, playNext, playPrev, getCurrentQueueItem, getLoopMode, setLoopMode, stopAll, isPlaying, getCurrentUrl } from "@/lib/audioManager";
import { formatDuration } from "@/lib/formatters";
import { cn } from "@/lib/utils";

export default function AlbumPlayer({ tracks, onClose }) {
  const [playing, setPlaying] = useState(false);
  const [current, setCurrent] = useState(null);
  const [loop, setLoop] = useState(getLoopMode());

  useEffect(() => {
    const validTracks = tracks.filter(t => t.audio_file);
    if (validTracks.length === 0) return;
    const q = validTracks.map(t => ({ url: t.audio_file, title: t.title, cover: t.cover_image, duration: t.duration_seconds }));
    setQueue(q, 0);
    setCurrent(q[0]);
  }, []);

  useEffect(() => {
    const unsub = subscribe(({ url, playing: p }) => {
      setPlaying(p);
      setCurrent(getCurrentQueueItem());
    });
    return unsub;
  }, []);

  function cycleLoop() {
    const next = loop === 'none' ? 'all' : loop === 'all' ? 'single' : 'none';
    setLoop(next);
    setLoopMode(next);
  }

  function handleClose() {
    stopAll();
    onClose();
  }

  return (
    <div className="fixed bottom-0 left-0 right-0 md:left-64 z-50 bg-card/95 backdrop-blur-xl border-t border-border/50 shadow-2xl">
      <div className="max-w-3xl mx-auto px-4 py-3 flex items-center gap-4">
        {/* Cover + info */}
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <div className="w-10 h-10 rounded-lg bg-muted flex-shrink-0 overflow-hidden flex items-center justify-center">
            {current?.cover
              ? <img src={current.cover} alt="" className="w-full h-full object-cover" />
              : <Music className="w-4 h-4 text-muted-foreground" />
            }
          </div>
          <div className="min-w-0">
            <p className="text-sm font-medium truncate">{current?.title || '—'}</p>
            <p className="text-[10px] text-muted-foreground">{current?.duration ? formatDuration(current.duration) : ''}</p>
          </div>
        </div>

        {/* Controls */}
        <div className="flex items-center gap-2 flex-shrink-0">
          <button onClick={playPrev} className="w-8 h-8 flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors">
            <SkipBack className="w-4 h-4 fill-current" />
          </button>
          <button
            onClick={() => { if (current) isPlaying(current.url) ? (() => { const a = document.querySelector('audio'); })() : null; }}
            className="w-9 h-9 rounded-full bg-primary text-primary-foreground flex items-center justify-center hover:bg-primary/90 transition-colors"
          >
            {playing ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current" />}
          </button>
          <button onClick={playNext} className="w-8 h-8 flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors">
            <SkipForward className="w-4 h-4 fill-current" />
          </button>
          <button
            onClick={cycleLoop}
            title={loop === 'none' ? 'Bez opakování' : loop === 'all' ? 'Opakovat vše' : 'Opakovat jednu'}
            className={cn("w-8 h-8 flex items-center justify-center transition-colors",
              loop !== 'none' ? "text-primary" : "text-muted-foreground hover:text-foreground"
            )}
          >
            {loop === 'single' ? <Repeat1 className="w-4 h-4" /> : <Repeat className="w-4 h-4" />}
          </button>
        </div>

        <button onClick={handleClose} className="text-muted-foreground hover:text-foreground transition-colors flex-shrink-0">
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}