import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { ArrowLeft, Loader2, PenLine } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import AudioUploader from "@/components/add/AudioUploader";
import CoverUploader from "@/components/add/CoverUploader";
import TapTempo from "@/components/add/TapTempo";
import { GENRE_OPTIONS, KEY_OPTIONS } from "@/lib/formatters";
import { formatDuration } from "@/lib/formatters";
import { cn } from "@/lib/utils";

export default function AddContent() {
  const navigate = useNavigate();
  const [tab, setTab] = useState("single");
  
  // Single state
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

  // Album state
  const [albumTitle, setAlbumTitle] = useState("");
  const [albumCover, setAlbumCover] = useState("");
  const [albumGenre, setAlbumGenre] = useState([]);
  const [albumReleaseDate, setAlbumReleaseDate] = useState("");
  const [albumDescription, setAlbumDescription] = useState("");
  const [albumSaving, setAlbumSaving] = useState(false);

  function handleFileProcessed({ bpm: detectedBpm, duration: dur, fileUrl, key: detectedKey }) {
    setBpm(detectedBpm.toString());
    setDuration(dur);
    setAudioFile(fileUrl);
    if (detectedKey) setKey(detectedKey);
  }

  function toggleGenre(g, list, setList) {
    setList(prev => prev.includes(g) ? prev.filter(x => x !== g) : [...prev, g]);
  }

  async function saveSingle() {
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
      release_type: 'single',
    });
    navigate('/');
  }

  async function saveAlbum() {
    if (!albumTitle.trim()) return;
    setAlbumSaving(true);
    const album = await base44.entities.Album.create({
      title: albumTitle.trim(),
      cover_image: albumCover || null,
      genre: albumGenre,
      release_date: albumReleaseDate || null,
      description: albumDescription || null,
    });
    navigate(`/album/${album.id}`);
  }

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-8">
      <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors mb-6">
        <ArrowLeft className="w-4 h-4" />
        Zpět
      </button>

      <div className="flex items-center justify-between mb-6 gap-3 flex-wrap">
        <h1 className="text-2xl font-bold tracking-tight">Nový obsah</h1>
        <Button variant="outline" size="sm" onClick={() => navigate('/lyric-studio')} className="gap-1.5">
          <PenLine className="w-3.5 h-3.5" />
          Začít v Textovém Studiu
        </Button>
      </div>

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="mb-6 bg-muted/50">
          <TabsTrigger value="single">Singl</TabsTrigger>
          <TabsTrigger value="album">Album</TabsTrigger>
        </TabsList>

        <TabsContent value="single" className="space-y-6">
          {/* Audio Upload */}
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
                  <Input
                    type="number"
                    step="0.1"
                    value={bpm}
                    onChange={e => setBpm(e.target.value)}
                    placeholder="120"
                    className="mt-1.5 bg-card/30 border-border/50"
                  />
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

          {/* Key */}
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

          {/* Genres */}
          <div>
            <Label className="text-xs text-muted-foreground">Žánry</Label>
            <div className="flex flex-wrap gap-2 mt-2">
              {GENRE_OPTIONS.map(g => (
                <button
                  type="button"
                  key={g}
                  onClick={() => toggleGenre(g, genre, setGenre)}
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

          {/* Lyrics */}
          <div>
            <Label className="text-xs text-muted-foreground">Text písně</Label>
            <Textarea
              value={lyrics}
              onChange={e => setLyrics(e.target.value)}
              placeholder="Vložte text písně..."
              className="mt-1.5 bg-card/30 border-border/50 min-h-[120px]"
            />
          </div>

          <Button onClick={saveSingle} disabled={!title.trim() || saving} className="w-full">
            {saving ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
            Uložit singl
          </Button>
        </TabsContent>

        <TabsContent value="album" className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-[auto_1fr] gap-6">
            <CoverUploader value={albumCover} onChange={setAlbumCover} />
            <div className="space-y-4">
              <div>
                <Label className="text-xs text-muted-foreground">Název alba</Label>
                <Input value={albumTitle} onChange={e => setAlbumTitle(e.target.value)} placeholder="Název alba..." className="mt-1.5 bg-card/30 border-border/50" />
              </div>
              <div>
                <Label className="text-xs text-muted-foreground">Datum vydání</Label>
                <Input type="date" value={albumReleaseDate} onChange={e => setAlbumReleaseDate(e.target.value)} className="mt-1.5 bg-card/30 border-border/50" />
              </div>
            </div>
          </div>

          {/* Genres */}
          <div>
            <Label className="text-xs text-muted-foreground">Žánry</Label>
            <div className="flex flex-wrap gap-2 mt-2">
              {GENRE_OPTIONS.map(g => (
                <button
                  type="button"
                  key={g}
                  onClick={() => toggleGenre(g, albumGenre, setAlbumGenre)}
                  className={cn(
                    "text-xs px-3 py-1.5 rounded-full border transition-colors",
                    albumGenre.includes(g)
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
            <Label className="text-xs text-muted-foreground">Popis</Label>
            <Textarea
              value={albumDescription}
              onChange={e => setAlbumDescription(e.target.value)}
              placeholder="Popis alba..."
              className="mt-1.5 bg-card/30 border-border/50"
            />
          </div>

          <Button onClick={saveAlbum} disabled={!albumTitle.trim() || albumSaving} className="w-full">
            {albumSaving ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
            Vytvořit album
          </Button>
        </TabsContent>
      </Tabs>
    </div>
  );
}