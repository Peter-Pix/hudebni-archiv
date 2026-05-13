import { useState } from "react";
import { Sparkles, Loader2, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { extractHook } from "@/lib/agents/socialAgents";

export default function HookPicker({ source, hook, setHook }) {
  const [hooks, setHooks] = useState([]);
  const [loading, setLoading] = useState(false);
  const [custom, setCustom] = useState("");

  async function runExtract() {
    setLoading(true);
    const lyrics = source.lyrics || source.customText || "";
    const result = await extractHook(lyrics, source.title || "Bez názvu");
    setHooks(result);
    setLoading(false);
  }

  function useCustom() {
    if (custom.trim()) setHook(custom.trim());
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <Button size="sm" onClick={runExtract} disabled={loading} className="gap-1.5">
          {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
          Extrahovat hook
        </Button>
        <span className="text-xs text-muted-foreground">nebo napište vlastní níže</span>
      </div>

      {hooks.length > 0 && (
        <div className="grid gap-2">
          {hooks.map((h, i) => {
            const active = hook === h.text;
            return (
              <button
                key={i}
                onClick={() => setHook(h.text)}
                className={cn(
                  "p-3 rounded-lg border text-left transition-all",
                  active ? "bg-primary/10 border-primary/40" : "bg-card/30 border-border/50 hover:border-border"
                )}
              >
                <div className="flex items-start gap-2">
                  {active && <Check className="w-3.5 h-3.5 text-primary mt-1 shrink-0" />}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium">{h.text}</p>
                    {h.reason && <p className="text-xs text-muted-foreground mt-1">{h.reason}</p>}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}

      <div className="flex items-center gap-2">
        <Input
          value={custom}
          onChange={e => setCustom(e.target.value)}
          placeholder="Vlastní hook..."
          className="bg-card/30 border-border/50 h-9 text-sm"
        />
        <Button size="sm" variant="outline" onClick={useCustom} disabled={!custom.trim()}>Použít</Button>
      </div>

      {hook && (
        <div className="text-xs text-muted-foreground border-l-2 border-primary/40 pl-3 py-1">
          Zvolený hook: <span className="text-foreground">{hook}</span>
        </div>
      )}
    </div>
  );
}