import { useEffect, useRef, useState } from "react";
import { Sparkles, RefreshCw, X, Loader2 } from "lucide-react";
import { rhymeSuggestions } from "@/lib/agents/lyricsAgents";

// Last word of the last non-empty line
function lastWordOf(text) {
  const lines = (text || "").split("\n").filter(l => l.trim());
  if (!lines.length) return "";
  const w = lines[lines.length - 1].trim().split(/\s+/).pop() || "";
  return w.replace(/[^\p{L}\p{N}]+/gu, "").trim();
}

export default function InlineRhymes({ text, trigger, onInsert }) {
  const [word, setWord] = useState("");
  const [rhymes, setRhymes] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const reqRef = useRef(0);
  const lastTrigger = useRef(0);
  const lastFetched = useRef("");

  async function fetchFor(w) {
    if (!w || w.length < 2) {
      setRhymes([]);
      setWord("");
      setLoading(false);
      return;
    }
    lastFetched.current = w;
    const id = ++reqRef.current;
    setLoading(true);
    setError(null);
    try {
      const res = await rhymeSuggestions(w, text);
      if (reqRef.current !== id) return;
      setWord(w);
      setRhymes(res);
    } catch (e) {
      if (reqRef.current === id) setError(e.message || "Rýmy se nepodařilo načíst.");
    } finally {
      if (reqRef.current === id) setLoading(false);
    }
  }

  useEffect(() => {
    if (!trigger || trigger === lastTrigger.current) return;
    lastTrigger.current = trigger;
    const w = lastWordOf(text);
    if (!w || w === lastFetched.current) return;
    fetchFor(w);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trigger]);

  function dismiss() {
    setRhymes([]);
    setWord("");
    setError(null);
  }

  if (!loading && !error && rhymes.length === 0) return null;

  return (
    <div className="rounded-xl border border-border/50 bg-card/40 px-3 py-2.5">
      <div className="flex items-center gap-2 mb-2">
        <Sparkles className="w-3.5 h-3.5 text-primary shrink-0" />
        <p className="text-[11px] text-muted-foreground flex-1 min-w-0 truncate">
          {loading
            ? "Hledám rýmy…"
            : error
              ? "Rýmy se nepodařilo načíst"
              : <>Rýmy pro <span className="text-foreground font-medium">„{word}"</span> · klikni pro vložení</>}
        </p>
        {loading && <Loader2 className="w-3.5 h-3.5 animate-spin text-muted-foreground shrink-0" />}
        <button
          onClick={() => fetchFor(word || lastWordOf(text))}
          disabled={loading}
          className="p-1 text-muted-foreground/60 hover:text-foreground transition-colors"
          title="Jiné rýmy"
        >
          <RefreshCw className="w-3.5 h-3.5" />
        </button>
        <button onClick={dismiss} className="p-1 text-muted-foreground/60 hover:text-foreground transition-colors" title="Zavřít">
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
      {error && <p className="text-[11px] text-destructive">{error}</p>}
      {rhymes.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {rhymes.map((r, i) => (
            <button
              key={`${r}-${i}`}
              onClick={() => { onInsert(r); dismiss(); }}
              className="text-xs px-2.5 py-1.5 rounded-full border border-border/40 bg-background/60 hover:bg-primary/10 hover:border-primary/40 transition-colors"
            >
              {r}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}