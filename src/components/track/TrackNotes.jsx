import { useState, useEffect } from "react";
import { StickyNote, Plus, Trash2, Clock } from "lucide-react";
import { getState } from "@/lib/player/playerStore";
import { cn } from "@/lib/utils";

function formatTs(secs) {
  if (!secs && secs !== 0) return null;
  const m = Math.floor(secs / 60);
  const s = Math.floor(secs % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export default function TrackNotes({ trackId, audioUrl }) {
  const key = `track_notes_${trackId}`;
  const [notes, setNotes] = useState(() => {
    try { return JSON.parse(localStorage.getItem(key) || '[]'); } catch { return []; }
  });
  const [text, setText] = useState('');

  function save(updated) {
    setNotes(updated);
    localStorage.setItem(key, JSON.stringify(updated));
  }

  function addNote() {
    if (!text.trim()) return;
    const s = getState();
    const currentTrack = s.queue[s.index];
    const ts = audioUrl && currentTrack?.audio_file === audioUrl ? s.currentTime : null;
    const note = { id: Date.now(), text: text.trim(), timestamp: ts, created_at: new Date().toISOString() };
    save([...notes, note]);
    setText('');
  }

  function deleteNote(id) {
    save(notes.filter(n => n.id !== id));
  }

  return (
    <div className="mb-6">
      <div className="flex items-center gap-2 mb-3">
        <StickyNote className="w-3.5 h-3.5 text-muted-foreground" />
        <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Poznámky</h3>
      </div>

      <div className="flex gap-2 mb-3">
        <input
          value={text}
          onChange={e => setText(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && addNote()}
          placeholder="Přidat poznámku… (timestampuje se automaticky při přehrávání)"
          className="flex-1 h-8 px-3 text-sm bg-card/30 border border-border/50 rounded-lg focus:outline-none focus:ring-1 focus:ring-ring placeholder:text-muted-foreground/50"
        />
        <button
          onClick={addNote}
          disabled={!text.trim()}
          className="w-8 h-8 flex items-center justify-center rounded-lg bg-primary/10 text-primary hover:bg-primary/20 transition-colors disabled:opacity-40"
        >
          <Plus className="w-4 h-4" />
        </button>
      </div>

      {notes.length === 0 ? (
        <p className="text-xs text-muted-foreground/50 text-center py-4">Zatím žádné poznámky</p>
      ) : (
        <div className="space-y-2">
          {notes.map(note => (
            <div key={note.id} className="group flex items-start gap-2 bg-card/20 border border-border/20 rounded-xl px-3 py-2">
              {note.timestamp != null && (
                <span className="text-[10px] text-primary/70 font-mono mt-0.5 flex-shrink-0 flex items-center gap-1">
                  <Clock className="w-3 h-3" />{formatTs(note.timestamp)}
                </span>
              )}
              <p className="flex-1 text-sm text-foreground/80 leading-snug">{note.text}</p>
              <button
                onClick={() => deleteNote(note.id)}
                className="opacity-100 md:opacity-0 md:group-hover:opacity-100 text-muted-foreground hover:text-destructive transition-all flex-shrink-0"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}