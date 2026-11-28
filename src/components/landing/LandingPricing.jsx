import { useState } from "react";
import { Check, Crown, Sparkles, Zap } from "lucide-react";
import { TIERS, TIER_ORDER } from "@/config/tiers";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function LandingPricing({ onCta }) {
  const [annual, setAnnual] = useState(false);

  return (
    <section id="ceny" className="max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-20 border-t border-border/40">
      <div className="text-center max-w-2xl mx-auto mb-8">
        <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">Ceny postavené na reálných nákladech</h2>
        <p className="mt-3 text-muted-foreground">Férové pro český trh. Bez skrytých poplatků, zrušíš kdykoliv.</p>
        <div className="inline-flex items-center gap-1 mt-6 p-1 rounded-full border border-border/50 bg-card/40">
          <button onClick={() => setAnnual(false)} className={cn("text-sm px-4 py-1.5 rounded-full transition-colors", !annual ? "bg-primary text-primary-foreground" : "text-muted-foreground")}>Měsíčně</button>
          <button onClick={() => setAnnual(true)} className={cn("text-sm px-4 py-1.5 rounded-full transition-colors", annual ? "bg-primary text-primary-foreground" : "text-muted-foreground")}>Ročně <span className="text-[10px] opacity-80">−25 %</span></button>
        </div>
      </div>

      <div className="grid md:grid-cols-3 gap-4">
        {TIER_ORDER.map(id => {
          const tier = TIERS[id];
          const Icon = id === "pro" ? Crown : id === "hobby" ? Zap : Sparkles;
          const price = tier.priceMonthly === 0
            ? "Zdarma"
            : annual
              ? `${tier.priceAnnual.toLocaleString("cs-CZ")} ${tier.currency} / rok`
              : `${tier.priceMonthly} ${tier.currency} / měsíc`;
          return (
            <div key={id} className={cn("relative rounded-2xl border p-5 flex flex-col", id === "pro" ? "border-primary/50 bg-primary/5" : "border-border/50 bg-card/40")}>
              {id === "pro" && (
                <div className="absolute -top-2.5 left-5 text-[10px] font-semibold uppercase tracking-wider bg-primary text-primary-foreground px-2 py-0.5 rounded-full flex items-center gap-1">
                  <Crown className="w-3 h-3" /> Doporučeno
                </div>
              )}
              <div className="flex items-center gap-2 mb-1"><Icon className="w-4 h-4 text-primary" /><h3 className="font-semibold">{tier.name}</h3></div>
              <p className="text-xs text-muted-foreground mb-3">{tier.tagline}</p>
              <p className="text-2xl font-bold tracking-tight mb-1">{price}</p>
              {tier.priceMonthly > 0 ? (
                <p className="text-[11px] text-muted-foreground mb-4">
                  {annual
                    ? `cca ${Math.round(tier.priceAnnual / 12)} ${tier.currency} / měsíc`
                    : `nebo ${tier.priceAnnual.toLocaleString("cs-CZ")} ${tier.currency} / rok (−25 %)`}
                </p>
              ) : (
                <div className="mb-4" />
              )}
              <ul className="text-sm space-y-2 mb-5 flex-1">
                {tier.features.map(f => (
                  <li key={f} className="flex items-start gap-2">
                    <Check className="w-4 h-4 text-primary mt-0.5 shrink-0" />
                    <span className="text-muted-foreground">{f}</span>
                  </li>
                ))}
              </ul>
              <Button className="w-full" variant={id === "pro" ? "default" : "outline"} onClick={onCta}>
                {tier.priceMonthly === 0 ? "Začít zdarma" : `Zvolit ${tier.name}`}
              </Button>
            </div>
          );
        })}
      </div>

      <p className="text-[11px] text-muted-foreground text-center mt-6 max-w-2xl mx-auto">
        Ceny vycházejí z reálných nákladů na AI volání, limity chrání kvalitu i sdílené náklady. Platba kartou, bezpečně přes Stripe.
      </p>
    </section>
  );
}