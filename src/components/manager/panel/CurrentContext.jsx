import { Disc3, Music } from "lucide-react";
import TrackStatusBadge from "@/components/TrackStatusBadge";

// Shows the currently focused track/album (last picked) with light meta.
export default function CurrentContext({ current, albums }) {
  if (!current) {
    return (
      <p className="text-[11px] text-muted-foreground/60 italic">
        Klikni na skladbu nebo album a Billy se na něj zaměří.
      </p>
    );
  }

  const isAlbum = current.kind === "album";
  const data = current.data;
  const album = !isAlbum && data.album_id ? albums.find(a => a.id === data.album_id) : null;

  return (
    <div className="bg-card/40 border border-border/40 rounded-lg p-2.5 space-y-2">
      <div className="flex items-start gap-2">
        {isAlbum
          ? <Disc3 className="w-3.5 h-3.5 text-primary mt-0.5 shrink-0" />
          : <Music className="w-3.5 h-3.5 text-primary mt-0.5 shrink-0" />}
        <div className="flex-1 min-w-0">
          <p className="text-xs font-semibold truncate">{data.title}</p>
          <p className="text-[10px] text-muted-foreground uppercase tracking-wider">
            {isAlbum ? "Album" : "Track"}
          </p>
        </div>
      </div>

      {!isAlbum && (
        <div className="flex items-center gap-1.5 flex-wrap">
          <TrackStatusBadge status={data.track_status || "idea"} kind="track" />
          <TrackStatusBadge status={data.lyrics_status || "draft"} kind="lyrics" />
          {data.lyrics_score != null && (
            <span className="text-[10px] text-muted-foreground bg-muted/40 px-1.5 rounded">
              {data.lyrics_score}/100
            </span>
          )}
        </div>
      )}

      {album && (
        <p className="text-[10px] text-muted-foreground truncate">
          Z alba: <span className="text-foreground/70">{album.title}</span>
        </p>
      )}
    </div>
  );
}