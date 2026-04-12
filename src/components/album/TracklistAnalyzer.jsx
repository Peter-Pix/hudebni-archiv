import { useState } from "react";
import { base44 } from "@/api/base44Client";
import { Wand2, Loader2, X, ChevronDown, ChevronRight, AlertTriangle, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function TracklistAnalyzer({ tracks, onClose }) {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [expanded, setExpanded] = useState(null);

  async function analyze() {
    setLoading(true);
    setResult(null);

    const tracksInfo = tracks.map((t, i) => ({
      number: i + 1,
      title: t.title,
      bpm: t.bpm,
      key: t.key,
      hasLyrics: !!(t.lyrics || t.lyrics_v2),
      lyricsSnippet: (t.lyrics || t.lyrics_v2 || '').slice(0, 400),
    }));

    const res = await base44.integrations.Core.InvokeLLM({
      prompt: `Jsi hudební producent a A&R konzultant. Analyzuj tracklist alba a doporuč optimální pořadí pro vydání.

Tracky alba:
${tracksInfo.map(t => `#${t.number} "${t.title}" — BPM: ${t.bpm || '?'}, Tónina: ${t.key || '?'}\nText (úryvek): ${t.lyricsSnippet || '(bez textu)'}`).join('\n\n')}

Dej 3 různé varianty pořadí s odůvodněním každé. Také identifikuj, který track nejméně sedí do kontextu alba a proč. Odpovídej česky.`,
      response_json_schema: {
        type: "object",
        properties: {
          variants: {
            type: "array",
            items: {
              type: "object",
              properties: {
                name: { type: "string" },
                description: { type: "string" },
                order: { type: "array", items: { type: "number" } },
                rationale: { type: "string" }
              }
            }
          },
          weak_track: {
            type: "object",
            properties: {
              track_number: { type: "number" },
              title: { type: "string" },
              reason: { type: "string" }
            }
          },
          overall_notes: { type: "string" }
        }
      },
      model: "claude_sonnet_4_6"
    });

    setResult(res);
    setLoading(false);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-card border border-border/50 rounded-2xl w-full max-w-2xl max-h-[85vh] flex flex-col shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-border/30 flex-shrink-0">
          <div className="flex items-center gap-2">
            <Wand2 className="w-4 h-4 text-primary" />
            <h2 className="font-semibold">AI analýza tracklist pořadí</h2>
          </div>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {!result && !loading && (
            <div className="text-center py-8">
              <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-4">
                <Wand2 className="w-7 h-7 text-primary" />
              </div>
              <h3 className="font-semibold mb-2">Analýza pořadí alba</h3>
              <p className="text-sm text-muted-foreground mb-6 max-w-sm mx-auto">
                AI analyzuje texty, BPM a tóniny všech tracků a navrhne 3 různé varianty optimálního pořadí.
              </p>
              <div className="text-xs text-muted-foreground mb-6 bg-muted/30 rounded-xl p-3 text-left space-y-1 max-w-sm mx-auto">
                {tracks.map((t, i) => (
                  <div key={t.id} className="flex items-center gap-2">
                    <span className="text-muted-foreground/50 w-4 text-right">{i + 1}.</span>
                    <span className="flex-1 truncate">{t.title}</span>
                    {t.lyrics && <span className="text-primary/60 text-[10px]">text ✓</span>}
                  </div>
                ))}
              </div>
              <Button onClick={analyze} className="gap-2">
                <Wand2 className="w-4 h-4" />
                Spustit analýzu
              </Button>
              <p className="text-[10px] text-muted-foreground mt-2">Používá pokročilý AI model · více kreditů</p>
            </div>
          )}

          {loading && (
            <div className="flex flex-col items-center justify-center py-16 gap-3">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
              <p className="text-sm text-muted-foreground">AI analyzuje tracklist…</p>
            </div>
          )}

          {result && (
            <div className="space-y-4">
              {/* Variants */}
              {(result.variants || []).map((v, i) => (
                <div key={i} className="border border-border/40 rounded-xl overflow-hidden">
                  <button
                    onClick={() => setExpanded(expanded === i ? null : i)}
                    className="w-full flex items-center gap-3 px-4 py-3 bg-card/40 hover:bg-card/70 transition-colors text-left"
                  >
                    <div className="w-6 h-6 rounded-full bg-primary/20 text-primary text-xs font-bold flex items-center justify-center flex-shrink-0">
                      {i + 1}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm">{v.name}</p>
                      <p className="text-xs text-muted-foreground truncate">{v.description}</p>
                    </div>
                    {expanded === i ? <ChevronDown className="w-4 h-4 text-muted-foreground" /> : <ChevronRight className="w-4 h-4 text-muted-foreground" />}
                  </button>
                  {expanded === i && (
                    <div className="px-4 py-3 space-y-3 border-t border-border/20">
                      <div className="space-y-1">
                        {(v.order || []).map((trackNum, pos) => {
                          const t = tracks.find((_, idx) => idx + 1 === trackNum) || tracks[trackNum - 1];
                          return (
                            <div key={pos} className="flex items-center gap-2 text-sm">
                              <span className="text-muted-foreground/50 w-5 text-right text-xs">{pos + 1}.</span>
                              <span className={cn("flex-1", pos === 0 && "text-primary font-medium")}>{t?.title || `Track ${trackNum}`}</span>
                              {t?.bpm && <span className="text-xs text-muted-foreground">{Math.round(t.bpm)} BPM</span>}
                            </div>
                          );
                        })}
                      </div>
                      <p className="text-sm text-foreground/70 leading-relaxed border-t border-border/20 pt-3">{v.rationale}</p>
                    </div>
                  )}
                </div>
              ))}

              {/* Weak track */}
              {result.weak_track && (
                <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <AlertTriangle className="w-4 h-4 text-amber-400" />
                    <p className="text-sm font-semibold text-amber-300">Nejméně vhodný track pro album</p>
                  </div>
                  <p className="text-sm font-medium mb-1">„{result.weak_track.title}"</p>
                  <p className="text-sm text-foreground/70">{result.weak_track.reason}</p>
                </div>
              )}

              {/* Overall notes */}
              {result.overall_notes && (
                <div className="bg-card/30 border border-border/30 rounded-xl p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <Star className="w-4 h-4 text-primary" />
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Celkové poznámky</p>
                  </div>
                  <p className="text-sm text-foreground/70 leading-relaxed">{result.overall_notes}</p>
                </div>
              )}

              <Button variant="outline" size="sm" onClick={analyze} className="w-full gap-2">
                <Wand2 className="w-3.5 h-3.5" />
                Znovu analyzovat
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}