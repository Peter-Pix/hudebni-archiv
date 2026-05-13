import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { ArrowLeft, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import CoverUploader from "@/components/add/CoverUploader";
import TapTempo from "@/components/add/TapTempo";
import LyricsEditor from "@/components/lyrics/LyricsEditor";
import { formatLyrics } from "@/lib/lyricsFormatter";
import { GENRE_OPTIONS, KEY_OPTIONS, formatDuration } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import { LYRICS_STATUS, TRACK_STATUS } from "@/lib/statusConfig";

export default function EditTrack() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [title, setTitle] = useState("");
  const [bpm, setBpm] = useState("");
  const [duration, setDuration] = useState(0);
  const [genre, setGenre] = useState([]);
  const [key, setKey] = useState("");
  const [lyrics, setLyrics] = useState("");
  const [lyricsV2, setLyricsV2] = useState("");
  const [lyricsV3, setLyricsV3] = useState("");
  const [coverImage, setCoverImage] = useState("");
  const [trackStatus, setTrackStatus] = useState("idea");
  const [lyricsStatus, setLyricsStatus] = useState("draft");

  useEffect(() => {
    async function load() {
      const tracks = await base44.entities.Track.filter({ id });
      if (tracks.length > 0) {
        const t = tracks[0];
        setTitle(t.title || "");
        setBpm(t.bpm ? t.bpm.toString() : "");
        setDuration(t.duration_seconds || 0);
        setGenre(t.genre || []);
        setKey(t.key || "");
        setLyrics(t.lyrics || "");
        setLyricsV2(t.lyrics_v2 || "");
        setLyricsV3(t.lyrics_v3 || "");
        setCoverImage(t.cover_image || "");
        setTrackStatus(t.track_status || "idea");
        setLyricsStatus(t.lyrics_status || "draft");
      }
      setLoading(false);
    }
    load();
  }, [id]);

  async function save() {
    if (!title.trim()) return;
    setSaving(true);
    await base44.entities.Track.update(id, {
      title: title.trim(),
      bpm: bpm ? parseFloat(bpm) : null,
      genre,
      key: key || null,
      lyrics: lyrics ? formatLyrics(lyrics) : null,
      lyrics_v2: lyricsV2 ? formatLyrics(lyricsV2) : null,
      lyrics_v3: lyricsV3 ? formatLyrics(lyricsV3) : null,
      cover_image: coverImage || null,
      track_status: trackStatus,
      lyrics_status: lyricsStatus,
    });
    navigate(`/track/${id}`);
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-8">
      <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors mb-6">
        <ArrowLeft className="w-4 h-4" />
        Zpět
      </button>

      <h1 className="text-2xl font-bold tracking-tight mb-6">Upravit skladbu</h1>

      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-[auto_1fr] gap-6">
          <CoverUploader value={coverImage} onChange={setCoverImage} />
          <div className="space-y-4">
            <div>
              <Label className="text-xs text-muted-foreground">Název</Label>
              <Input value={title} onChange={e => setTitle(e.target.value)} className="mt-1.5 bg-card/30 border-border/50" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="text-xs text-muted-foreground">BPM</Label>
                <Input type="number" step="0.1" value={bpm} onChange={e => setBpm(e.target.value)} className="mt-1.5 bg-card/30 border-border/50" />
                <div className="mt-2">
                  <TapTempo onBpmDetected={v => setBpm(v.toString())} />
                </div>
              </div>
              <div>
                <Label className="text-xs text-muted-foreground">Délka</Label>
                <div className="mt-1.5 h-9 px-3 flex items-center bg-card/30 border border-border/50 rounded-md text-sm tabular-nums">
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

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <Label className="text-xs text-muted-foreground">Stav výroby</Label>
            <Select value={trackStatus} onValueChange={setTrackStatus}>
              <SelectTrigger className="mt-1.5 bg-card/30 border-border/50"><SelectValue /></SelectTrigger>
              <SelectContent>
                {Object.entries(TRACK_STATUS).map(([k, v]) => <SelectItem key={k} value={k}>{v.label}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-xs text-muted-foreground">Stav textu</Label>
            <Select value={lyricsStatus} onValueChange={setLyricsStatus}>
              <SelectTrigger className="mt-1.5 bg-card/30 border-border/50"><SelectValue /></SelectTrigger>
              <SelectContent>
                {Object.entries(LYRICS_STATUS).map(([k, v]) => <SelectItem key={k} value={k}>{v.label}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        </div>

        <LyricsEditor
          lyrics={lyrics}
          lyricsV2={lyricsV2}
          lyricsV3={lyricsV3}
          onChange={(field, val) => {
            if (field === 'lyrics') setLyrics(val);
            else if (field === 'lyrics_v2') setLyricsV2(val);
            else setLyricsV3(val);
          }}
        />

        <Button onClick={save} disabled={!title.trim() || saving} className="w-full">
          {saving ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
          Uložit změny
        </Button>
      </div>
    </div>
  );
}