import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Music, Play, Pause, GripVertical } from "lucide-react";
import { formatDuration, formatBpm, getGenreColor } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import { playAudio, subscribe, isPlaying } from "@/lib/audioManager";

export default function TrackCard({ track, index, dragHandle }) {
  const [playing, setPlaying] = useState(() => isPlaying(track.audio_file));

  useEffect(() => {
    if (!track.audio_file) return;
    const unsub = subscribe(({ url, playing: p }) => {
      if (url === track.audio_file) setPlaying(p);
      else setPlaying(false);
    });
    return unsub;
  }, [track.audio_file]);

  function handlePlay(e) {
    e.preventDefault();
    e.stopPropagation();
    if (!track.audio_file) return;
    playAudio(track.audio_file);
  }

  return (
    <div className="group flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-card/60 transition-all duration-200 border border-transparent hover:border-border/40">
      {/* Drag handle (optional) */}
      {dragHandle && (
        <div {...dragHandle} className="cursor-grab text-muted-foreground/40 hover:text-muted-foreground transition-colors flex-shrink-0">
          <GripVertical className="w-4 h-4" />
        </div>
      )}

      {/* Cover / Play */}
      <div className="relative w-10 h-10 rounded-lg overflow-hidden bg-muted flex-shrink-0 flex items-center justify-center">
        {track.cover_image
          ? <img src={track.cover_image} alt="" className="w-full h-full object-cover" />
          : <Music className="w-4 h-4 text-muted-foreground" />
        }
        {track.audio_file && (
          <button
            onClick={handlePlay}
            className="absolute inset-0 bg-black/60 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
          >
            {playing
              ? <Pause className="w-3.5 h-3.5 text-white fill-white" />
              : <Play className="w-3.5 h-3.5 text-white fill-white" />
            }
          </button>
        )}
        {playing && !track.cover_image && (
          <div className="absolute inset-0 bg-primary/20 flex items-center justify-center">
            <div className="flex gap-0.5 items-end h-4">
              {[1,2,3].map(i => (
                <div key={i} className="w-1 bg-primary rounded-full animate-bounce" style={{ animationDelay: `${i * 80}ms`, height: `${8 + i * 4}px` }} />
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Title */}
      <Link to={`/track/${track.id}`} className="flex-1 min-w-0 group/link">
        <p className={cn(
          "text-sm font-medium truncate transition-colors",
          playing ? "text-primary" : "group-hover:text-primary"
        )}>
          {track.title}
        </p>
        <p className="text-[11px] text-muted-foreground capitalize">
          {track.release_type === 'album_track' ? 'Album track' : 'Singl'}
        </p>
      </Link>

      {/* Genre tags */}
      <div className="hidden sm:flex gap-1.5 flex-shrink-0">
        {(track.genre || []).slice(0, 2).map(g => (
          <span key={g} className={cn("text-[10px] px-2 py-0.5 rounded-full", getGenreColor(g))}>
            {g}
          </span>
        ))}
      </div>

      {/* BPM */}
      <div className="w-14 text-right flex-shrink-0 hidden sm:block">
        <span className="text-xs text-muted-foreground">{formatBpm(track.bpm)}</span>
      </div>

      {/* Duration */}
      <div className="w-12 text-right flex-shrink-0">
        <span className="text-xs text-muted-foreground tabular-nums">{formatDuration(track.duration_seconds)}</span>
      </div>
    </div>
  );
}