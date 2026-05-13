import { useState, useEffect, useRef } from "react";
import { Send, X, Sparkles } from "lucide-react";
import { getUIPrefs } from "@/config/uiPrefs";
import { cn } from "@/lib/utils";
import { createAbortableAI } from "@/lib/aiAbort";
import ThinkingIndicator from "@/components/ai/ThinkingIndicator";
import StopButton from "@/components/ai/StopButton";
import AIErrorState from "@/components/ai/AIErrorState";

const SYSTEM = "Jsi stručný poradce pro hudební tvorbu. Odpovídáš v 1-3 větách. Žádné odrážky. Buď konkrétní. Mluv česky.";

export default function Advisor({ context }) {
  const [enabled, setEnabled] = useState(true);
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const scrollRef = useRef(null);
  const initRef = useRef(false);
  const abortRef = useRef(null);

  useEffect(() => {
    setEnabled(getUIPrefs().showAdvisor);
    const handler = () => setEnabled(getUIPrefs().showAdvisor);
    window.addEventListener("ui_prefs_changed", handler);
    return () => window.removeEventListener("ui_prefs_changed", handler);
  }, []);

  useEffect(() => {
    if (!open || initRef.current) return;
    initRef.current = true;
    const ai = createAbortableAI();
    abortRef.current = ai;
    (async () => {
      setLoading(true);
      try {
        const res = await ai.call(SYSTEM, `Kontext: ${context}\n\nDej mi krátký tip nebo postřeh k tomu, na čem teď pracuji.`);
        if (res !== null) setMessages([{ role: "assistant", text: res || "Tak co tě pálí?" }]);
      } catch {
        setMessages([{ role: "assistant", text: "Tak co tě pálí?" }]);
      }
      setLoading(false);
      abortRef.current = null;
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, loading]);

  async function send(textOverride) {
    const text = (textOverride ?? input).trim();
    if (!text || loading) return;
    setError(null);
    const next = [...messages, { role: "user", text }];
    setMessages(next);
    setInput("");
    setLoading(true);
    const ai = createAbortableAI();
    abortRef.current = ai;
    try {
      const history = next.slice(-8).map(m => `${m.role === "user" ? "Uživatel" : "Ty"}: ${m.text}`).join("\n");
      const res = await ai.call(SYSTEM, `Kontext: ${context}\n\n${history}`);
      if (res === null) {
        setMessages(prev => prev.slice(0, -1));
      } else {
        setMessages([...next, { role: "assistant", text: res || "..." }]);
      }
    } catch (err) {
      setError({ message: err.message, retry: () => send(text) });
    }
    setLoading(false);
    abortRef.current = null;
  }

  function stop() { abortRef.current?.controller.abort(); }

  if (!enabled) return null;

  return (
    <div className="absolute right-6 bottom-6 z-30 pointer-events-none">
      {open && (
        <div className="pointer-events-auto mb-3 w-[320px] h-[420px] bg-card border border-border/60 rounded-2xl shadow-2xl flex flex-col overflow-hidden">
          <div className="flex items-center justify-between px-3 py-2 border-b border-border/50">
            <div className="flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-primary" />
              <span className="text-sm font-medium">Poradce</span>
            </div>
            <button onClick={() => setOpen(false)} className="text-muted-foreground hover:text-foreground p-1">
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="px-3 py-1.5 border-b border-border/30 text-[10px] text-muted-foreground truncate">
            Kontext: {context || "—"}
          </div>

          <div ref={scrollRef} className="flex-1 overflow-y-auto p-3 space-y-2">
            {messages.map((m, i) => (
              <div key={i} className={cn(
                "text-xs rounded-lg px-2.5 py-2 max-w-[90%] whitespace-pre-wrap leading-relaxed",
                m.role === "user" ? "bg-primary/15 ml-auto" : "bg-muted/40 mr-auto"
              )}>
                {m.text}
              </div>
            ))}
            {loading && (
              <div className="bg-muted/40 rounded-lg px-2.5 py-2 mr-auto inline-flex">
                <ThinkingIndicator />
              </div>
            )}
            {error && !loading && (
              <AIErrorState message={error.message} onRetry={error.retry} compact />
            )}
          </div>

          <div className="p-2 border-t border-border/50 flex items-center gap-1.5">
            <input
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key === "Enter" && send()}
              placeholder="Zeptejte se..."
              disabled={loading}
              className="flex-1 h-8 px-2.5 bg-card/40 border border-border/50 rounded-md text-xs focus:outline-none focus:border-primary/40 disabled:opacity-50"
            />
            {loading ? (
              <StopButton onStop={stop} compact />
            ) : (
              <button
                onClick={() => send()}
                disabled={!input.trim()}
                className="w-8 h-8 rounded-md bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-40 flex items-center justify-center"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      )}

      <button
        onClick={() => setOpen(o => !o)}
        className="pointer-events-auto w-12 h-12 rounded-full bg-primary text-primary-foreground shadow-xl hover:bg-primary/90 flex items-center justify-center text-lg font-medium"
        aria-label="Otevřít poradce"
      >
        ✦
      </button>
    </div>
  );
}