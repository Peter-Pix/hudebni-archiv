import { Link } from "react-router-dom";
import { Music, Play } from "lucide-react";
import { formatDuration, formatBpm, getGenreColor } from "@/lib/formatters";
import { cn } from "@/lib/utils";

export default function TrackRow({ track, index }) {
  return (
    <Link
      to={`/track/${track.id}`}
      className="group flex items-center gap-4 px-4 py-3 rounded-xl hover:bg-card/60 transition-all duration-200 border border-transparent hover:border-border/50"
    >
      {/* Cover / Index */}
      <div className="relative w-11 h-11 rounded-lg overflow-hidden bg-muted flex-shrink-0 flex items-center justify-center">
        {track.cover_image ? (
          <img src={track.cover_image} alt="" className="w-full h-full object-cover" />
        ) : (
          <Music className="w-5 h-5 text-muted-foreground" />
        )}
        <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
          <Play className="w-4 h-4 text-white fill-white" />
        </div>
      </div>

      {/* Title + Type */}
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium truncate group-hover:text-primary transition-colors">
          {track.title}
        </p>
        <p className="text-xs text-muted-foreground capitalize">
          {track.release_type === 'album_track' ? 'Album track' : 'Singl'}
        </p>
      </div>

      {/* Genre tags */}
      <div className="hidden sm:flex gap-1.5 flex-shrink-0">
        {(track.genre || []).slice(0, 2).map(g => (
          <span key={g} className={cn("text-[10px] px-2 py-0.5 rounded-full", getGenreColor(g))}>
            {g}
          </span>
        ))}
      </div>

      {/* BPM */}
      <div className="w-16 text-right flex-shrink-0">
        <span className="text-xs text-muted-foreground">{formatBpm(track.bpm)}</span>
      </div>

      {/* Duration */}
      <div className="w-12 text-right flex-shrink-0">
        <span className="text-xs text-muted-foreground tabular-nums">{formatDuration(track.duration_seconds)}</span>
      </div>
    </Link>
  );
}