import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { ListMusic, Plus, Loader2, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function Playlists() {
  const navigate = useNavigate();
  const [playlists, setPlaylists] = useState([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState("");
  const [showForm, setShowForm] = useState(false);

  async function load() {
    const data = await base44.entities.Playlist.list('-created_date');
    setPlaylists(data);
    setLoading(false);
  }

  useEffect(() => { load(); }, []);

  async function handleCreate() {
    if (!newName.trim()) return;
    setCreating(true);
    const pl = await base44.entities.Playlist.create({ name: newName.trim() });
    setNewName("");
    setShowForm(false);
    setCreating(false);
    navigate(`/playlist/${pl.id}`);
  }

  async function handleDelete(e, id) {
    e.preventDefault();
    // Delete all playlist tracks first
    const pts = await base44.entities.PlaylistTrack.filter({ playlist_id: id });
    for (const pt of pts) await base44.entities.PlaylistTrack.delete(pt.id);
    await base44.entities.Playlist.delete(id);
    setPlaylists(prev => prev.filter(p => p.id !== id));
  }

  if (loading) return (
    <div className="flex items-center justify-center h-screen">
      <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
    </div>
  );

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Playlisty</h1>
          <p className="text-sm text-muted-foreground mt-1">Sestavy pro plánování vystoupení</p>
        </div>
        <Button size="sm" onClick={() => setShowForm(v => !v)}>
          <Plus className="w-4 h-4 mr-1.5" />
          Nový playlist
        </Button>
      </div>

      {showForm && (
        <div className="flex gap-2 mb-6">
          <Input
            autoFocus
            placeholder="Název playlistu..."
            value={newName}
            onChange={e => setNewName(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleCreate()}
            className="bg-card/30 border-border/50"
          />
          <Button onClick={handleCreate} disabled={!newName.trim() || creating}>
            {creating ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Vytvořit'}
          </Button>
          <Button variant="ghost" onClick={() => setShowForm(false)}>Zrušit</Button>
        </div>
      )}

      {playlists.length === 0 ? (
        <div className="text-center py-20 text-muted-foreground">
          <ListMusic className="w-12 h-12 mx-auto mb-3 opacity-20" />
          <p className="text-sm">Zatím žádné playlisty</p>
        </div>
      ) : (
        <div className="space-y-2">
          {playlists.map(pl => (
            <Link
              key={pl.id}
              to={`/playlist/${pl.id}`}
              className="group flex items-center gap-4 p-4 rounded-xl bg-card/40 border border-border/40 hover:border-primary/30 hover:bg-card/70 transition-all duration-200"
            >
              <div className="w-12 h-12 rounded-xl bg-muted flex items-center justify-center flex-shrink-0 overflow-hidden">
                {pl.cover_image
                  ? <img src={pl.cover_image} alt="" className="w-full h-full object-cover" />
                  : <ListMusic className="w-5 h-5 text-muted-foreground" />
                }
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-medium truncate group-hover:text-primary transition-colors">{pl.name}</p>
                {pl.description && <p className="text-xs text-muted-foreground truncate mt-0.5">{pl.description}</p>}
              </div>
              <button
                onClick={e => handleDelete(e, pl.id)}
                className="opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-destructive transition-all p-1"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}