import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { ListMusic, Check, Loader2, X, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export default function AddToPlaylistModal({ trackId, onClose }) {
  const [playlists, setPlaylists] = useState([]);
  const [existing, setExisting] = useState(new Set()); // playlist IDs that already contain this track
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(null); // playlist id being saved
  const [newName, setNewName] = useState("");
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    async function load() {
      const [pls, pts] = await Promise.all([
        base44.entities.Playlist.list('-created_date'),
        base44.entities.PlaylistTrack.filter({ track_id: trackId }),
      ]);
      setPlaylists(pls);
      setExisting(new Set(pts.map(pt => pt.playlist_id)));
      setLoading(false);
    }
    load();
  }, [trackId]);

  async function toggle(playlistId) {
    setSaving(playlistId);
    if (existing.has(playlistId)) {
      // Remove
      const pts = await base44.entities.PlaylistTrack.filter({ playlist_id: playlistId, track_id: trackId });
      for (const pt of pts) await base44.entities.PlaylistTrack.delete(pt.id);
      setExisting(prev => { const s = new Set(prev); s.delete(playlistId); return s; });
    } else {
      // Add
      const pts = await base44.entities.PlaylistTrack.filter({ playlist_id: playlistId });
      const maxOrder = pts.length > 0 ? Math.max(...pts.map(p => p.order || 0)) : 0;
      await base44.entities.PlaylistTrack.create({ playlist_id: playlistId, track_id: trackId, order: maxOrder + 1 });
      setExisting(prev => new Set([...prev, playlistId]));
    }
    setSaving(null);
  }

  async function createAndAdd() {
    if (!newName.trim()) return;
    setCreating(true);
    const pl = await base44.entities.Playlist.create({ name: newName.trim() });
    await base44.entities.PlaylistTrack.create({ playlist_id: pl.id, track_id: trackId, order: 1 });
    setPlaylists(prev => [pl, ...prev]);
    setExisting(prev => new Set([...prev, pl.id]));
    setNewName("");
    setCreating(false);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-card border border-border/50 rounded-2xl w-full max-w-sm shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-border/30">
          <h2 className="font-semibold">Přidat do playlistu</h2>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* New playlist input */}
        <div className="px-4 py-3 border-b border-border/20">
          <div className="flex gap-2">
            <Input
              placeholder="Vytvořit nový playlist..."
              value={newName}
              onChange={e => setNewName(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && createAndAdd()}
              className="h-8 text-sm bg-muted/40 border-border/40"
            />
            <Button size="sm" variant="outline" onClick={createAndAdd} disabled={!newName.trim() || creating} className="h-8 px-2">
              {creating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
            </Button>
          </div>
        </div>

        {/* List */}
        <div className="max-h-72 overflow-y-auto">
          {loading ? (
            <div className="flex items-center justify-center py-10">
              <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
            </div>
          ) : playlists.length === 0 ? (
            <div className="text-center py-10 text-muted-foreground">
              <ListMusic className="w-8 h-8 mx-auto mb-2 opacity-30" />
              <p className="text-sm">Žádné playlisty</p>
            </div>
          ) : (
            <div className="p-2 space-y-1">
              {playlists.map(pl => {
                const inList = existing.has(pl.id);
                const isSaving = saving === pl.id;
                return (
                  <button
                    key={pl.id}
                    onClick={() => toggle(pl.id)}
                    disabled={isSaving}
                    className={cn(
                      "w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all text-left",
                      inList ? "bg-primary/10 border border-primary/30" : "hover:bg-muted/50 border border-transparent"
                    )}
                  >
                    <div className="w-8 h-8 rounded-lg bg-muted flex items-center justify-center flex-shrink-0 overflow-hidden">
                      {pl.cover_image
                        ? <img src={pl.cover_image} alt="" className="w-full h-full object-cover" />
                        : <ListMusic className="w-4 h-4 text-muted-foreground" />
                      }
                    </div>
                    <span className="flex-1 text-sm font-medium truncate">{pl.name}</span>
                    <div className={cn(
                      "w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition-all",
                      inList ? "bg-primary border-primary" : "border-border"
                    )}>
                      {isSaving
                        ? <Loader2 className="w-3 h-3 animate-spin text-primary-foreground" />
                        : inList && <Check className="w-3 h-3 text-primary-foreground" />
                      }
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="px-5 py-3 border-t border-border/20">
          <Button variant="outline" size="sm" className="w-full" onClick={onClose}>Hotovo</Button>
        </div>
      </div>
    </div>
  );
}