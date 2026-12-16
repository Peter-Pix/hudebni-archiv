import { useState, useEffect } from "react";
import TrackAudioSection from "@/components/track/TrackAudioSection";
import TrackNotes from "@/components/track/TrackNotes";
import { useParams, useNavigate, Link } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { ArrowLeft, Music, Activity, Clock, Tag, KeyRound, Pencil, Trash2, Loader2, ListMusic, Megaphone, PenLine, Share2 } from "lucide-react";
import TrackPromoModal from "@/components/ai/TrackPromoModal";
import LyricsViewer from "@/components/lyrics/LyricsViewer";
import TrackSocialSection from "@/components/social/TrackSocialSection";
import TrackStatusBadge from "@/components/TrackStatusBadge";
import LyricsRatingPanel from "@/components/LyricsRatingPanel";
import TrackAITool from "@/components/track/TrackAITool";
import Advisor from "@/components/Advisor.jsx";
import AddToPlaylistModal from "@/components/playlist/AddToPlaylistModal";
import ShareSoonModal from "@/components/track/ShareSoonModal";
import { recordRecent } from "@/lib/recentTracks.js";
import { Button } from "@/components/ui/button";
import { formatDuration, formatBpm, getGenreColor } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger
} from "@/components/ui/alert-dialog";

