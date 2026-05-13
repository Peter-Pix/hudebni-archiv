// Local project notes / quick ideas. Stored in localStorage, dispatches event on change.
const KEY = "project_notes_v1";
const MAX = 50;

export function getNotes() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function save(notes) {
  try {
    localStorage.setItem(KEY, JSON.stringify(notes));
    window.dispatchEvent(new Event("project_notes_changed"));
  } catch {
    // ignore quota
  }
}

export function addNote(text) {
  const t = (text || "").trim();
  if (!t) return;
  const next = [
    { id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`, text: t, ts: Date.now() },
    ...getNotes(),
  ].slice(0, MAX);
  save(next);
}

export function removeNote(id) {
  save(getNotes().filter(n => n.id !== id));
}

export function clearNotes() {
  save([]);
}