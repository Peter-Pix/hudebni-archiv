import { Link } from "react-router-dom";
import { Disc3 } from "lucide-react";
import { formatTotalDuration } from "@/lib/formatters";

export default function AlbumCard({ album, trackCount, totalDuration }) {
  return (
    <Link
      to={`/album/${album.id}`}
      className="group"
    >
      <div className="aspect-square rounded-2xl overflow-hidden bg-muted mb-2.5 relative shadow-sm">
        {album.cover_image ? (
          <img src={album.cover_image} alt="" className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500" />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <Disc3 className="w-9 h-9 text-muted-foreground/50" />
          </div>
        )}
      </div>
      <h3 className="font-medium text-sm truncate group-hover:text-primary transition-colors">{album.title}</h3>
      <p className="text-xs text-muted-foreground/70 mt-0.5">
        {trackCount} {trackCount === 1 ? 'skladba' : trackCount < 5 ? 'skladby' : 'skladeb'} · {formatTotalDuration(totalDuration)}
      </p>
    </Link>
  );
}