export default function TrackDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [track, setTrack] = useState(null);
  const [album, setAlbum] = useState(null);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);
  const [showPlaylist, setShowPlaylist] = useState(false);
  const [showPromo, setShowPromo] = useState(false);
  const [showShare, setShowShare] = useState(false);

  useEffect(() => {
    async function load() {
      const tracks = await base44.entities.Track.filter({ id });
      if (tracks.length > 0) {
        const t = tracks[0];
        setTrack(t);
        recordRecent(t.id, t.title, "track");
        if (t.album_id) {
          const albums = await base44.entities.Album.filter({ id: t.album_id });
          if (albums.length > 0) setAlbum(albums[0]);
        }
      }
      setLoading(false);
    }
    load();
  }, [id]);

  async function handleDelete() {
    setDeleting(true);
    await base44.entities.Track.delete(track.id);
    if (album) navigate(`/album/${album.id}`);
    else navigate('/');
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!track) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-8 text-center">
        <p className="text-muted-foreground">Skladba nebyla nalezena</p>
        <Link to="/" className="text-primary text-sm mt-2 inline-block hover:underline">Zpět na dashboard</Link>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 relative">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-sm text-muted-foreground mb-6">
        <button onClick={() => navigate(-1)} className="hover:text-foreground transition-colors">
          <ArrowLeft className="w-4 h-4" />
        </button>
        <Link to="/" className="hover:text-foreground transition-colors">Diskografie</Link>
        {album && (
          <>
            <span>/</span>
            <Link to={`/album/${album.id}`} className="hover:text-foreground transition-colors">{album.title}</Link>
          </>
        )}
        <span>/</span>
        <span className="text-foreground">{track.title}</span>
      </div>

      {/* Actions — top */}
      <div className="flex items-center gap-2 flex-wrap mb-6">
        <Button size="sm" onClick={() => navigate(`/lyric-studio/${track.id}`)} className="gap-1.5">
          <PenLine className="w-3.5 h-3.5" />
          Textové Studio
        </Button>
        <Button variant="outline" size="sm" onClick={() => setShowPromo(true)}>
          <Megaphone className="w-3.5 h-3.5 mr-2" />
          Promo
        </Button>
        <Button variant="outline" size="sm" onClick={() => setShowPlaylist(true)}>
          <ListMusic className="w-3.5 h-3.5 mr-2" />
          Do playlistu
        </Button>
        <Button variant="outline" size="sm" onClick={() => setShowShare(true)}>
          <Share2 className="w-3.5 h-3.5 mr-2" />
          Sdílet
        </Button>
        <Button variant="outline" size="sm" onClick={() => navigate(`/track/${track.id}/edit`)}>
          <Pencil className="w-3.5 h-3.5 mr-2" />
          Upravit
        </Button>
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="outline" size="sm" className="text-destructive hover:text-destructive ml-auto">
              <Trash2 className="w-3.5 h-3.5 mr-2" />
              Smazat
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Smazat skladbu?</AlertDialogTitle>
              <AlertDialogDescription>Tato akce je nevratná.</AlertDialogDescription>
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

      {/* Hero */}
      <div className="flex flex-col sm:flex-row gap-6 mb-8">
        <div className="relative w-40 h-40 sm:w-48 sm:h-48 rounded-2xl overflow-hidden bg-muted flex-shrink-0 mx-auto sm:mx-0">
          {track.cover_image ? (
            <img src={track.cover_image} alt="" className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <Music className="w-12 h-12 text-muted-foreground/50" />
            </div>
          )}

        </div>

        <div className="flex-1 min-w-0">
          <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">
            {track.release_type === 'album_track' ? 'Album Track' : 'Singl'}
          </p>
          <h1 className="text-3xl font-bold tracking-tight mb-2">{track.title}</h1>
          <div className="flex items-center gap-2 mb-4 flex-wrap">
            <TrackStatusBadge status={track.track_status || "idea"} kind="track" />
            <TrackStatusBadge status={track.lyrics_status || "draft"} kind="lyrics" />
          </div>
          
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <StatBadge icon={Activity} label="BPM" value={formatBpm(track.bpm)} />
            <StatBadge icon={Clock} label="Délka" value={formatDuration(track.duration_seconds)} />
            <StatBadge icon={KeyRound} label="Tónina" value={track.key || '—'} />
            <StatBadge icon={Tag} label="Žánry" value={(track.genre || []).length.toString()} />
          </div>
        </div>
      </div>

      {/* Audio & stems */}
      <div className="mb-6">
        <TrackAudioSection track={track} onUpdated={async () => {
          const tracks = await base44.entities.Track.filter({ id: track.id });
          if (tracks.length > 0) setTrack(tracks[0]);
        }} />
      </div>

      {/* Genre tags */}
      {(track.genre || []).length > 0 && (
        <div className="mb-6">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">Žánry</h3>
          <div className="flex flex-wrap gap-2">
            {track.genre.map(g => (
              <span key={g} className={cn("text-xs px-3 py-1.5 rounded-full", getGenreColor(g))}>{g}</span>
            ))}
          </div>
        </div>
      )}

      {/* Lyrics */}
      {track.lyrics && (
        <LyricsViewer track={track} />
      )}

      {/* Lyrics rating */}
      {track.lyrics && (
        <div className="mb-6">
          <LyricsRatingPanel track={track} onUpdated={async () => {
            const tracks = await base44.entities.Track.filter({ id: track.id });
            if (tracks.length > 0) setTrack(tracks[0]);
          }} />
        </div>
      )}

      {/* AI mini-tool */}
      <div className="mb-6">
        <TrackAITool track={track} onUpdated={async () => {
          const tracks = await base44.entities.Track.filter({ id: track.id });
          if (tracks.length > 0) setTrack(tracks[0]);
        }} />
      </div>

      <Advisor context={`Skladba: "${track.title}", stav textu: ${track.lyrics_status || 'draft'}, skóre: ${track.lyrics_score ?? 'neohodnoceno'}`} />
      

      {/* Social content */}
      <TrackSocialSection trackId={track.id} releaseDate={track.release_date || ""} />

      {/* Notes */}
      <TrackNotes trackId={track.id} audioUrl={track.audio_file} />

      {showPlaylist && (
        <AddToPlaylistModal trackId={track.id} onClose={() => setShowPlaylist(false)} />
      )}
      {showPromo && (
        <TrackPromoModal track={track} onClose={() => setShowPromo(false)} />
      )}
      <ShareSoonModal open={showShare} onClose={() => setShowShare(false)} />
    </div>
  );
}

function StatBadge({ icon: Icon, label, value }) {
  return (
    <div className="bg-card/40 border border-border/30 rounded-xl p-3">
      <div className="flex items-center gap-1.5 mb-1">
        <Icon className="w-3.5 h-3.5 text-muted-foreground" />
        <span className="text-[10px] text-muted-foreground uppercase tracking-wider">{label}</span>
      </div>
      <p className="text-sm font-semibold">{value}</p>
    </div>
  );
}