import { useState, useEffect, useRef } from "react";
import { Send, Headphones, History, X, Plus } from "lucide-react";
import { aiChat } from "@/config/aiConfig";
import { BILLY_SYSTEM, buildCatalogContext, buildAttachmentsContext, enrichMessageWithContext } from "@/lib/billyContext";
import { cn } from "@/lib/utils";
import { saveConversation, getConversation, runArchiveSweep } from "@/lib/chatHistory";
import ChatHistorySidebar from "@/components/chat/ChatHistorySidebar";
import ThinkingIndicator from "@/components/ai/ThinkingIndicator";
import StopButton from "@/components/ai/StopButton";
import AIErrorState from "@/components/ai/AIErrorState";
import AttachmentPicker from "@/components/manager/AttachmentPicker";
import AttachmentChips from "@/components/manager/AttachmentChips";
import { createAbortableAI } from "@/lib/aiAbort";

const SCOPE = "billy";

export default function ManagerChat({ tracks, albums, presetMessage, onPresetConsumed }) {
  const [messages, setMessages] = useState([]);
  const [conversationId, setConversationId] = useState(null);
  const [historyRefresh, setHistoryRefresh] = useState(0);
  const [showHistory, setShowHistory] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [stopped, setStopped] = useState(false);
  const [attachments, setAttachments] = useState([]);
  const [showPicker, setShowPicker] = useState(false);
  const scrollRef = useRef(null);
  const greetedRef = useRef(false);
  const abortRef = useRef(null);

  useEffect(() => { runArchiveSweep(SCOPE); }, []);

  useEffect(() => {
    if (messages.length === 0) return;
    const id = saveConversation(SCOPE, { id: conversationId, messages });
    if (id && id !== conversationId) setConversationId(id);
    setHistoryRefresh(k => k + 1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [messages]);

  function buildSystem() {
    return BILLY_SYSTEM.replace("{{CATALOG_CONTEXT}}", buildCatalogContext(tracks, albums));
  }

  async function sendMessage(text) {
    const userText = text.trim();
    if (!userText || loading) return;
    setError(null);
    setStopped(false);

    const attachmentsContext = buildAttachmentsContext(attachments, tracks, albums);
    const enriched = enrichMessageWithContext(userText, tracks, albums);
    const finalUserText = attachmentsContext
      ? `${attachmentsContext}\n\n---\n\n${enriched}`
      : enriched;

    const next = [...messages, { role: "user", text: userText, attachments: attachments.length ? attachments : undefined }];
    setMessages(next);
    setInput("");
    setAttachments([]);
    setLoading(true);

    const ai = createAbortableAI();
    abortRef.current = ai;

    const historyMessages = [...next.slice(0, -1), { role: "user", text: finalUserText }];
    const history = historyMessages.map(m => `${m.role === "user" ? "Umělec" : "Billy"}: ${m.text}`).join("\n\n");

    try {
      const res = await ai.call(buildSystem(), history);
      if (res === null) {
        // aborted — do not append response, surface a small note instead
        setMessages([...next, { role: "billy", text: "_(generování zastaveno)_", system: true }]);
        setStopped(true);
      } else {
        setMessages([...next, { role: "billy", text: res || "..." }]);
      }
    } catch (err) {
      setError({ message: err.message, retry: () => sendMessage(text) });
      // remove user message from view so retry works cleanly? Keep it; just show error.
    }
    setLoading(false);
    abortRef.current = null;
  }

  function stopGeneration() {
    abortRef.current?.controller.abort();
  }

  function startNew() {
    setMessages([]);
    setConversationId(null);
    setError(null);
    greetedRef.current = false;
  }

  function loadConversation(id) {
    const conv = getConversation(SCOPE, id);
    if (!conv) return;
    setMessages(conv.messages || []);
    setConversationId(conv.id);
    setError(null);
    greetedRef.current = true;
    setShowHistory(false);
  }

  useEffect(() => {
    if (greetedRef.current) return;
    if (messages.length > 0) return;
    if (tracks.length === 0 && albums.length === 0) return;
    greetedRef.current = true;
    const ai = createAbortableAI();
    abortRef.current = ai;
    (async () => {
      setLoading(true);
      try {
        const res = await ai.call(
          buildSystem(),
          "Podívej se na katalog a napiš první zprávu. Max 3 věty. Pozdrav a řekni co vidíš jako největší problém nebo příležitost právě teď. Žádné odrážky, žádné nadpisy."
        );
        if (res !== null) setMessages([{ role: "billy", text: res || "Yo. Pojďme makat." }]);
      } catch {
        setMessages([{ role: "billy", text: "Yo. Pojďme makat — řekni mi, na čem jsi teď." }]);
      }
      setLoading(false);
      abortRef.current = null;
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tracks.length, albums.length]);

  useEffect(() => {
    if (presetMessage) {
      sendMessage(presetMessage);
      onPresetConsumed?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [presetMessage]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, loading]);

  return (
    <div className="flex h-full">
      {showHistory && (
        <div className="w-[220px] shrink-0">
          <ChatHistorySidebar
            scope={SCOPE}
            currentId={conversationId}
            onSelect={loadConversation}
            onNew={() => { startNew(); setShowHistory(false); }}
            onClose={() => setShowHistory(false)}
            refreshKey={historyRefresh}
          />
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0">
        <div className="flex items-center justify-end gap-1 px-3 py-1.5 border-b border-border/30">
          <button
            onClick={() => setShowHistory(s => !s)}
            className={cn(
              "flex items-center gap-1.5 text-[11px] px-2 py-1 rounded-md transition-colors",
              showHistory ? "bg-primary/15 text-primary" : "text-muted-foreground hover:text-foreground hover:bg-muted/30"
            )}
          >
            {showHistory ? <X className="w-3 h-3" /> : <History className="w-3 h-3" />}
            Historie
          </button>
        </div>

        <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
          {messages.map((m, i) => <Message key={i} message={m} />)}
          {loading && (
            <div className="flex items-start gap-2.5">
              <BillyAvatar />
              <div className="bg-muted/30 rounded-2xl rounded-tl-sm px-4 py-2.5">
                <ThinkingIndicator />
              </div>
            </div>
          )}
          {error && !loading && (
            <div className="pl-10">
              <AIErrorState message={error.message} onRetry={error.retry} />
            </div>
          )}
          {stopped && !loading && (
            <p className="text-[10px] text-muted-foreground italic text-center">Generování bylo zastaveno</p>
          )}
        </div>

        <div className="p-3 sm:p-4 border-t border-border/50">
          <div className="max-w-3xl mx-auto">
            <AttachmentChips
              attachments={attachments}
              onRemove={(a) => setAttachments(prev => prev.filter(x => !(x.kind === a.kind && x.id === a.id)))}
            />
            <div className="flex items-end gap-2">
              <div className="relative">
                <button
                  onClick={() => setShowPicker(s => !s)}
                  disabled={loading}
                  className={cn(
                    "h-10 w-10 shrink-0 rounded-xl border border-border/50 bg-card/40 hover:bg-card flex items-center justify-center transition-colors disabled:opacity-40",
                    showPicker && "bg-card border-primary/40 text-primary"
                  )}
                  title="Připojit kontext"
                >
                  <Plus className="w-4 h-4" />
                </button>
                {showPicker && (
                  <AttachmentPicker
                    tracks={tracks}
                    albums={albums}
                    attached={attachments}
                    onToggle={(item) => {
                      setAttachments(prev => {
                        const exists = prev.some(x => x.kind === item.kind && x.id === item.id);
                        return exists
                          ? prev.filter(x => !(x.kind === item.kind && x.id === item.id))
                          : [...prev, item];
                      });
                    }}
                    onClose={() => setShowPicker(false)}
                  />
                )}
              </div>
              <textarea
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={e => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    sendMessage(input);
                  }
                }}
                placeholder="Zeptej se Billyho..."
                rows={1}
                disabled={loading}
                className="flex-1 resize-none bg-card/40 border border-border/50 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-primary/40 max-h-32 disabled:opacity-50"
              />
              {loading ? (
                <StopButton onStop={stopGeneration} />
              ) : (
                <button
                  onClick={() => sendMessage(input)}
                  disabled={!input.trim()}
                  className="h-10 w-10 shrink-0 rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-40 flex items-center justify-center"
                >
                  <Send className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function BillyAvatar() {
  return (
    <div className="w-7 h-7 shrink-0 rounded-full bg-foreground text-background flex items-center justify-center">
      <Headphones className="w-3.5 h-3.5" />
    </div>
  );
}

function Message({ message }) {
  const isUser = message.role === "user";
  const isSystem = message.system;
  return (
    <div className={cn("flex items-start gap-2.5", isUser && "flex-row-reverse")}>
      {!isUser && <BillyAvatar />}
      <div className={cn("max-w-[80%] flex flex-col gap-1", isUser && "items-end")}>
        {message.attachments?.length > 0 && (
          <div className="flex flex-wrap gap-1 justify-end">
            {message.attachments.map(a => (
              <span
                key={`${a.kind}-${a.id}`}
                className="text-[10px] px-1.5 py-0.5 rounded-full bg-primary/15 border border-primary/30 text-primary/90"
              >
                {a.kind === "album" ? "💿" : "♪"} {a.title}
              </span>
            ))}
          </div>
        )}
        <div className={cn(
          "px-3.5 py-2.5 text-sm whitespace-pre-wrap leading-relaxed",
          isUser
            ? "bg-primary text-primary-foreground rounded-2xl rounded-tr-sm"
            : isSystem
              ? "bg-transparent text-muted-foreground italic text-xs"
              : "bg-muted/30 text-foreground rounded-2xl rounded-tl-sm"
        )}>
          {message.text.replace(/^_\((.+)\)_$/, "$1")}
        </div>
      </div>
    </div>
  );
}