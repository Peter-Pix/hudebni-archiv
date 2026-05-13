// Local chat history with auto-archive after 7 days.
// Each "scope" gets its own bucket in localStorage (e.g. "advisor", "billy").
// Active conversations live in key `chat:<scope>:active`; archived in `chat:<scope>:archived`.

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

function key(scope, bucket) {
  return `chat:${scope}:${bucket}`;
}

function read(scope, bucket) {
  try {
    const raw = localStorage.getItem(key(scope, bucket));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function write(scope, bucket, list) {
  try {
    localStorage.setItem(key(scope, bucket), JSON.stringify(list));
  } catch {
    // ignore quota
  }
}

// Move conversations older than 7 days from active → archived.
export function runArchiveSweep(scope) {
  const now = Date.now();
  const active = read(scope, "active");
  const archived = read(scope, "archived");
  const stillActive = [];
  const newlyArchived = [];

  for (const c of active) {
    const last = c.updatedAt || c.createdAt || 0;
    if (now - last > WEEK_MS) newlyArchived.push({ ...c, archivedAt: now });
    else stillActive.push(c);
  }

  if (newlyArchived.length > 0) {
    write(scope, "active", stillActive);
    write(scope, "archived", [...newlyArchived, ...archived]);
  }
  return { active: stillActive, archived: read(scope, "archived") };
}

export function listConversations(scope) {
  runArchiveSweep(scope);
  return {
    active: read(scope, "active"),
    archived: read(scope, "archived")
  };
}

export function getConversation(scope, id) {
  if (!id) return null;
  return [...read(scope, "active"), ...read(scope, "archived")].find(c => c.id === id) || null;
}

function genId() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function deriveTitle(messages) {
  const firstUser = messages.find(m => m.role === "user");
  const text = (firstUser?.text || "").trim();
  if (!text) return "Nová konverzace";
  return text.length > 48 ? text.slice(0, 45) + "…" : text;
}

// Save or update a conversation. Returns the conversation id.
export function saveConversation(scope, { id, messages, title }) {
  if (!messages || messages.length === 0) return id || null;
  const active = read(scope, "active");
  const now = Date.now();
  const idx = id ? active.findIndex(c => c.id === id) : -1;

  if (idx >= 0) {
    active[idx] = {
      ...active[idx],
      messages,
      title: title || active[idx].title || deriveTitle(messages),
      updatedAt: now
    };
    write(scope, "active", active);
    return active[idx].id;
  }

  const newConv = {
    id: id || genId(),
    title: title || deriveTitle(messages),
    messages,
    createdAt: now,
    updatedAt: now
  };
  write(scope, "active", [newConv, ...active]);
  return newConv.id;
}

export function deleteConversation(scope, id) {
  write(scope, "active", read(scope, "active").filter(c => c.id !== id));
  write(scope, "archived", read(scope, "archived").filter(c => c.id !== id));
}

export function unarchiveConversation(scope, id) {
  const archived = read(scope, "archived");
  const conv = archived.find(c => c.id === id);
  if (!conv) return;
  write(scope, "archived", archived.filter(c => c.id !== id));
  const restored = { ...conv, updatedAt: Date.now() };
  delete restored.archivedAt;
  write(scope, "active", [restored, ...read(scope, "active")]);
}