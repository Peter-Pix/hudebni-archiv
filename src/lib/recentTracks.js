// Local recent tracks/albums list. Stored in localStorage, dispatches event for UI updates.
const KEY = "recent_tracks_v1";
const MAX = 12;

export function getRecent() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function recordRecent(id, title, kind = "track") {
  if (!id || !title) return;
  const current = getRecent().filter(r => r.id !== id);
  const next = [{ id, title, kind, ts: Date.now() }, ...current].slice(0, MAX);
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
    window.dispatchEvent(new Event("recent_tracks_changed"));
  } catch {
    // ignore quota
  }
}

export function clearRecent() {
  try {
    localStorage.removeItem(KEY);
    window.dispatchEvent(new Event("recent_tracks_changed"));
  } catch {
    // ignore
  }
}