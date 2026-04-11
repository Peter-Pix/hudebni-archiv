import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { Music, Check, Loader2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { formatDuration } from "@/lib/formatters";

export default function BulkImportModal({ albumId, onClose, onImported }) {
  const [singles, setSingles] = useState([]);
  const [selected, setSelected] = useState(new Set());
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    // Load tracks that are singles (not yet in an album)
    base44.entities.Track.filter({ release_type: 'single' }).then(tracks => {
      setSingles(tracks);
      setLoading(false);
    });
  }, []);

  function toggle(id) {
    setSelected(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  async function handleImport() {
    if (selected.size === 0) return;
    setSaving(true);
    const ids = Array.from(selected);
    // Find the max track_number already in album
    const existing = await base44.entities.Track.filter({ album_id: albumId });
    let nextNum = (existing.length > 0
      ? Math.max(...existing.map(t => t.track_number || 0))
      : 0) + 1;

    for (const id of ids) {
      await base44.entities.Track.update(id, {
        album_id: albumId,
        release_type: 'album_track',
        track_number: nextNum++,
      });
    }
    onImported();
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-card border border-border/50 rounded-2xl w-full max-w-md shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-border/30">
          <div>
            <h2 className="font-semibold">Importovat singly do alba</h2>
            <p className="text-xs text-muted-foreground mt-0.5">Vyberte singly které chcete přidat</p>
          </div>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* List */}
        <div className="max-h-80 overflow-y-auto">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
            </div>
          ) : singles.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <Music className="w-8 h-8 mx-auto mb-2 opacity-30" />
              <p className="text-sm">Žádné singly k importu</p>
            </div>
          ) : (
            <div className="p-2 space-y-1">
              {singles.map(track => {
                const sel = selected.has(track.id);
                return (
                  <button
                    key={track.id}
                    onClick={() => toggle(track.id)}
                    className={cn(
                      "w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-150 text-left",
                      sel ? "bg-primary/10 border border-primary/30" : "hover:bg-muted/50 border border-transparent"
                    )}
                  >
                    <div className="w-9 h-9 rounded-lg overflow-hidden bg-muted flex-shrink-0 flex items-center justify-center">
                      {track.cover_image
                        ? <img src={track.cover_image} alt="" className="w-full h-full object-cover" />
                        : <Music className="w-4 h-4 text-muted-foreground" />
                      }
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{track.title}</p>
                      {track.duration_seconds && (
                        <p className="text-[11px] text-muted-foreground">{formatDuration(track.duration_seconds)}</p>
                      )}
                    </div>
                    <div className={cn(
                      "w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition-all",
                      sel ? "bg-primary border-primary" : "border-border"
                    )}>
                      {sel && <Check className="w-3 h-3 text-primary-foreground" />}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-5 py-4 border-t border-border/30 bg-muted/20">
          <span className="text-sm text-muted-foreground">
            {selected.size > 0 ? `${selected.size} vybráno` : 'Nic nevybráno'}
          </span>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={onClose}>Zrušit</Button>
            <Button size="sm" onClick={handleImport} disabled={selected.size === 0 || saving}>
              {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin mr-1.5" /> : null}
              Importovat
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}