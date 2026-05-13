import { useState, useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { Plus, Search, Disc3 } from "lucide-react";
import { Input } from "@/components/ui/input";
import StatsPanel from "@/components/dashboard/StatsPanel";
import QuickStats from "@/components/dashboard/QuickStats";
import NeedsWorkRow from "@/components/dashboard/NeedsWorkRow";
import TrackCard from "@/components/dashboard/TrackCard";
import AlbumCard from "@/components/dashboard/AlbumCard";
import { getUIPrefs } from "@/config/uiPrefs";

export default function Dashboard() {
  const [tracks, setTracks] = useState([]);
  const [albums, setAlbums] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [uiPrefs, setUiPrefs] = useState(getUIPrefs());

  useEffect(() => {
    const handler = () => setUiPrefs(getUIPrefs());
    window.addEventListener("ui_prefs_changed", handler);
    return () => window.removeEventListener("ui_prefs_changed", handler);
  }, []);

  useEffect(() => {
    async function load() {
      const [allTracks, allAlbums] = await Promise.all([
        base44.entities.Track.list('-created_date'),
        base44.entities.Album.list('-created_date'),
      ]);
      setTracks(allTracks);
      setAlbums(allAlbums);

      try {
        const user = await base44.auth.me();
        setShowAdvanced(user.show_advanced_stats || false);
      } catch {}

      setLoading(false);
    }
    load();
  }, []);

  const singles = useMemo(() =>
    tracks.filter(t => t.release_type === 'single'), [tracks]
  );

  const albumTracksMap = useMemo(() => {
    const map = {};
    tracks.forEach(t => {
      if (t.album_id) {
        if (!map[t.album_id]) map[t.album_id] = [];
        map[t.album_id].push(t);
      }
    });
    return map;
  }, [tracks]);

  const filteredSingles = useMemo(() => {
    if (!search.trim()) return singles;
    const q = search.toLowerCase();
    return singles.filter(t =>
      t.title?.toLowerCase().includes(q) ||
      (t.genre || []).some(g => g.toLowerCase().includes(q))
    );
  }, [singles, search]);

  const filteredAlbums = useMemo(() => {
    if (!search.trim()) return albums;
    const q = search.toLowerCase();
    return albums.filter(a => a.title?.toLowerCase().includes(q));
  }, [albums, search]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Diskografie</h1>
          <p className="text-sm text-muted-foreground mt-1">Váš hudební katalog</p>
        </div>
        <Link
          to="/add"
          className="hidden md:flex items-center gap-2 px-4 py-2.5 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 transition-colors"
        >
          <Plus className="w-4 h-4" />
          Přidat
        </Link>
      </div>

      {/* Quick stats (4 cards) */}
      {uiPrefs.showQuickStats && <QuickStats tracks={tracks} />}

      {/* Needs work */}
      <NeedsWorkRow tracks={tracks} />

      {/* Advanced stats (toggled in settings) */}
      {showAdvanced && <StatsPanel tracks={tracks} showAdvanced={showAdvanced} />}

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          placeholder="Hledat skladby, alba, žánry..."
          className="pl-10 bg-card/30 border-border/50"
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
      </div>

      {/* Albums */}
      {filteredAlbums.length > 0 && (
        <section>
          <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground mb-4">Alba</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {filteredAlbums.map(album => (
              <AlbumCard
                key={album.id}
                album={album}
                trackCount={(albumTracksMap[album.id] || []).length}
                totalDuration={(albumTracksMap[album.id] || []).reduce((sum, t) => sum + (t.duration_seconds || 0), 0)}
              />
            ))}
          </div>
        </section>
      )}

      {/* Singles */}
      <section>
        <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground mb-4">
          Singly {filteredSingles.length > 0 && `(${filteredSingles.length})`}
        </h2>
        {filteredSingles.length === 0 ? (
          <div className="text-center py-16 text-muted-foreground">
            <Disc3 className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p className="text-sm">{search ? 'Žádné výsledky' : 'Zatím nemáte žádné singly'}</p>
            {!search && (
              <Link to="/add" className="inline-flex items-center gap-1.5 mt-3 text-sm text-primary hover:underline">
                <Plus className="w-3.5 h-3.5" />
                Přidat první skladbu
              </Link>
            )}
          </div>
        ) : (
          <div className="space-y-1">
            {filteredSingles.map((track, i) => (
              <TrackCard key={track.id} track={track} index={i} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}