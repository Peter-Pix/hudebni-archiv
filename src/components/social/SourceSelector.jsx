import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { Music, Disc3, FileText } from "lucide-react";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { cn } from "@/lib/utils";

const TYPES = [
  { id: "track", label: "Skladba", icon: Music },
  { id: "album", label: "Album", icon: Disc3 },
  { id: "custom", label: "Vlastní text", icon: FileText }
];

export default function SourceSelector({ value, onChange, preselectTrackId }) {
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
        const newSource = { type: "track", refId: t.id, title: t.title, lyrics: t.lyrics || "", bpm: t.bpm, genre: t.genre || [], ai_brief: t.ai_brief };
        onChange(newSource);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [preselectTrackId, tracks]);

  function pickType(type) {
    onChange({ type, refId: null, title: "", lyrics: "" });
  }

  function pickTrack(id) {
    const t = tracks.find(x => x.id === id);
    if (!t) return;
    onChange({ type: "track", refId: t.id, title: t.title, lyrics: t.lyrics || "", bpm: t.bpm, genre: t.genre || [], ai_brief: t.ai_brief });
  }

  function pickAlbum(id) {
    const a = albums.find(x => x.id === id);
    if (!a) return;
    onChange({ type: "album", refId: a.id, title: a.title, lyrics: a.description || "", genre: a.genre || [] });
  }

  function setCustomText(text) {
    onChange({ ...value, type: "custom", lyrics: text, title: "Vlastní obsah", bpm: null, genre: [] });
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
          value={value.lyrics || ""}
          onChange={e => setCustomText(e.target.value)}
          placeholder="Napište vlastní text nebo téma..."
          className="bg-card/30 border-border/50 min-h-[100px]"
        />
      )}
    </div>
  );
}