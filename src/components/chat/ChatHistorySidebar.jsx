import { useEffect, useState } from "react";
import { MessageSquarePlus, Trash2, Clock, Archive, RotateCcw, X } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  listConversations,
  deleteConversation,
  unarchiveConversation
} from "@/lib/chatHistory";

function formatRelative(ts) {
  if (!ts) return "";
  const diff = Date.now() - ts;
  const m = Math.floor(diff / 60000);
  if (m < 1) return "teď";
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} h`;
  const d = Math.floor(h / 24);
  return `${d} d`;
}

export default function ChatHistorySidebar({
  scope,
  currentId,
  onSelect,
  onNew,
  onClose,
  refreshKey
}) {
  const [tab, setTab] = useState("active");
  const [data, setData] = useState({ active: [], archived: [] });

  function reload() {
    setData(listConversations(scope));
  }

  useEffect(() => {
    reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refreshKey, scope]);

  const list = tab === "active" ? data.active : data.archived;

  function handleDelete(e, id) {
    e.stopPropagation();
    if (!confirm("Smazat tuto konverzaci?")) return;
    deleteConversation(scope, id);
    reload();
    if (id === currentId) onNew?.();
  }

  function handleRestore(e, id) {
    e.stopPropagation();
    unarchiveConversation(scope, id);
    reload();
  }

  return (
    <div className="flex flex-col h-full bg-card/40 border-r border-border/40">
      <div className="flex items-center justify-between p-2.5 border-b border-border/40">
        <button
          onClick={onNew}
          className="flex items-center gap-1.5 text-xs px-2 py-1.5 rounded-md bg-primary/15 text-primary hover:bg-primary/25 transition-colors"
        >
          <MessageSquarePlus className="w-3.5 h-3.5" />
          Nová
        </button>
        {onClose && (
          <button
            onClick={onClose}
            className="text-muted-foreground hover:text-foreground p-1"
            aria-label="Zavřít historii"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      <div className="flex border-b border-border/40 text-[11px]">
        <button
          onClick={() => setTab("active")}
          className={cn(
            "flex-1 py-1.5 flex items-center justify-center gap-1.5 transition-colors",
            tab === "active" ? "text-foreground border-b border-primary" : "text-muted-foreground hover:text-foreground"
          )}
        >
          <Clock className="w-3 h-3" />
          Aktivní ({data.active.length})
        </button>
        <button
          onClick={() => setTab("archived")}
          className={cn(
            "flex-1 py-1.5 flex items-center justify-center gap-1.5 transition-colors",
            tab === "archived" ? "text-foreground border-b border-primary" : "text-muted-foreground hover:text-foreground"
          )}
        >
          <Archive className="w-3 h-3" />
          Archiv ({data.archived.length})
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-1.5">
        {list.length === 0 && (
          <p className="text-[11px] text-muted-foreground/70 italic p-3 text-center">
            {tab === "active" ? "Žádné konverzace." : "Archiv prázdný."}
          </p>
        )}
        {list.map(conv => (
          <button
            key={conv.id}
            onClick={() => onSelect?.(conv.id)}
            className={cn(
              "group w-full text-left p-2 rounded-md mb-1 transition-colors",
              conv.id === currentId ? "bg-primary/10 text-foreground" : "hover:bg-muted/30 text-foreground/85"
            )}
          >
            <div className="flex items-start justify-between gap-1">
              <p className="text-xs font-medium line-clamp-2 leading-snug flex-1">{conv.title}</p>
              <span className="flex gap-0.5 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity">
                {tab === "archived" && (
                  <span
                    role="button"
                    tabIndex={0}
                    onClick={(e) => handleRestore(e, conv.id)}
                    className="p-1 hover:text-primary cursor-pointer"
                    title="Obnovit"
                  >
                    <RotateCcw className="w-3 h-3" />
                  </span>
                )}
                <span
                  role="button"
                  tabIndex={0}
                  onClick={(e) => handleDelete(e, conv.id)}
                  className="p-1 hover:text-destructive cursor-pointer"
                  title="Smazat"
                >
                  <Trash2 className="w-3 h-3" />
                </span>
              </span>
            </div>
            <p className="text-[10px] text-muted-foreground mt-0.5">
              {formatRelative(conv.updatedAt)} · {conv.messages?.length || 0} zpráv
            </p>
          </button>
        ))}
      </div>

      <p className="text-[9px] text-muted-foreground/60 px-2.5 py-1.5 border-t border-border/40">
        Konverzace se po 7 dnech automaticky archivují.
      </p>
    </div>
  );
}