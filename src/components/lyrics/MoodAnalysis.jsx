import { useState } from "react";
import { base44 } from "@/api/base44Client";
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";
import { Loader2, Sparkles, ChevronDown, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

const MOOD_COLORS = {
  radostný: "#22c55e",
  energický: "#f97316",
  melancholický: "#6366f1",
  temný: "#8b5cf6",
  nostalgický: "#eab308",
  agresivní: "#ef4444",
  klidný: "#06b6d4",
  toužebný: "#ec4899",
};

function getMoodColor(mood) {
  if (!mood) return "#4ade80";
  const key = Object.keys(MOOD_COLORS).find(k => mood.toLowerCase().includes(k));
  return key ? MOOD_COLORS[key] : "#4ade80";
}

export default function MoodAnalysis({ lyrics }) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  async function analyze() {
    setLoading(true);
    const res = await base44.integrations.Core.InvokeLLM({
      prompt: `Analyzuj emocionální náboj textu písně. Pro každou sekci (verse, chorus, bridge apod.) urči dominantní náladu a její intenzitu (0–10).
Doporuč také 3–4 vhodné barvy pro promo materiály na základě celkového emočního náboje.

Text:
${lyrics.slice(0, 2000)}

Odpovídej česky.`,
      response_json_schema: {
        type: "object",
        properties: {
          sections: {
            type: "array",
            items: {
              type: "object",
              properties: {
                name: { type: "string" },
                mood: { type: "string" },
                intensity: { type: "number" },
                note: { type: "string" }
              }
            }
          },
          overall_mood: { type: "string" },
          promo_colors: {
            type: "array",
            items: {
              type: "object",
              properties: {
                hex: { type: "string" },
                name: { type: "string" },
                reason: { type: "string" }
              }
            }
          },
          mood_summary: { type: "string" }
        }
      }
    });
    setResult(res);
    setLoading(false);
  }

  return (
    <div className="mt-4 border-t border-border/20 pt-3">
      <button
        onClick={() => { setOpen(v => !v); if (!open && !result && !loading) analyze(); }}
        className="flex items-center gap-2 text-xs text-muted-foreground hover:text-foreground transition-colors w-full text-left"
      >
        <Sparkles className="w-3.5 h-3.5 text-primary/70" />
        <span>AI analýza nálady</span>
        {loading && <Loader2 className="w-3 h-3 animate-spin ml-1" />}
        <span className="ml-auto">{open ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}</span>
      </button>

      {open && (
        <div className="mt-3 space-y-4">
          {loading && (
            <div className="flex items-center gap-2 text-xs text-muted-foreground py-4 justify-center">
              <Loader2 className="w-4 h-4 animate-spin" />
              Analyzuji emocionální náboj…
            </div>
          )}

          {result && (
            <>
              {/* Mood chart */}
              {result.sections?.length > 1 && (
                <div>
                  <p className="text-[10px] text-muted-foreground uppercase tracking-wider mb-2">Vývoj nálady</p>
                  <ResponsiveContainer width="100%" height={90}>
                    <AreaChart data={result.sections.map(s => ({ name: s.name, intenzita: s.intensity, mood: s.mood }))}>
                      <defs>
                        <linearGradient id="moodGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor={getMoodColor(result.overall_mood)} stopOpacity={0.5} />
                          <stop offset="95%" stopColor={getMoodColor(result.overall_mood)} stopOpacity={0.05} />
                        </linearGradient>
                      </defs>
                      <XAxis dataKey="name" tick={{ fontSize: 9, fill: 'hsl(150 5% 55%)' }} axisLine={false} tickLine={false} />
                      <YAxis domain={[0, 10]} hide />
                      <Tooltip
                        contentStyle={{ background: 'hsl(150 8% 10%)', border: '1px solid hsl(150 6% 18%)', borderRadius: 8, fontSize: 11 }}
                        formatter={(v, n, p) => [p.payload.mood, 'Nálada']}
                        labelFormatter={l => l}
                      />
                      <Area type="monotone" dataKey="intenzita" stroke={getMoodColor(result.overall_mood)} strokeWidth={2} fill="url(#moodGrad)" dot={{ fill: getMoodColor(result.overall_mood), r: 3 }} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              )}

              {/* Section moods */}
              <div className="space-y-1">
                {(result.sections || []).map((s, i) => (
                  <div key={i} className="flex items-center gap-2 text-xs">
                    <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: getMoodColor(s.mood) }} />
                    <span className="text-muted-foreground w-24 truncate flex-shrink-0">{s.name}</span>
                    <span className="text-foreground/80 flex-1">{s.mood}</span>
                    <div className="w-16 bg-muted/40 rounded-full h-1.5 flex-shrink-0">
                      <div className="h-1.5 rounded-full" style={{ width: `${(s.intensity / 10) * 100}%`, background: getMoodColor(s.mood) }} />
                    </div>
                  </div>
                ))}
              </div>

              {/* Summary */}
              {result.mood_summary && (
                <p className="text-xs text-foreground/60 leading-relaxed">{result.mood_summary}</p>
              )}

              {/* Promo colors */}
              {result.promo_colors?.length > 0 && (
                <div>
                  <p className="text-[10px] text-muted-foreground uppercase tracking-wider mb-2">Doporučené barvy pro promo</p>
                  <div className="flex gap-2 flex-wrap">
                    {result.promo_colors.map((c, i) => (
                      <div key={i} className="flex items-center gap-2 bg-muted/20 rounded-lg px-2 py-1.5">
                        <div className="w-5 h-5 rounded-md flex-shrink-0 border border-white/10" style={{ background: c.hex }} />
                        <div>
                          <p className="text-xs font-medium">{c.name}</p>
                          <p className="text-[10px] text-muted-foreground">{c.hex}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                  {result.promo_colors[0]?.reason && (
                    <p className="text-[11px] text-muted-foreground mt-1.5">{result.promo_colors[0].reason}</p>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}