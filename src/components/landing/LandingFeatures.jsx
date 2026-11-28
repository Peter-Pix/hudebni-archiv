import { Library, Mic2, Sparkles, Instagram, CalendarDays, Bot } from "lucide-react";

const FEATURES = [
  { icon: Library, title: "Katalog a knihovna", desc: "Skladby, alba, BPM, tónina, žánry, stemy a přehrávač s waveformem. Celá tvoje hudba na jednom místě." },
  { icon: Mic2, title: "Textové studio s AI", desc: "Doplňování veršů, rýmy a kontrola slabik. AI rozumí češtině i rapovému flow." },
  { icon: Sparkles, title: "Analýza textů", desc: "Hodnocení textu, flow a struktury. Zjisti, co funguje, dřív než to nahraješ." },
  { icon: Instagram, title: "Social Studio", desc: "Posty, kampaně a vizuály pro TikTok, Instagram a Facebook." },
  { icon: CalendarDays, title: "Plánování releasů", desc: "Kalendář, milníky a kampaň od nápadu až po vydání." },
  { icon: Bot, title: "AI poradce Billy", desc: "Produkční a marketingový parťák, který má přehled o tvém katalogu." },
];

export default function LandingFeatures() {
  return (
    <section id="funkce" className="max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-20">
      <div className="max-w-2xl mb-10">
        <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">Co máš hned po přihlášení</h2>
        <p className="mt-3 text-muted-foreground">Nástroje, které drží celou produkci pohromadě, od prvního nápadu po vydaný track.</p>
      </div>
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {FEATURES.map(({ icon: Icon, title, desc }) => (
          <div key={title} className="rounded-2xl border border-border/50 bg-card/40 p-5 hover:border-primary/40 transition-colors">
            <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center mb-4">
              <Icon className="w-5 h-5" />
            </div>
            <h3 className="font-semibold mb-1.5">{title}</h3>
            <p className="text-sm text-muted-foreground leading-relaxed">{desc}</p>
          </div>
        ))}
      </div>
    </section>
  );
}