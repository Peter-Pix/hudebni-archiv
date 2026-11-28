import { useState, useEffect, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import TrackRating from "@/components/TrackRating";
import { getScoreColor, TRACK_STATUS, TRACK_STATUS_DOT } from "@/lib/statusConfig";
import { Music, Play, Pause, GripVertical, MoreVertical, Pencil, ListMusic, Megaphone, Trash2, Plus, Check } from "lucide-react";
import { formatDuration, formatBpm } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import { useTrackPlayback } from "@/lib/player/usePlayer";

export default function TrackCard({ track, index, dragHandle, onDelete, onAddToPlaylist, onRatingChange, onPlay, selectable, selected, onToggleSelect }) {
  const [rating, setRating] = useState(track.rating || null);
  const { isCurrent, isPlaying: playing, playTrack, togglePlay, addToQueue, playNext } = useTrackPlayback(track.id);

  function handleRating(v) {
    setRating(v);
    onRatingChange?.(track.id, v);
  }
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    function handleClick(e) {
      if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false);
    }
    if (menuOpen) document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [menuOpen]);

  function handlePlay(e) {
    e.preventDefault();
    e.stopPropagation();
    if (!track.audio_file) return;
    if (isCurrent) togglePlay();
    else if (onPlay) onPlay();
    else playTrack(track);
  }

  const status = TRACK_STATUS[track.track_status || "idea"];
  const dotColor = TRACK_STATUS_DOT[track.track_status || "idea"];

  return (
    <div className={cn(
      "group relative flex items-center gap-3 pl-4 pr-3 py-2.5 rounded-xl hover:bg-card/50 transition-colors duration-200",
      selected && "bg-primary/10"
    )}>
      {/* Subtle status indicator — left edge */}
      <span
        title={status?.label}
        className={cn("absolute left-1 top-1/2 -translate-y-1/2 w-1 h-6 rounded-full", dotColor)}
      />
      {selectable && (
        <button
          onClick={(e) => { e.preventDefault(); e.stopPropagation(); onToggleSelect?.(track); }}
          className={cn(
            "w-5 h-5 rounded-md border flex items-center justify-center flex-shrink-0 transition-colors",
            selected ? "bg-primary border-primary text-primary-foreground" : "border-border/60 hover:border-primary/60"
          )}
        >
          {selected && <Check className="w-3 h-3" />}
        </button>
      )}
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
            className="absolute inset-0 bg-black/50 flex items-center justify-center opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity"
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
          isCurrent ? "text-primary" : "group-hover:text-primary"
        )}>
          {track.title}
        </p>
        <p className="text-[11px] text-muted-foreground/70">
          {status?.label}
        </p>
      </Link>

      {/* Score */}
      {track.lyrics_score != null && (
        <div className={cn("hidden sm:flex items-center justify-center w-8 text-xs font-medium tabular-nums flex-shrink-0", getScoreColor(track.lyrics_score).split(" ")[0])}>
          {track.lyrics_score}
        </div>
      )}

      {/* BPM */}
      <div className="w-12 text-right flex-shrink-0 hidden md:block">
        <span className="text-xs text-muted-foreground/70 tabular-nums">{formatBpm(track.bpm)}</span>
      </div>

      {/* Rating */}
      <TrackRating trackId={track.id} value={rating} onChange={handleRating} />

      {/* Duration */}
      <div className="w-11 text-right flex-shrink-0">
        <span className="text-xs text-muted-foreground/70 tabular-nums">{formatDuration(track.duration_seconds)}</span>
      </div>

      {/* 3-dot menu */}
      {(onDelete || onAddToPlaylist) && (
        <div className="relative flex-shrink-0" ref={menuRef}>
          <button
            onClick={e => { e.preventDefault(); setMenuOpen(v => !v); }}
            className="w-7 h-7 flex items-center justify-center rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors opacity-100 md:opacity-0 md:group-hover:opacity-100"
          >
            <MoreVertical className="w-4 h-4" />
          </button>
          {menuOpen && (
            <div className="absolute right-0 top-8 z-30 bg-card border border-border/50 rounded-xl shadow-xl overflow-hidden min-w-[160px]">
              <button onClick={() => { navigate(`/track/${track.id}`); setMenuOpen(false); }}
                className="flex items-center gap-2.5 w-full px-3 py-2 text-sm hover:bg-muted/50 transition-colors text-left">
                <Music className="w-3.5 h-3.5" /> Otevřít detail
              </button>
              <button onClick={() => { navigate(`/track/${track.id}/edit`); setMenuOpen(false); }}
                className="flex items-center gap-2.5 w-full px-3 py-2 text-sm hover:bg-muted/50 transition-colors text-left">
                <Pencil className="w-3.5 h-3.5" /> Upravit
              </button>
              {track.audio_file && (
                <>
                  <button onClick={() => { playNext(track); setMenuOpen(false); }}
                    className="flex items-center gap-2.5 w-full px-3 py-2 text-sm hover:bg-muted/50 transition-colors text-left">
                    <Plus className="w-3.5 h-3.5" /> Přehrát dále
                  </button>
                  <button onClick={() => { addToQueue(track); setMenuOpen(false); }}
                    className="flex items-center gap-2.5 w-full px-3 py-2 text-sm hover:bg-muted/50 transition-colors text-left">
                    <ListMusic className="w-3.5 h-3.5" /> Přidat do fronty
                  </button>
                </>
              )}
              {onAddToPlaylist && (
                <button onClick={() => { onAddToPlaylist(track.id); setMenuOpen(false); }}
                  className="flex items-center gap-2.5 w-full px-3 py-2 text-sm hover:bg-muted/50 transition-colors text-left">
                  <ListMusic className="w-3.5 h-3.5" /> Přidat do playlistu
                </button>
              )}
              <button onClick={() => { navigate(`/track/${track.id}`, { state: { openPromo: true } }); setMenuOpen(false); }}
                className="flex items-center gap-2.5 w-full px-3 py-2 text-sm hover:bg-muted/50 transition-colors text-left">
                <Megaphone className="w-3.5 h-3.5" /> Promo materiály
              </button>
              {onDelete && (
                <>
                  <div className="h-px bg-border/30 mx-2" />
                  <button onClick={() => { onDelete(track.id); setMenuOpen(false); }}
                    className="flex items-center gap-2.5 w-full px-3 py-2 text-sm text-destructive hover:bg-destructive/10 transition-colors text-left">
                    <Trash2 className="w-3.5 h-3.5" /> Odebrat ze sestavy
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}