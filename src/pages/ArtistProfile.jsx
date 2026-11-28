import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { Loader2, Disc3 } from "lucide-react";
import ProfileHeader from "@/components/artist/ProfileHeader";
import WorkCard from "@/components/artist/WorkCard";

const LOGO = "https://media.base44.com/images/public/69dabe348eb8d38f828ea2ba/7d0bb46a9_logo.png";

export default function ArtistProfile() {
  const { slug } = useParams();
  const [profile, setProfile] = useState(null);
  const [works, setWorks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setNotFound(false);
      try {
        const profiles = await base44.entities.ArtistProfile.filter({ slug });
        const p = profiles[0];
        if (!p) {
          if (!cancelled) { setNotFound(true); setLoading(false); }
          return;
        }
        if (cancelled) return;
        setProfile(p);
        const w = await base44.entities.ArtistWork.filter({ profile_id: p.id });
        w.sort((a, b) => (a.order || 0) - (b.order || 0));
        if (!cancelled) { setWorks(w); setLoading(false); }
      } catch {
        if (!cancelled) { setNotFound(true); setLoading(false); }
      }
    })();
    return () => { cancelled = true; };
  }, [slug]);

  useEffect(() => {
    if (!notFound) return;
    const meta = document.createElement("meta");
    meta.name = "prerender-status-code";
    meta.content = "404";
    document.head.appendChild(meta);
    return () => { document.head.removeChild(meta); };
  }, [notFound]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="w-6 h-6 animate-spin text-primary" />
      </div>
    );
  }

  if (notFound) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center text-center px-4 bg-background text-foreground">
        <Disc3 className="w-12 h-12 text-muted-foreground/30 mb-3" />
        <h1 className="text-xl font-semibold">Profil nenalezen</h1>
        <p className="text-sm text-muted-foreground mt-1">Tento umělec zatím nemá veřejný profil.</p>
        <Link to="/artists" className="text-sm text-primary hover:underline mt-4">Prohlédnout umělce</Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-20 bg-background/80 backdrop-blur-xl border-b border-border/40">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 h-14 flex items-center gap-3">
          <Link to="/" className="flex items-center gap-2">
            <img src={LOGO} alt="" className="w-6 h-6 rounded object-contain" />
            <span className="text-sm font-semibold">Hudební Archiv</span>
          </Link>
          <div className="ml-auto flex items-center gap-4 text-sm">
            <Link to="/artists" className="text-muted-foreground hover:text-foreground">Umělci</Link>
            <Link to="/" className="text-primary hover:underline">Vstoupit</Link>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-6">
        <ProfileHeader profile={profile} />

        <section className="mt-10">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold">Diskografie a ukázky</h2>
            <span className="text-xs text-muted-foreground">
              {works.length} {works.length === 1 ? "položka" : works.length < 5 ? "položky" : "položek"}
            </span>
          </div>
          {works.length === 0 ? (
            <p className="text-sm text-muted-foreground border border-dashed border-border/50 rounded-xl py-10 text-center">
              Zatím žádná zveřejněná tvorba.
            </p>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {works.map(w => <WorkCard key={w.id} work={w} />)}
            </div>
          )}
        </section>

        <div className="mt-12 pt-6 border-t border-border/40 text-center">
          <p className="text-xs text-muted-foreground">Tohle je veřejný profil v Hudebním Archivu.</p>
          <Link to="/artists" className="text-sm text-primary hover:underline mt-2 inline-block">Objevit další umělce</Link>
        </div>
      </main>
    </div>
  );
}