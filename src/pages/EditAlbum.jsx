import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { ArrowLeft, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import CoverUploader from "@/components/add/CoverUploader";
import { GENRE_OPTIONS } from "@/lib/formatters";
import { cn } from "@/lib/utils";

export default function EditAlbum() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [album, setAlbum] = useState(null);
  const [title, setTitle] = useState("");
  const [cover, setCover] = useState("");
  const [releaseDate, setReleaseDate] = useState("");
  const [genre, setGenre] = useState([]);
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    base44.entities.Album.filter({ id }).then(res => {
      if (res.length === 0) { navigate('/'); return; }
      const a = res[0];
      setAlbum(a);
      setTitle(a.title || "");
      setCover(a.cover_image || "");
      setReleaseDate(a.release_date || "");
      setGenre(a.genre || []);
      setDescription(a.description || "");
    });
  }, [id]);

  function toggleGenre(g) {
    setGenre(prev => prev.includes(g) ? prev.filter(x => x !== g) : [...prev, g]);
  }

  async function handleSave() {
    if (!title.trim()) return;
    setSaving(true);
    await base44.entities.Album.update(id, {
      title: title.trim(),
      cover_image: cover || null,
      release_date: releaseDate || null,
      genre,
      description: description || null,
    });
    navigate(`/album/${id}`);
  }

  if (!album) return (
    <div className="flex items-center justify-center h-screen">
      <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
    </div>
  );

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-8">
      <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors mb-6">
        <ArrowLeft className="w-4 h-4" />
        Zpět do alba
      </button>

      <h1 className="text-2xl font-bold tracking-tight mb-6">Upravit album</h1>

      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-[auto_1fr] gap-6">
          <CoverUploader value={cover} onChange={setCover} />
          <div className="space-y-4">
            <div>
              <Label className="text-xs text-muted-foreground">Název alba</Label>
              <Input value={title} onChange={e => setTitle(e.target.value)} className="mt-1.5 bg-card/30 border-border/50" />
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">Datum vydání</Label>
              <Input type="date" value={releaseDate} onChange={e => setReleaseDate(e.target.value)} className="mt-1.5 bg-card/30 border-border/50" />
            </div>
          </div>
        </div>

        <div>
          <Label className="text-xs text-muted-foreground">Žánry</Label>
          <div className="flex flex-wrap gap-2 mt-2">
            {GENRE_OPTIONS.map(g => (
              <button
                type="button"
                key={g}
                onClick={() => toggleGenre(g)}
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
          <Label className="text-xs text-muted-foreground">Popis</Label>
          <Textarea value={description} onChange={e => setDescription(e.target.value)} className="mt-1.5 bg-card/30 border-border/50" />
        </div>

        <Button onClick={handleSave} disabled={!title.trim() || saving} className="w-full">
          {saving ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
          Uložit změny
        </Button>
      </div>
    </div>
  );
}