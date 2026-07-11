import { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, RefreshCw, Crown, ShieldCheck, Loader2, AlertTriangle, CheckCircle2, ChevronDown } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { cn } from "@/lib/utils";
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem } from "@/components/ui/dropdown-menu";

const TIER_LABEL = { free: "Free", hobby: "Hobby", pro: "Pro" };

function statusOf(used, limit, unlimited) {
  if (unlimited || limit == null) return "ok";
  if (used >= limit) return "over";
  if (used / limit >= 0.8) return "near";
  return "ok";
}
const STATUS_STYLE = { ok: "text-emerald-400", near: "text-amber-400", over: "text-destructive" };
const STATUS_LABEL = { ok: "V pořádku", near: "Blíží se limitu", over: "Přes limit" };

function MiniBar({ used, limit, unlimited }) {
  if (unlimited || limit == null) return <span className="text-xs text-primary">∞</span>;
  const pct = Math.min(100, Math.round((used / limit) * 100));
  return (
    <div className="flex items-center gap-2">
      <div className="h-1.5 w-16 rounded-full bg-muted overflow-hidden shrink-0">
        <div
          className={cn("h-full rounded-full", pct >= 100 ? "bg-destructive" : pct >= 80 ? "bg-amber-400" : "bg-primary")}
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className="text-xs text-muted-foreground tabular-nums whitespace-nowrap">{used}/{limit}</span>
    </div>
  );
}

function SummaryCard({ label, value }) {
  return (
    <div className="rounded-xl border border-border/40 bg-card/40 p-3">
      <p className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</p>
      <p className="text-xl font-bold mt-0.5 tabular-nums">{value}</p>
    </div>
  );
}

