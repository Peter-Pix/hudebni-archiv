import { useEffect, useState } from "react";
import { Music, Clock } from "lucide-react";
import { getRecent } from "@/lib/recentTracks.js";

export default function RecentTracksList({ tracks, albums, onPickTrack, onPickAlbum }) {
  const [recent, setRecent] = useState(getRecent());

  useEffect(() => {
    const h = () => setRecent(getRecent());
    window.addEventListener("recent_tracks_changed", h);
    return () => window.removeEventListener("recent_tracks_changed", h);
  }, []);

  const enriched = recent
    .map(r => {
      if (r.kind === "album") {
        const a = albums.find(x => x.id === r.id);
        return a ? { ...r, data: a } : null;
      }
      const t = tracks.find(x => x.id === r.id);
      return t ? { ...r, data: t } : null;
    })
    .filter(Boolean)
    .slice(0, 5);

  if (enriched.length === 0) {
    return (
      <p className="text-[11px] text-muted-foreground/60 italic">
        Otevři skladbu nebo album a objeví se tu pro rychlý přístup.
      </p>
    );
  }

  return (
    <div className="space-y-1">
      {enriched.map(r => (
        <button
          key={r.id}
          onClick={() => r.kind === "album" ? onPickAlbum(r.data) : onPickTrack(r.data)}
          className="w-full flex items-center gap-2 p-1.5 rounded-md hover:bg-card/60 text-left transition-colors group"
        >
          <Music className="w-3 h-3 text-muted-foreground shrink-0" />
          <span className="text-xs truncate flex-1 group-hover:text-foreground">{r.title}</span>
          <Clock className="w-2.5 h-2.5 text-muted-foreground/40" />
        </button>
      ))}
    </div>
  );
}