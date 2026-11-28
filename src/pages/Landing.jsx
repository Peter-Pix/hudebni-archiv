import { Link } from "react-router-dom";
import { useAuth } from "@/lib/AuthContext";
import { Button } from "@/components/ui/button";
import { Sparkles, ArrowRight } from "lucide-react";
import LandingFeatures from "@/components/landing/LandingFeatures";
import LandingRoadmap from "@/components/landing/LandingRoadmap";
import LandingPricing from "@/components/landing/LandingPricing";

const LOGO = "https://media.base44.com/images/public/69dabe348eb8d38f828ea2ba/7d0bb46a9_logo.png";

export default function Landing() {
  const { navigateToLogin } = useAuth();
  const login = () => navigateToLogin();

  return (
    <div className="min-h-screen bg-background text-foreground overflow-x-hidden">
      {/* Nav */}
      <header className="sticky top-0 z-20 bg-background/80 backdrop-blur-xl border-b border-border/40">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center gap-3">
          <img src={LOGO} alt="Hudební Archiv" className="w-7 h-7 rounded-md object-contain" />
          <span className="font-semibold tracking-tight">Hudební Archiv</span>
          <nav className="ml-auto hidden sm:flex items-center gap-6 text-sm text-muted-foreground">
            <a href="#funkce" className="hover:text-foreground transition-colors">Funkce</a>
            <a href="#pripravujeme" className="hover:text-foreground transition-colors">Co připravujeme</a>
            <a href="#ceny" className="hover:text-foreground transition-colors">Ceny</a>
            <Link to="/artists" className="hover:text-foreground transition-colors">Umělci</Link>
          </nav>
          <Button size="sm" onClick={login} className="ml-auto sm:ml-6">Přihlásit se</Button>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-[640px] h-[420px] max-w-full bg-primary/20 blur-[120px] rounded-full pointer-events-none" />
        <div className="relative max-w-6xl mx-auto px-4 sm:px-6 pt-16 pb-14 sm:pt-24 sm:pb-20 text-center">
          <div className="inline-flex items-center gap-2 text-xs px-3 py-1.5 rounded-full border border-primary/30 bg-primary/10 text-primary mb-6">
            <Sparkles className="w-3.5 h-3.5" /> Postavené pro českou a slovenskou rapovou scénu
          </div>
          <h1 className="text-4xl sm:text-6xl font-bold tracking-tight leading-[1.05] max-w-3xl mx-auto">
            Celá tvoje hudební produkce<br className="hidden sm:block" /> na jednom místě.
          </h1>
          <p className="mt-5 text-base sm:text-lg text-muted-foreground max-w-2xl mx-auto leading-relaxed">
            Katalog skladeb, psaní textů s AI v češtině, plánování releasů a sociální obsah. Pro producenty a umělce, kteří si vydávají sami.
          </p>
          <div className="mt-8 flex items-center justify-center gap-3 flex-wrap">
            <Button size="lg" onClick={login} className="gap-2">Začít zdarma <ArrowRight className="w-4 h-4" /></Button>
            <a href="#funkce"><Button size="lg" variant="outline">Prohlédnout funkce</Button></a>
          </div>
          <p className="mt-4 text-xs text-muted-foreground/70">Bez karty na start. Free plán hned.</p>
        </div>
      </section>

      <LandingFeatures />
      <LandingRoadmap />
      <LandingPricing onCta={login} />

      {/* Final CTA */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-24">
        <div className="relative overflow-hidden rounded-3xl border border-primary/30 bg-primary/10 px-6 py-14 text-center">
          <div className="absolute -top-20 left-1/2 -translate-x-1/2 w-[500px] h-[300px] max-w-full bg-primary/25 blur-[110px] rounded-full pointer-events-none" />
          <div className="relative">
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">Připrav se na další release.</h2>
            <p className="mt-3 text-muted-foreground max-w-xl mx-auto">Založ si účet, nahraj první skladbu a nech AI pracovat. Zdarma, bez závazků.</p>
            <Button size="lg" onClick={login} className="mt-7 gap-2">Začít zdarma <ArrowRight className="w-4 h-4" /></Button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border/40">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 flex flex-col sm:flex-row items-center gap-3 sm:gap-4 text-xs text-muted-foreground">
          <img src={LOGO} alt="" className="w-5 h-5 rounded object-contain" />
          <span className="font-medium text-foreground">Hudební Archiv</span>
          <span className="hidden sm:inline">·</span>
          <span>Vyrobeno pro českou a slovenskou hudební scénu.</span>
          <button onClick={login} className="sm:ml-auto hover:text-foreground transition-colors">Přihlásit se</button>
          <span>© {new Date().getFullYear()}</span>
        </div>
      </footer>
    </div>
  );
}