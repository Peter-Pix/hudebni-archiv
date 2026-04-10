import { useState, useEffect, useMemo } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { ArrowLeft, Disc3, Plus, Trash2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatTotalDuration } from "@/lib/formatters";
import TrackRow from "@/components/dashboard/TrackRow";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger
} from "@/components/ui/alert-dialog";

export default function AlbumDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [album, setAlbum] = useState(null);
  const [tracks, setTracks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    async function load() {
      const [albums, allTracks] = await Promise.all([
        base44.entities.Album.filter({ id }),
        base44.entities.Track.filter({ album_id: id }, 'track_number'),
      ]);
      if (albums.length > 0) setAlbum(albums[0]);
      setTracks(allTracks);
      setLoading(false);
    }
    load();
  }, [id]);

  const totalDuration = useMemo(() => 
    tracks.reduce((sum, t) => sum + (t.duration_seconds || 0), 0), [tracks]
  );

  async function handleDelete() {
    setDeleting(true);
    // Delete all album tracks first
    for (const t of tracks) {
      await base44.entities.Track.delete(t.id);
    }
    await base44.entities.Album.delete(album.id);
    navigate('/');
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!album) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-8 text-center">
        <p className="text-muted-foreground">Album nebylo nalezeno</p>
        <Link to="/" className="text-primary text-sm mt-2 inline-block hover:underline">Zpět na dashboard</Link>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-sm text-muted-foreground mb-6">
        <button onClick={() => navigate(-1)} className="hover:text-foreground transition-colors">
          <ArrowLeft className="w-4 h-4" />
        </button>
        <Link to="/" className="hover:text-foreground transition-colors">Diskografie</Link>
        <span>/</span>
        <span className="text-foreground">{album.title}</span>
      </div>

      {/* Hero */}
      <div className="flex flex-col sm:flex-row gap-6 mb-8">
        <div className="w-40 h-40 sm:w-48 sm:h-48 rounded-2xl overflow-hidden bg-muted flex-shrink-0 mx-auto sm:mx-0">
          {album.cover_image ? (
            <img src={album.cover_image} alt="" className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <Disc3 className="w-12 h-12 text-muted-foreground/50" />
            </div>
          )}
        </div>

        <div className="flex-1 min-w-0">
          <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Album</p>
          <h1 className="text-3xl font-bold tracking-tight mb-2">{album.title}</h1>
          <p className="text-sm text-muted-foreground">
            {tracks.length} {tracks.length === 1 ? 'skladba' : tracks.length < 5 ? 'skladby' : 'skladeb'} · {formatTotalDuration(totalDuration)}
          </p>
          {album.description && (
            <p className="text-sm text-foreground/70 mt-3">{album.description}</p>
          )}
        </div>
      </div>

      {/* Track list */}
      <div className="mb-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Skladby</h3>
          <Link
            to={`/album/${album.id}/add-track`}
            className="flex items-center gap-1.5 text-xs text-primary hover:underline"
          >
            <Plus className="w-3.5 h-3.5" />
            Přidat skladbu
          </Link>
        </div>
        {tracks.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">
            <Disc3 className="w-10 h-10 mx-auto mb-2 opacity-30" />
            <p className="text-sm">Album zatím nemá žádné skladby</p>
          </div>
        ) : (
          <div className="space-y-1">
            {tracks.map((track, i) => (
              <TrackRow key={track.id} track={track} index={i} />
            ))}
          </div>
        )}
      </div>

      {/* Actions */}
      <div className="flex items-center gap-3 pt-4 border-t border-border/30">
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="outline" size="sm" className="text-destructive hover:text-destructive">
              <Trash2 className="w-3.5 h-3.5 mr-2" />
              Smazat album
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Smazat album?</AlertDialogTitle>
              <AlertDialogDescription>Album i všechny jeho skladby budou trvale odstraněny.</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Zrušit</AlertDialogCancel>
              <AlertDialogAction onClick={handleDelete} disabled={deleting} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                {deleting ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Smazat'}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </div>
  );
}