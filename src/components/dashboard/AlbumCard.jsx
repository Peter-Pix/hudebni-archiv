import { Link } from "react-router-dom";
import { Disc3 } from "lucide-react";
import { formatTotalDuration } from "@/lib/formatters";

export default function AlbumCard({ album, trackCount, totalDuration }) {
  return (
    <Link
      to={`/album/${album.id}`}
      className="group bg-card/40 backdrop-blur-sm border border-border/50 rounded-xl p-4 hover:border-primary/30 hover:bg-card/60 transition-all duration-300"
    >
      <div className="aspect-square rounded-lg overflow-hidden bg-muted mb-3 relative">
        {album.cover_image ? (
          <img src={album.cover_image} alt="" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <Disc3 className="w-10 h-10 text-muted-foreground" />
          </div>
        )}
      </div>
      <h3 className="font-semibold text-sm truncate group-hover:text-primary transition-colors">{album.title}</h3>
      <p className="text-xs text-muted-foreground mt-0.5">
        {trackCount} {trackCount === 1 ? 'skladba' : trackCount < 5 ? 'skladby' : 'skladeb'} · {formatTotalDuration(totalDuration)}
      </p>
    </Link>
  );
}