import { useState } from "react";
import { Image as ImageIcon, Loader2, RefreshCw, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { generateVisual, getVariantUrls } from "@/lib/agents/imageAgent";
import { cn } from "@/lib/utils";

export default function VisualGenerator({ hook, trackTitle, emotion, postType }) {
  const [loading, setLoading] = useState(false);
  const [main, setMain] = useState(null);
  const [variants, setVariants] = useState([]);
  const [error, setError] = useState(null);

  const isStory = postType === "story";
  const ratioClass = isStory ? "aspect-[9/16]" : "aspect-square";

  async function run() {
    setLoading(true);
    setError(null);
    try {
      const res = await generateVisual(hook, trackTitle, emotion, postType);
      setMain(res);
      setVariants(getVariantUrls(res.prompt, postType, 3));
    } catch (err) {
      setError(err.message || "Generování selhalo");
    }
    setLoading(false);
  }

  function swapVariant(v) {
    setMain(m => ({ ...m, url: v.url }));
  }

  if (!main && !loading) {
    return (
      <Button variant="outline" onClick={run} className="gap-1.5">
        <ImageIcon className="w-3.5 h-3.5" />
        Vygenerovat vizuál
      </Button>
    );
  }

  return (
    <div className="space-y-3 bg-card/30 border border-border/30 rounded-xl p-4">
      <div className="flex items-center justify-between">
        <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
          <ImageIcon className="w-3.5 h-3.5" /> Vizuál
        </h4>
        {main && !loading && (
          <div className="flex gap-1.5">
            <Button size="sm" variant="ghost" onClick={run} className="h-7 gap-1 text-xs">
              <RefreshCw className="w-3 h-3" /> Regenerovat
            </Button>
            <a
              href={main.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs h-7 px-2.5 rounded-md hover:bg-muted/40 text-muted-foreground hover:text-foreground transition-colors"
            >
              <Download className="w-3 h-3" /> Stáhnout
            </a>
          </div>
        )}
      </div>

      {loading && (
        <div className={cn("w-full rounded-lg bg-muted/40 overflow-hidden relative", ratioClass)}>
          <div className="absolute inset-0 shimmer-bg" />
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="text-xs text-muted-foreground">Generuji vizuál...</span>
          </div>
        </div>
      )}

      {!loading && main && (
        <>
          <div className={cn("w-full rounded-lg overflow-hidden bg-muted/30", ratioClass)}>
            <img src={main.url} alt="" className="w-full h-full object-cover" />
          </div>

          {variants.length > 0 && (
            <div className="grid grid-cols-3 gap-2">
              {variants.map(v => (
                <button
                  key={v.id}
                  onClick={() => swapVariant(v)}
                  className="aspect-square rounded-md overflow-hidden bg-muted/30 hover:ring-2 hover:ring-primary/50 transition-all"
                >
                  <img src={v.url} alt="" className="w-full h-full object-cover" loading="lazy" />
                </button>
              ))}
            </div>
          )}

          {main.prompt && (
            <p className="text-[10px] text-muted-foreground/70 italic line-clamp-2">
              Prompt: {main.prompt}
            </p>
          )}
        </>
      )}

      {error && <p className="text-xs text-destructive">{error}</p>}

      <style>{`
        @keyframes shimmer {
          0% { background-position: -200% 0; }
          100% { background-position: 200% 0; }
        }
        .shimmer-bg {
          background: linear-gradient(90deg, hsl(var(--muted) / 0.3) 0%, hsl(var(--muted) / 0.6) 50%, hsl(var(--muted) / 0.3) 100%);
          background-size: 200% 100%;
          animation: shimmer 2s infinite linear;
        }
      `}</style>
    </div>
  );
}