import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { Music, Disc3, FileText } from "lucide-react";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { analyzeMood, MOODS } from "@/lib/agents/socialAgents";

const TYPES = [
  { id: "track", label: "Skladba", icon: Music },
  { id: "album", label: "Album", icon: Disc3 },
  { id: "custom", label: "Vlastní text", icon: FileText }
];

export default function SourceSelector({ value, onChange, mood, setMood, preselectTrackId }) {
  const [tracks, setTracks] = useState([]);
  const [albums, setAlbums] = useState([]);

  useEffect(() => {
    base44.entities.Track.list("-created_date", 200).then(setTracks);
    base44.entities.Album.list("-created_date", 100).then(setAlbums);
  }, []);

  // Preselect track from URL param
  useEffect(() => {
    if (preselectTrackId && tracks.length > 0 && !value.refId) {
      const t = tracks.find(x => x.id === preselectTrackId);
      if (t) {
        const newSource = { type: "track", refId: t.id, title: t.title, lyrics: t.lyrics || "", bpm: t.bpm, genre: t.genre || [] };
        onChange(newSource);
        setMood(analyzeMood(t.lyrics));
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [preselectTrackId, tracks]);

  function pickType(type) {
    onChange({ type, refId: null, title: "", lyrics: "", customText: "" });
  }

  function pickTrack(id) {
    const t = tracks.find(x => x.id === id);
    if (!t) return;
    onChange({ type: "track", refId: t.id, title: t.title, lyrics: t.lyrics || "", bpm: t.bpm, genre: t.genre || [] });
    setMood(analyzeMood(t.lyrics));
  }

  function pickAlbum(id) {
    const a = albums.find(x => x.id === id);
    if (!a) return;
    onChange({ type: "album", refId: a.id, title: a.title, lyrics: a.description || "", genre: a.genre || [] });
    setMood(analyzeMood(a.description));
  }

  function setCustomText(text) {
    onChange({ ...value, type: "custom", customText: text, lyrics: text, title: "Vlastní obsah", bpm: null, genre: [] });
    if (text.length > 30) setMood(analyzeMood(text));
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-2">
        {TYPES.map(t => {
          const Icon = t.icon;
          const active = value.type === t.id;
          return (
            <button
              key={t.id}
              onClick={() => pickType(t.id)}
              className={cn(
                "p-4 rounded-xl border transition-all text-left",
                active
                  ? "bg-primary/10 border-primary/40"
                  : "bg-card/30 border-border/50 hover:border-border"
              )}
            >
              <Icon className={cn("w-5 h-5 mb-2", active ? "text-primary" : "text-muted-foreground")} />
              <p className={cn("text-sm font-medium", active && "text-primary")}>{t.label}</p>
            </button>
          );
        })}
      </div>

      {value.type === "track" && (
        <Select value={value.refId || ""} onValueChange={pickTrack}>
          <SelectTrigger className="bg-card/30 border-border/50">
            <SelectValue placeholder="Vyberte skladbu..." />
          </SelectTrigger>
          <SelectContent>
            {tracks.map(t => (
              <SelectItem key={t.id} value={t.id}>
                {t.title}{t.bpm ? ` · ${Math.round(t.bpm)} BPM` : ""}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}

      {value.type === "album" && (
        <Select value={value.refId || ""} onValueChange={pickAlbum}>
          <SelectTrigger className="bg-card/30 border-border/50">
            <SelectValue placeholder="Vyberte album..." />
          </SelectTrigger>
          <SelectContent>
            {albums.map(a => <SelectItem key={a.id} value={a.id}>{a.title}</SelectItem>)}
          </SelectContent>
        </Select>
      )}

      {value.type === "custom" && (
        <Textarea
          value={value.customText || ""}
          onChange={e => setCustomText(e.target.value)}
          placeholder="Napište vlastní text nebo téma..."
          className="bg-card/30 border-border/50 min-h-[100px]"
        />
      )}

      {(value.title || value.lyrics) && (
        <div className="flex items-center gap-3 flex-wrap pt-2">
          <span className="text-xs text-muted-foreground">Nálada:</span>
          <span className="text-xs px-2.5 py-1 rounded-full bg-primary/10 text-primary border border-primary/20">
            auto: {analyzeMood(value.lyrics)}
          </span>
          <Select value={mood} onValueChange={setMood}>
            <SelectTrigger className="h-7 w-auto bg-card/30 border-border/50 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {MOODS.map(m => <SelectItem key={m} value={m}>{m}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      )}
    </div>
  );
}