export default function Admin() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [forbidden, setForbidden] = useState(false);

  const load = useCallback(async () => {
    setLoading(true); setError(null); setForbidden(false);
    try {
      const res = await base44.functions.invoke("adminUsageOverview", {});
      if (res.status === 403) setForbidden(true);
      else if (res.data?.error) setError(res.data.error);
      else setData(res.data);
    } catch (e) { setError(e.message || String(e)); }
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  async function changeTier(userId, tier) {
    try {
      const res = await base44.functions.invoke("adminSetTier", { targetUserId: userId, tier });
      if (res.data?.error) throw new Error(res.data.error);
      setData(d => d ? { ...d, rows: d.rows.map(r => r.id === userId ? { ...r, tier } : r) } : d);
    } catch (e) { setError(e.message || String(e)); }
  }

  if (forbidden) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <ShieldCheck className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
        <p className="text-muted-foreground">Přístup pouze pro administrátory.</p>
        <Link to="/" className="text-primary text-sm mt-2 inline-block hover:underline">Zpět</Link>
      </div>
    );
  }

  const rows = (data?.rows || []).slice().sort((a, b) => b.monthlyUsed - a.monthlyUsed);
  const totals = data?.totals;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
      <div className="flex items-center gap-2 text-sm text-muted-foreground mb-6">
        <Link to="/" className="hover:text-foreground transition-colors"><ArrowLeft className="w-4 h-4" /></Link>
        <span className="text-foreground">Administrace</span>
      </div>

      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Spotřeba &amp; náklady</h1>
          <p className="text-sm text-muted-foreground mt-1">Přehled AI využití všech uživatelů — vidíš, kdo se blíží limitu.</p>
        </div>
        <button onClick={load} disabled={loading} className="text-sm text-muted-foreground hover:text-foreground flex items-center gap-1.5 disabled:opacity-50">
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
          Obnovit
        </button>
      </div>

      {error && (
        <div className="mb-6 text-sm text-destructive bg-destructive/10 border border-destructive/20 rounded-xl p-3">{error}</div>
      )}

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        <SummaryCard label="Uživatelé" value={totals ? totals.users : "—"} />
        <SummaryCard label="Volání / měsíc" value={totals ? totals.monthlyCalls.toLocaleString("cs-CZ") : "—"} />
        <SummaryCard label="Tokeny / měsíc" value={totals ? totals.monthlyTokens.toLocaleString("cs-CZ") : "—"} />
        <SummaryCard label="Náklad / měsíc" value={totals ? `$${totals.monthlyCost.toFixed(2)}` : "—"} />
      </div>

      <div className="rounded-2xl border border-border/50 bg-card/40 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-muted-foreground border-b border-border/40">
                <th className="font-medium px-4 py-3">Uživatel</th>
                <th className="font-medium px-4 py-3">Plán</th>
                <th className="font-medium px-4 py-3">Dnes</th>
                <th className="font-medium px-4 py-3">Měsíc</th>
                <th className="font-medium px-4 py-3 text-right">Tokeny/měs</th>
                <th className="font-medium px-4 py-3 text-right">Náklad/měs</th>
                <th className="font-medium px-4 py-3">Stav</th>
              </tr>
            </thead>
            <tbody>
              {loading && !data ? (
                <tr><td colSpan={7} className="px-4 py-10 text-center text-muted-foreground"><Loader2 className="w-5 h-5 animate-spin mx-auto" /></td></tr>
              ) : rows.length === 0 ? (
                <tr><td colSpan={7} className="px-4 py-10 text-center text-muted-foreground">Žádní uživatelé.</td></tr>
              ) : rows.map(r => {
                const st = statusOf(r.monthlyUsed, r.monthlyLimit, r.unlimited);
                return (
                  <tr key={r.id} className="border-b border-border/30 last:border-0 hover:bg-muted/30">
                    <td className="px-4 py-3">
                      <p className="font-medium truncate max-w-[180px]">{r.name || "—"}</p>
                      <p className="text-xs text-muted-foreground truncate max-w-[180px]">{r.email || ""}</p>
                    </td>
                    <td className="px-4 py-3">
                      {r.role === "admin" ? (
                        <span className="inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full bg-primary/15 text-primary">
                          <Crown className="w-3 h-3" /> Admin
                        </span>
                      ) : (
                        <DropdownMenu>
                          <DropdownMenuTrigger className="inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full bg-muted text-muted-foreground hover:bg-muted/70 transition-colors">
                            {TIER_LABEL[r.tier] || "Free"}
                            <ChevronDown className="w-3 h-3 opacity-60" />
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="start">
                            <DropdownMenuItem onClick={() => changeTier(r.id, "free")}>Free</DropdownMenuItem>
                            <DropdownMenuItem onClick={() => changeTier(r.id, "hobby")}>Hobby</DropdownMenuItem>
                            <DropdownMenuItem onClick={() => changeTier(r.id, "pro")}>Pro</DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      )}
                    </td>
                    <td className="px-4 py-3"><MiniBar used={r.dailyUsed} limit={r.dailyLimit} unlimited={r.unlimited} /></td>
                    <td className="px-4 py-3"><MiniBar used={r.monthlyUsed} limit={r.monthlyLimit} unlimited={r.unlimited} /></td>
                    <td className="px-4 py-3 text-right tabular-nums text-muted-foreground">{(r.monthlyTokens || 0).toLocaleString("cs-CZ")}</td>
                    <td className="px-4 py-3 text-right tabular-nums font-medium">${(r.monthlyCost || 0).toFixed(2)}</td>
                    <td className="px-4 py-3">
                      <span className={cn("inline-flex items-center gap-1 text-xs", STATUS_STYLE[st])}>
                        {st === "ok" ? <CheckCircle2 className="w-3.5 h-3.5" /> : <AlertTriangle className="w-3.5 h-3.5" />}
                        {r.unlimited ? "Neomezeno" : STATUS_LABEL[st]}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <p className="text-[11px] text-muted-foreground mt-4 leading-relaxed">
        Náklady jsou odhadované podle sazeb Gemini 3 Flash Preview ($0.50/1M vstup, $3.00/1M výstup). Tokeny se počítají z reálné odpovědi API (usage metadata), případně odhadem (~3 znaky/token), pokud provider počty nevrací. Stav „Blíží se limitu" znamená ≥ 80 % měsíčního limitu.
      </p>
    </div>
  );
}