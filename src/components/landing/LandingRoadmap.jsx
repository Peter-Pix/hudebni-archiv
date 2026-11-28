import { MessagesSquare, Layers, Share2, Globe } from "lucide-react";

const ITEMS = [
  { icon: MessagesSquare, title: "Zpětná vazba od producentů", desc: "Sdílej skoro hotový track s dalšími producenty a získej strukturovanou kritiku. Spouštíme pilot.", badge: "Připravujeme" },
  { icon: Layers, title: "Více modelů a nástrojů", desc: "Nové AI modely a nástroje pro texty i produkci.", badge: "Připravujeme" },
  { icon: Share2, title: "Exporty a spolupráce", desc: "Exporty, sdílení a práce v týmu na jednom projektu.", badge: "Připravujeme" },
  { icon: Globe, title: "Anglická verze", desc: "Pro mezinárodní scénu. Až potom, co vyladíme CZ/SK.", badge: "Později" },
];

export default function LandingRoadmap() {
  return (
    <section id="pripravujeme" className="max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-20 border-t border-border/40">
      <div className="max-w-2xl mb-10">
        <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">Co je možné a co připravujeme</h2>
        <p className="mt-3 text-muted-foreground">Stavíme to postupně a poctivě. Tohle je na cestě.</p>
      </div>
      <div className="grid sm:grid-cols-2 gap-4">
        {ITEMS.map(({ icon: Icon, title, desc, badge }) => (
          <div key={title} className="rounded-2xl border border-border/50 bg-card/30 p-5 flex gap-4">
            <div className="w-10 h-10 shrink-0 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
              <Icon className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 mb-1 flex-wrap">
                <h3 className="font-semibold">{title}</h3>
                <span className="text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full border border-primary/30 bg-primary/10 text-primary">{badge}</span>
              </div>
              <p className="text-sm text-muted-foreground leading-relaxed">{desc}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}