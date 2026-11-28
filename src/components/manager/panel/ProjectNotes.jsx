import { useEffect, useState } from "react";
import { Plus, X } from "lucide-react";
import { getNotes, addNote, removeNote } from "@/lib/projectNotes";

export default function ProjectNotes() {
  const [notes, setNotes] = useState(getNotes());
  const [adding, setAdding] = useState(false);
  const [text, setText] = useState("");

  useEffect(() => {
    const h = () => setNotes(getNotes());
    window.addEventListener("project_notes_changed", h);
    return () => window.removeEventListener("project_notes_changed", h);
  }, []);

  function submit(e) {
    e.preventDefault();
    addNote(text);
    setText("");
    setAdding(false);
  }

  return (
    <div className="space-y-1.5">
      {!adding ? (
        <button
          onClick={() => setAdding(true)}
          className="w-full flex items-center gap-1.5 px-2 py-1 text-[11px] text-muted-foreground hover:text-foreground transition-colors"
        >
          <Plus className="w-3 h-3" />
          Nový nápad
        </button>
      ) : (
        <form onSubmit={submit} className="flex gap-1">
          <input
            autoFocus
            value={text}
            onChange={e => setText(e.target.value)}
            onBlur={() => { if (!text) setAdding(false); }}
            placeholder="Co tě napadlo?"
            className="flex-1 h-7 px-2 bg-card/60 border border-border/40 rounded text-xs focus:outline-none focus:border-primary/40"
          />
        </form>
      )}

      {notes.length === 0 && !adding && (
        <p className="text-[11px] text-muted-foreground/60 italic px-2">
          Sem si zapiš nápady, hlášky, koncepty.
        </p>
      )}

      <div className="space-y-1">
        {notes.slice(0, 6).map(n => (
          <div key={n.id} className="group flex items-start gap-1.5 px-2 py-1 rounded hover:bg-card/40">
            <span className="text-xs text-foreground/80 flex-1 break-words">{n.text}</span>
            <button
              onClick={() => removeNote(n.id)}
              className="text-muted-foreground/40 hover:text-destructive opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-all shrink-0 mt-0.5"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}