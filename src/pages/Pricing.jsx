import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Check, Crown, Sparkles, Zap, ShieldCheck } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { TIERS, TIER_ORDER, tierForUser, isUnlimited } from "@/config/tiers";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

function UsageBar({ label, used, limit }) {
  const pct = limit ? Math.min(100, Math.round((used / limit) * 100)) : 0;
  return (
    <div>
      <div className="flex items-center justify-between text-xs mb-1.5">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-medium">{limit == null ? `${used} · neomezeně` : `${used} / ${limit.toLocaleString("cs-CZ")}`}</span>
      </div>
      <div className="h-2 rounded-full bg-muted overflow-hidden">
        <div
          className={cn("h-full rounded-full transition-all", limit == null ? "bg-primary/60" : pct >= 90 ? "bg-destructive" : "bg-primary")}
          style={{ width: limit == null ? "100%" : `${pct}%` }}
        />
      </div>
    </div>
  );
}

export default function Pricing() {
  const [annual, setAnnual] = useState(false);
  const [user, setUser] = useState(null);
  const [counter, setCounter] = useState(null);
  const [loading, setLoading] = useState(true);
  const [pending, setPending] = useState(null);
  const [checkoutMsg, setCheckoutMsg] = useState(null);

  useEffect(() => {
    (async () => {
      try {
        const u = await base44.auth.me();
        setUser(u);
        const cs = await base44.entities.UsageCounter.filter({});
        if (cs.length) setCounter(cs[0]);
      } catch {
        /* ignore */
      }
      setLoading(false);
    })();
  }, []);

  useEffect(() => {
    const p = new URLSearchParams(window.location.search).get("checkout");
    if (p === "success") setCheckoutMsg("Děkujeme! Tvůj plán je nyní aktivní.");
    if (p === "cancelled") setCheckoutMsg("Platba byla zrušena — plán se nezměnil.");
  }, []);

  const current = tierForUser(user);
  const unlimited = isUnlimited(user);
  const today = new Date().toISOString().slice(0, 10);
  const thisMonth = new Date().toISOString().slice(0, 7);
  const dailyUsed = counter && counter.daily_date === today ? counter.daily_count : 0;
  const monthlyUsed = counter && counter.monthly_date === thisMonth ? counter.monthly_count : 0;

  async function handleUpgrade(id) {
    if (window.self !== window.top) {
      alert("Platby fungují pouze ve zveřejněné aplikaci. Otevři aplikaci v nové záložce a zkuste to znovu.");
      return;
    }
    setPending(id);
    try {
      const res = await base44.functions.invoke("stripeCheckout", { tier: id, cycle: annual ? "annual" : "monthly" });
      if (res.data?.url) {
        window.location.href = res.data.url;
      } else {
        alert(res.data?.error || "Platba se nezdařila. Zkuste to prosím znovu.");
        setPending(null);
      }
    } catch (e) {
      alert(e.message || "Platba se nezdařila. Zkuste to prosím znovu.");
      setPending(null);
    }
  }

  function priceLabel(tier) {
    if (tier.priceMonthly === 0) return "Zdarma";
    return annual ? `${tier.priceAnnual} ${tier.currency} / rok` : `${tier.priceMonthly} ${tier.currency} / měsíc`;
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
      <div className="flex items-center gap-2 text-sm text-muted-foreground mb-6">
        <Link to="/" className="hover:text-foreground transition-colors"><ArrowLeft className="w-4 h-4" /></Link>
        <span className="text-foreground">Plány a ceny</span>
      </div>

      <h1 className="text-3xl font-bold tracking-tight mb-2">Plány a ceny</h1>
      <p className="text-sm text-muted-foreground mb-6">
        AI nástroje pro tvou hudbu — s limity, které chrání sdílený klíč a dávají smysl.
      </p>

      {checkoutMsg && (
        <div className={cn("mb-6 rounded-2xl border p-4 text-sm", checkoutMsg.includes("zrušena") ? "border-destructive/30 bg-destructive/5 text-destructive" : "border-primary/30 bg-primary/5 text-primary")}>
          {checkoutMsg}
        </div>
      )}

      <div className="flex items-center gap-2 mb-6">
        <button
          onClick={() => setAnnual(false)}
          className={cn("text-sm px-3.5 py-1.5 rounded-full transition-colors", !annual ? "bg-primary text-primary-foreground" : "text-muted-foreground")}
        >
          Měsíčně
        </button>
        <button
          onClick={() => setAnnual(true)}
          className={cn("text-sm px-3.5 py-1.5 rounded-full transition-colors flex items-center gap-1.5", annual ? "bg-primary text-primary-foreground" : "text-muted-foreground")}
        >
          Ročně <span className="text-[10px] opacity-80">−25 %</span>
        </button>
      </div>

      <div className="grid md:grid-cols-3 gap-4 mb-6">
        {TIER_ORDER.map(id => {
          const tier = TIERS[id];
          const isCurrent = current === id;
          const isProAdmin = id === "pro" && unlimited;
          return (
            <div
              key={id}
              className={cn(
                "relative rounded-2xl border p-5 flex flex-col",
                isCurrent ? "border-primary/50 bg-primary/5" : "border-border/50 bg-card/40"
              )}
            >
              {id === "pro" && (
                <div className="absolute -top-2.5 left-5 text-[10px] font-semibold uppercase tracking-wider bg-primary text-primary-foreground px-2 py-0.5 rounded-full flex items-center gap-1">
                  <Crown className="w-3 h-3" /> Doporučeno
                </div>
              )}
              <div className="flex items-center gap-2 mb-1">
                {id === "pro" ? <Crown className="w-4 h-4 text-primary" /> : id === "hobby" ? <Zap className="w-4 h-4 text-primary" /> : <Sparkles className="w-4 h-4 text-primary" />}
                <h3 className="font-semibold">{tier.name}</h3>
              </div>
              <p className="text-xs text-muted-foreground mb-3">{tier.tagline}</p>
              <p className="text-2xl font-bold tracking-tight mb-1">{priceLabel(tier)}</p>
              {tier.priceMonthly > 0 ? (
                <p className="text-[11px] text-muted-foreground mb-4">
                  {annual
                    ? `cca ${Math.round(tier.priceAnnual / 12)} ${tier.currency} / měsíc`
                    : `nebo ${tier.priceAnnual} ${tier.currency} / rok (−25 %)`}
                </p>
              ) : (
                <div className="mb-4" />
              )}

              <div className="text-xs space-y-2 mb-4">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Denní limit</span>
                  <span className="font-medium">{tier.fairUse ? `${tier.daily}*` : tier.daily}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Měsíční limit</span>
                  <span className="font-medium">{tier.fairUse ? `${tier.monthly.toLocaleString("cs-CZ")}*` : tier.monthly.toLocaleString("cs-CZ")}</span>
                </div>
              </div>

              <ul className="text-xs space-y-1.5 mb-5 flex-1">
                {tier.features.map(f => (
                  <li key={f} className="flex items-start gap-1.5">
                    <Check className="w-3.5 h-3.5 text-primary mt-0.5 shrink-0" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>

              {isProAdmin ? (
                <div className="text-center text-xs font-medium text-primary py-2.5 rounded-lg bg-primary/10">
                  Aktivní · administrátor (neomezeně)
                </div>
              ) : isCurrent ? (
                <div className="text-center text-xs font-medium py-2.5 rounded-lg bg-muted text-muted-foreground">
                  Aktuální plán
                </div>
              ) : (
                <Button
                  className="w-full"
                  variant={id === "pro" ? "default" : "outline"}
                  onClick={() => handleUpgrade(id)}
                  disabled={pending === id}
                >
                  {pending === id ? "Přesměrovávám…" : `Přejít na ${tier.name}`}
                </Button>
              )}
            </div>
          );
        })}
      </div>

      <p className="text-[11px] text-muted-foreground mb-6">
        * Pro plán je neomezený pro běžné použití s fair-use ochranou 5 000 volání/měsíc, aby se předešlo zneužití sdíleného klíče. Administrátor má přístup skutečně neomezený.
      </p>

      <div className="rounded-2xl border border-border/50 bg-card/40 p-5">
        <h3 className="text-sm font-semibold mb-4">Tvoje využití AI</h3>
        {loading ? (
          <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
        ) : (
          <div className="space-y-4">
            <UsageBar label="Dnes" used={dailyUsed} limit={unlimited ? null : TIERS[current].daily} />
            <UsageBar label="Tento měsíc" used={monthlyUsed} limit={unlimited ? null : TIERS[current].monthly} />
            {unlimited && <p className="text-xs text-primary">Administrátor — bez limitu.</p>}
          </div>
        )}
      </div>

      {user?.role === "admin" && (
        <Link to="/admin" className="mt-4 block rounded-2xl border border-primary/30 bg-primary/5 p-4 hover:bg-primary/10 transition-colors">
          <div className="flex items-center gap-2 text-primary">
            <ShieldCheck className="w-4 h-4" />
            <span className="text-sm font-medium">Administrace — spotřeba &amp; náklady uživatelů</span>
          </div>
        </Link>
      )}
    </div>
  );
}