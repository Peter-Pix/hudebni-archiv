import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { Headphones, Loader2 } from "lucide-react";
import ManagerChat from "@/components/manager/ManagerChat.jsx";
import CatalogPanel from "@/components/manager/CatalogPanel";

export default function Manager() {
  const [tracks, setTracks] = useState([]);
  const [albums, setAlbums] = useState([]);
  const [loading, setLoading] = useState(true);
  const [preset, setPreset] = useState(null);

  useEffect(() => {
    Promise.all([
      base44.entities.Track.list("-updated_date"),
      base44.entities.Album.list("-created_date")
    ]).then(([t, a]) => {
      setTracks(t);
      setAlbums(a);
      setLoading(false);
    });
  }, []);

  function pickTrack(t) { setPreset(`Řekni mi co s "${t.title}"`); }
  function pickAlbum(a) { setPreset(`Řekni mi co s albem "${a.title}"`); }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <Loader2 className="w-6 h-6 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="h-[calc(100vh-3.5rem)] md:h-screen flex flex-col">
      {/* Header */}
      <div className="flex items-center gap-3 px-4 sm:px-6 py-3 border-b border-border/50">
        <div className="w-9 h-9 rounded-full bg-foreground text-background flex items-center justify-center">
          <Headphones className="w-4 h-4" />
        </div>
        <div>
          <h1 className="text-base font-medium">Billy</h1>
          <p className="text-[11px] text-muted-foreground">Tvůj manažer · sleduje celý katalog</p>
        </div>
      </div>

      {/* Body */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-[1fr_400px] min-h-0">
        <div className="min-h-0 border-r border-border/50">
          <ManagerChat
            tracks={tracks}
            albums={albums}
            presetMessage={preset}
            onPresetConsumed={() => setPreset(null)}
          />
        </div>
        <div className="hidden lg:block min-h-0 bg-card/20">
          <CatalogPanel tracks={tracks} albums={albums} onPickTrack={pickTrack} onPickAlbum={pickAlbum} />
        </div>
      </div>
    </div>
  );
}