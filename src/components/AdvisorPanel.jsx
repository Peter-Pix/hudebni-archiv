import { useState, useEffect, useRef } from "react";
import { Sparkles, Send, ChevronRight, ChevronLeft, Loader2, History } from "lucide-react";
import { aiChat } from "@/config/aiConfig";
import { cn } from "@/lib/utils";
import { saveConversation, getConversation, runArchiveSweep } from "@/lib/chatHistory";
import ChatHistorySidebar from "@/components/chat/ChatHistorySidebar";

const SCOPE = "advisor";
const QUICK_TIPS_SYSTEM = `Jsi stručný poradce pro hudební tvorbu. Dáváš 3 konkrétní, akční tipy. Každý tip max 2 věty. Buď přímý. Odpovídej česky. Formát: JSON array [{"icon": "✏️|🎵|📱|🔥|⚡", "tip": "..."}]`;

function buildContextPrompt(context) {
  return `Kontext:\n${JSON.stringify(context, null, 2)}\n\nDej mi 3 tipy.`;
}

export default function AdvisorPanel({ context, mode = "track" }) {
  const [collapsed, setCollapsed] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [tips, setTips] = useState(null);
  const [loadingTips, setLoadingTips] = useState(false);
  const [messages, setMessages] = useState([]);
  const [conversationId, setConversationId] = useState(null);
  const [historyRefresh, setHistoryRefresh] = useState(0);
  const [input, setInput] = useState("");
  const [chatting, setChatting] = useState(false);
  const scrollRef = useRef(null);

  useEffect(() => { runArchiveSweep(SCOPE); }, []);

  useEffect(() => {
    if (messages.length === 0) return;
    const id = saveConversation(SCOPE, { id: conversationId, messages });
    if (id && id !== conversationId) setConversationId(id);
    setHistoryRefresh(k => k + 1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [messages]);

  const contextKey = JSON.stringify(context || {});
  useEffect(() => {
    if (!context) return;
    let cancelled = false;
    setLoadingTips(true);
    setTips(null);
    aiChat(QUICK_TIPS_SYSTEM, buildContextPrompt(context))
      .then(raw => {
        if (cancelled) return;
        try {
          const clean = raw.replace(/```json|```/g, "").trim();
          const parsed = JSON.parse(clean);
          setTips(Array.isArray(parsed) ? parsed : []);
        } catch {
          setTips([{ icon: "✦", tip: raw.slice(0, 200) || "Bez tipů." }]);
        }
      })
      .catch(() => { if (!cancelled) setTips([]); })
      .finally(() => { if (!cancelled) setLoadingTips(false); });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [contextKey]);

  function startNewConversation() {
    setMessages([]);
    setConversationId(null);
  }

  function loadConversation(id) {
    const conv = getConversation(SCOPE, id);
    if (!conv) return;
    setMessages(conv.messages || []);
    setConversationId(conv.id);
    setShowHistory(false);
  }

  async function sendChat() {
    const text = input.trim();
    if (!text || chatting) return;
    const next = [...messages, { role: "user", text }];
    setMessages(next);
    setInput("");
    setChatting(true);

    const system = `Jsi poradce pro hudební tvorbu. Mluvíš česky, stručně a věcně. Kontext: ${JSON.stringify(context)}.`;
    const history = next.slice(-10).map(m => `${m.role === "user" ? "Uživatel" : "Ty"}: ${m.text}`).join("\n");
    try {
      const res = await aiChat(system, history);
      setMessages(prev => [...prev, { role: "assistant", text: res || "..." }]);
    } catch (err) {
      setMessages(prev => [...prev, { role: "assistant", text: `Chyba: ${err.message}` }]);
    }
    setChatting(false);
    setTimeout(() => scrollRef.current?.scrollTo(0, scrollRef.current.scrollHeight), 50);
  }

  if (collapsed) {
    return (
      <button
        onClick={() => setCollapsed(false)}
        className="fixed right-0 top-1/2 -translate-y-1/2 z-30 bg-card border border-r-0 border-border/60 rounded-l-lg px-2 py-3 text-xs flex flex-col items-center gap-1.5 hover:bg-muted/40 transition-colors"
      >
        <ChevronLeft className="w-3.5 h-3.5 text-muted-foreground" />
        <span className="[writing-mode:vertical-rl] rotate-180 text-muted-foreground tracking-wider">✦ Poradce</span>
      </button>
    );
  }

  return (
    <aside className={cn(
      "fixed right-0 top-14 md:top-0 bottom-0 z-20 bg-card/60 backdrop-blur-xl border-l border-border/50 flex",
      showHistory ? "w-[480px]" : "w-[300px]"
    )}>
      {showHistory && (
        <div className="w-[180px] shrink-0">
          <ChatHistorySidebar
            scope={SCOPE}
            currentId={conversationId}
            onSelect={loadConversation}
            onNew={() => { startNewConversation(); setShowHistory(false); }}
            onClose={() => setShowHistory(false)}
            refreshKey={historyRefresh}
          />
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0">
        <div className="flex items-center justify-between p-3 border-b border-border/50">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-primary" />
            <h3 className="text-sm font-medium">Poradce</h3>
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setShowHistory(s => !s)}
              className={cn(
                "p-1 rounded hover:text-foreground transition-colors",
                showHistory ? "text-primary" : "text-muted-foreground"
              )}
              title="Historie konverzací"
            >
              <History className="w-4 h-4" />
            </button>
            <button onClick={() => setCollapsed(true)} className="text-muted-foreground hover:text-foreground p-1">
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-3 border-b border-border/50">
          <p className="text-[10px] uppercase tracking-wider text-muted-foreground mb-2">Rychlé tipy</p>
          {loadingTips && <p className="text-xs text-muted-foreground italic">Analyzuji...</p>}
          {!loadingTips && tips && tips.length > 0 && (
            <div className="space-y-1.5">
              {tips.map((t, i) => (
                <div key={i} className="bg-card/40 border border-border/40 rounded-lg p-2.5 text-xs flex items-start gap-2">
                  <span className="text-base shrink-0">{t.icon || "✦"}</span>
                  <span className="text-foreground/85">{t.tip}</span>
                </div>
              ))}
            </div>
          )}
          {!loadingTips && tips && tips.length === 0 && (
            <p className="text-xs text-muted-foreground italic">Bez tipů.</p>
          )}
        </div>

        <div ref={scrollRef} className="flex-1 overflow-y-auto p-3 space-y-2">
          {messages.length === 0 && (
            <p className="text-[11px] text-muted-foreground italic">Zeptejte se na cokoliv...</p>
          )}
          {messages.map((m, i) => (
            <div key={i} className={cn(
              "text-xs rounded-lg p-2.5 max-w-[90%]",
              m.role === "user"
                ? "bg-primary/15 text-foreground ml-auto"
                : "bg-muted/30 text-foreground/85 mr-auto"
            )}>
              {m.text}
            </div>
          ))}
          {chatting && (
            <div className="bg-muted/30 rounded-lg p-2.5 mr-auto inline-flex gap-1">
              <span className="w-1.5 h-1.5 bg-muted-foreground rounded-full animate-bounce" />
              <span className="w-1.5 h-1.5 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: "120ms" }} />
              <span className="w-1.5 h-1.5 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: "240ms" }} />
            </div>
          )}
        </div>

        <div className="p-3 border-t border-border/50">
          <div className="flex items-center gap-1.5">
            <input
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key === "Enter" && sendChat()}
              placeholder="Zeptejte se..."
              disabled={chatting}
              className="flex-1 h-8 px-2.5 bg-card/30 border border-border/50 rounded-md text-xs focus:outline-none focus:border-primary/40 disabled:opacity-50"
            />
            <button
              onClick={sendChat}
              disabled={chatting || !input.trim()}
              className="w-8 h-8 rounded-md bg-primary/15 hover:bg-primary/25 text-primary flex items-center justify-center disabled:opacity-50"
            >
              {chatting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
}