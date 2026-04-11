import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { ArrowLeft, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import AudioUploader from "@/components/add/AudioUploader";
import CoverUploader from "@/components/add/CoverUploader";
import TapTempo from "@/components/add/TapTempo";
import { GENRE_OPTIONS, KEY_OPTIONS, formatDuration } from "@/lib/formatters";
import { cn } from "@/lib/utils";

export default function AddAlbumTrack() {
  const { albumId } = useParams();
  const navigate = useNavigate();
  const [album, setAlbum] = useState(null);
  const [existingTracks, setExistingTracks] = useState([]);

  const [title, setTitle] = useState("");
  const [bpm, setBpm] = useState("");
  const [duration, setDuration] = useState(0);
  const [genre, setGenre] = useState([]);
  const [key, setKey] = useState("");
  const [lyrics, setLyrics] = useState("");
  const [coverImage, setCoverImage] = useState("");
  const [audioFile, setAudioFile] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    async function load() {
      const [albums, tracks] = await Promise.all([
        base44.entities.Album.filter({ id: albumId }),
        base44.entities.Track.filter({ album_id: albumId }),
      ]);
      if (albums.length > 0) {
        setAlbum(albums[0]);
        if (albums[0].cover_image) setCoverImage(albums[0].cover_image);
      }
      setExistingTracks(tracks);
    }
    load();
  }, [albumId]);

  function handleFileProcessed({ bpm: detectedBpm, duration: dur, fileUrl, key: detectedKey }) {
    setBpm(detectedBpm.toString());
    setDuration(dur);
    setAudioFile(fileUrl);
    if (detectedKey) setKey(detectedKey);
  }

  async function save() {
    if (!title.trim()) return;
    setSaving(true);
    await base44.entities.Track.create({
      title: title.trim(),
      bpm: bpm ? parseFloat(bpm) : null,
      duration_seconds: duration || null,
      genre,
      key: key || null,
      lyrics: lyrics || null,
      cover_image: coverImage || null,
      audio_file: audioFile || null,
      release_type: 'album_track',
      album_id: albumId,
      track_number: existingTracks.length + 1,
    });
    navigate(`/album/${albumId}`);
  }

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-8">
      <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors mb-6">
        <ArrowLeft className="w-4 h-4" />
        Zpět do alba {album?.title && `"${album.title}"`}
      </button>

      <h1 className="text-2xl font-bold tracking-tight mb-6">Přidat skladbu do alba</h1>

      <div className="space-y-6">
        <AudioUploader
          onFileProcessed={handleFileProcessed}
          isProcessing={isProcessing}
          setIsProcessing={setIsProcessing}
          onTitleDetected={v => { if (!title) setTitle(v); }}
        />

        <div className="grid grid-cols-1 sm:grid-cols-[auto_1fr] gap-6">
          <CoverUploader value={coverImage} onChange={setCoverImage} />
          <div className="space-y-4">
            <div>
              <Label className="text-xs text-muted-foreground">Název skladby</Label>
              <Input value={title} onChange={e => setTitle(e.target.value)} placeholder="Název..." className="mt-1.5 bg-card/30 border-border/50" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="text-xs text-muted-foreground">BPM</Label>
                <Input type="number" step="0.1" value={bpm} onChange={e => setBpm(e.target.value)} placeholder="120" className="mt-1.5 bg-card/30 border-border/50" />
                <div className="mt-2">
                  <TapTempo onBpmDetected={v => setBpm(v.toString())} />
                </div>
              </div>
              <div>
                <Label className="text-xs text-muted-foreground">Délka</Label>
                <div className="mt-1.5 h-9 px-3 flex items-center bg-card/30 border border-border/50 rounded-md text-sm">
                  {duration > 0 ? formatDuration(duration) : '—'}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div>
          <Label className="text-xs text-muted-foreground">Tónina</Label>
          <Select value={key} onValueChange={setKey}>
            <SelectTrigger className="mt-1.5 bg-card/30 border-border/50">
              <SelectValue placeholder="Vyberte tóninu" />
            </SelectTrigger>
            <SelectContent>
              {KEY_OPTIONS.map(k => <SelectItem key={k} value={k}>{k}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>

        <div>
          <Label className="text-xs text-muted-foreground">Žánry</Label>
          <div className="flex flex-wrap gap-2 mt-2">
            {GENRE_OPTIONS.map(g => (
              <button
                type="button"
                key={g}
                onClick={() => setGenre(prev => prev.includes(g) ? prev.filter(x => x !== g) : [...prev, g])}
                className={cn(
                  "text-xs px-3 py-1.5 rounded-full border transition-colors",
                  genre.includes(g)
                    ? "bg-primary/20 border-primary/40 text-primary"
                    : "border-border/50 text-muted-foreground hover:text-foreground hover:border-border"
                )}
              >
                {g}
              </button>
            ))}
          </div>
        </div>

        <div>
          <Label className="text-xs text-muted-foreground">Text písně</Label>
          <Textarea value={lyrics} onChange={e => setLyrics(e.target.value)} placeholder="Vložte text písně..." className="mt-1.5 bg-card/30 border-border/50 min-h-[120px]" />
        </div>

        <Button onClick={save} disabled={!title.trim() || saving} className="w-full">
          {saving ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
          Přidat skladbu
        </Button>
      </div>
    </div>
  );
}