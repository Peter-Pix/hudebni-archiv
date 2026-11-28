import { useState } from "react";
import { base44 } from "@/api/base44Client";
import { X, Megaphone, Loader2, Copy, Check, Image, Wand2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const PLATFORMS = [
  { key: "instagram", label: "Instagram" },
  { key: "tiktok", label: "TikTok" },
  { key: "twitter", label: "Twitter / X" },
  { key: "facebook", label: "Facebook" },
];

function CopyBtn({ text }) {
  const [copied, setCopied] = useState(false);
  return (
    <button onClick={() => { navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 1500); }}
      className="text-muted-foreground hover:text-foreground transition-colors">
      {copied ? <Check className="w-3.5 h-3.5 text-primary" /> : <Copy className="w-3.5 h-3.5" />}
    </button>
  );
}

export default function TrackPromoModal({ track, onClose }) {
  const [platform, setPlatform] = useState("instagram");
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState(() => {
    try { return track.ai_tool_data ? JSON.parse(track.ai_tool_data) : {}; } catch { return {}; }
  });
  const [genImageLoading, setGenImageLoading] = useState(false);
  const result = data.promo?.[platform] || null;
  const imageUrl = data.promo_image || null;

  async function persist(patch) {
    const merged = { ...data, ...patch };
    setData(merged);
    await base44.entities.Track.update(track.id, { ai_tool_data: JSON.stringify(merged) });
  }

  async function generate() {
    setLoading(true);
    const res = await base44.integrations.Core.InvokeLLM({
      prompt: `Jsi expert na hudební marketing a sociální sítě. Vytvoř promo materiály pro skladbu na platformu ${platform}.

Skladba: "${track.title}"
BPM: ${track.bpm || 'neznámé'}
Tónina: ${track.key || 'neznámá'}
Žánr: ${(track.genre || []).join(', ') || 'neznámý'}
Úryvek textu: ${(track.lyrics || '').slice(0, 500) || '(bez textu)'}

Vytvoř: caption, 3 různé varianty popisků (kratší, delší, emotivní), relevantní hashtags (15–20), nejlepší čas pro publikování, a tip na vizuál/video. Odpovídej česky.`,
      response_json_schema: {
        type: "object",
        properties: {
          captions: { type: "array", items: { type: "object", properties: { label: { type: "string" }, text: { type: "string" } } } },
          hashtags: { type: "array", items: { type: "string" } },
          best_time: { type: "string" },
          visual_tip: { type: "string" },
          strategy_note: { type: "string" }
        }
      }
    });
    await persist({ promo: { ...(data.promo || {}), [platform]: res } });
    setLoading(false);
  }

  async function generateCoverImage() {
    setGenImageLoading(true);
    const res = await base44.integrations.Core.GenerateImage({
      prompt: `Music single cover art for a song called "${track.title}". Genre: ${(track.genre || []).join(', ') || 'electronic'}. Dark, moody, artistic, high quality album artwork, modern aesthetic, no text.`,
      existing_image_urls: track.cover_image ? [track.cover_image] : undefined
    });
    await persist({ promo_image: res.url });
    setGenImageLoading(false);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-card border border-border/50 rounded-2xl w-full max-w-xl max-h-[88vh] flex flex-col shadow-2xl">
        <div className="flex items-center justify-between px-5 py-4 border-b border-border/30 flex-shrink-0">
          <div className="flex items-center gap-2">
            <Megaphone className="w-4 h-4 text-primary" />
            <h2 className="font-semibold">Promo materiály — {track.title}</h2>
          </div>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground"><X className="w-4 h-4" /></button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {/* Platform picker */}
          <div className="flex gap-2 flex-wrap">
            {PLATFORMS.map(p => (
              <button key={p.key} onClick={() => setPlatform(p.key)}
                className={cn("text-xs px-3 py-1.5 rounded-full border transition-colors",
                  platform === p.key ? "bg-primary/20 border-primary/40 text-primary" : "border-border/50 text-muted-foreground hover:text-foreground")}>
                {p.label}
              </button>
            ))}
          </div>

          <Button onClick={generate} disabled={loading} className="w-full gap-2">
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Megaphone className="w-4 h-4" />}
            {loading ? "Generuji..." : `Generovat promo pro ${PLATFORMS.find(p => p.key === platform)?.label}`}
          </Button>

          {result && (
            <div className="space-y-4">
              {/* Captions */}
              {(result.captions || []).map((c, i) => (
                <div key={i} className="bg-muted/30 border border-border/30 rounded-xl p-3">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-semibold text-primary/80">{c.label}</span>
                    <CopyBtn text={c.text} />
                  </div>
                  <p className="text-sm text-foreground/80 leading-relaxed whitespace-pre-line">{c.text}</p>
                </div>
              ))}

              {/* Hashtags */}
              {result.hashtags?.length > 0 && (
                <div className="bg-muted/20 border border-border/30 rounded-xl p-3">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Hashtags</span>
                    <CopyBtn text={result.hashtags.map(h => h.startsWith('#') ? h : `#${h}`).join(' ')} />
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {result.hashtags.map((h, i) => (
                      <span key={i} className="text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-full">
                        {h.startsWith('#') ? h : `#${h}`}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                {result.best_time && (
                  <div className="bg-muted/20 border border-border/30 rounded-xl p-3">
                    <p className="text-[10px] text-muted-foreground uppercase tracking-wider mb-1">Nejlepší čas</p>
                    <p className="text-sm">{result.best_time}</p>
                  </div>
                )}
                {result.visual_tip && (
                  <div className="bg-muted/20 border border-border/30 rounded-xl p-3">
                    <p className="text-[10px] text-muted-foreground uppercase tracking-wider mb-1">Vizuál tip</p>
                    <p className="text-sm">{result.visual_tip}</p>
                  </div>
                )}
              </div>

              {result.strategy_note && (
                <div className="bg-primary/5 border border-primary/20 rounded-xl p-3">
                  <p className="text-sm text-foreground/70 leading-relaxed">{result.strategy_note}</p>
                </div>
              )}
            </div>
          )}

          {/* Cover image generation */}
          <div className="border-t border-border/20 pt-4">
            <div className="flex items-center justify-between mb-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">AI Promo vizuál</p>
            </div>
            {imageUrl ? (
              <div className="space-y-2">
                <img src={imageUrl} alt="Generated cover" className="w-full rounded-xl border border-border/30" />
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" className="flex-1" onClick={generateCoverImage} disabled={genImageLoading}>
                    {genImageLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Wand2 className="w-3.5 h-3.5" />}
                    Znovu generovat
                  </Button>
                  <Button variant="outline" size="sm" className="flex-1" onClick={() => { const a = document.createElement('a'); a.href = imageUrl; a.download = `${track.title}-cover.jpg`; a.click(); }}>
                    Stáhnout
                  </Button>
                </div>
              </div>
            ) : (
              <Button variant="outline" className="w-full gap-2" onClick={generateCoverImage} disabled={genImageLoading}>
                {genImageLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Image className="w-4 h-4" />}
                {genImageLoading ? "Generuji vizuál..." : "Generovat promo vizuál (AI)"}
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}