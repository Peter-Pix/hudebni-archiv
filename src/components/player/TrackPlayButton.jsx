import { Play, Pause } from "lucide-react";
import { useTrackPlayback } from "@/lib/player/usePlayer";
import { cn } from "@/lib/utils";

/**
 * Universal play button for any track row/card.
 * If the track is the current one, it toggles play/pause; otherwise it starts a single-track session.
 *
 * @param {Object} track     Track entity (must have audio_file)
 * @param {Function} onPlay  Optional: override default playTrack with custom action
 *                            (e.g. play full album context). Receives no args.
 */
export default function TrackPlayButton({ track, onPlay, size = 'sm', className }) {
  const { isCurrent, isPlaying, playTrack, togglePlay } = useTrackPlayback(track?.id);
  if (!track?.audio_file) return null;

  const handle = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (isCurrent) {
      togglePlay();
    } else if (onPlay) {
      onPlay();
    } else {
      playTrack(track);
    }
  };

  const sizeCls = size === 'lg' ? "w-12 h-12" : size === 'md' ? "w-10 h-10" : "w-8 h-8";
  const iconCls = size === 'lg' ? "w-5 h-5" : size === 'md' ? "w-4 h-4" : "w-3.5 h-3.5";

  return (
    <button
      onClick={handle}
      className={cn(
        sizeCls,
        "rounded-full bg-primary text-primary-foreground flex items-center justify-center shadow-lg shadow-primary/30 hover:scale-105 active:scale-95 transition-transform",
        className
      )}
    >
      {isCurrent && isPlaying
        ? <Pause className={cn(iconCls, "fill-current")} />
        : <Play className={cn(iconCls, "fill-current ml-0.5")} />
      }
    </button>
  );
}