import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { Loader2, Users } from "lucide-react";
import SurfaceCard from "@/components/ui/surface-card";

const LOGO = "https://media.base44.com/images/public/69dabe348eb8d38f828ea2ba/7d0bb46a9_logo.png";

export default function ArtistsDirectory() {
  const [artists, setArtists] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const data = await base44.entities.ArtistProfile.list("-created_date", 100);
        setArtists(data);
      } catch {
        setArtists([]);
      }
      setLoading(false);
    })();
  }, []);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-20 bg-background/80 backdrop-blur-xl border-b border-border/40">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 h-14 flex items-center gap-3">
          <Link to="/" className="flex items-center gap-2">
            <img src={LOGO} alt="" className="w-6 h-6 rounded object-contain" />
            <span className="text-sm font-semibold">Hudební Archiv</span>
          </Link>
          <div className="ml-auto text-sm">
            <Link to="/" className="text-primary hover:underline">Vstoupit</Link>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
        <h1 className="text-2xl font-bold tracking-tight mb-1">Umělci a producenti</h1>
        <p className="text-sm text-muted-foreground mb-6">Objev nové tvůrce, poslechni si ukázky a propoj se.</p>

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-6 h-6 animate-spin text-primary" />
          </div>
        ) : artists.length === 0 ? (
          <div className="text-center py-20 text-muted-foreground border border-dashed border-border/50 rounded-xl">
            <Users className="w-10 h-10 mx-auto mb-2 opacity-30" />
            <p className="text-sm">Zatím tu žádní umělci nejsou.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {artists.map(a => (
              <Link key={a.id} to={`/artist/${a.slug}`}>
                <SurfaceCard interactive className="flex items-center gap-3">
                  <div className="w-14 h-14 rounded-xl overflow-hidden bg-primary/10 shrink-0">
                    {a.avatar_url ? (
                      <img src={a.avatar_url} alt={a.display_name} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-primary font-bold text-lg">
                        {(a.display_name || "?").charAt(0).toUpperCase()}
                      </div>
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="font-semibold truncate">{a.display_name}</p>
                    {a.location && <p className="text-xs text-muted-foreground truncate">{a.location}</p>}
                    {a.bio && <p className="text-xs text-muted-foreground line-clamp-1 mt-0.5">{a.bio}</p>}
                  </div>
                </SurfaceCard>
              </Link>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}