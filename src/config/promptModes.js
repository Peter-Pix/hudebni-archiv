// System prompt modes for Textové Studio (LyricStudio).
// Active mode + per-mode prompt overrides persist in localStorage.
// Lyrics/text agents prepend the active mode prompt to their own system prompt,
// so switching modes instantly changes AI behaviour without extra wiring.

const ACTIVE_KEY = "lyrics_prompt_mode";
const OVERRIDE_KEY = "lyrics_prompt_mode_overrides";

export const PROMPT_MODES = {
  creative: {
    id: "creative",
    label: "Kreativní",
    description: "Volná inspirace, metafory, emoce, hříčky se slovy.",
    icon: "Sparkles",
    systemPrompt: "Jsi kreativní spolutvůrce textů pro český rap a poezii. Mysli nekonvenčně — hraj si s metaforami, obrazy, rytmem a zvukem slov. Prioritou je emocionální síla a autenticita, ne technická dokonalost. Zachovej smysl a autorův hlas, ale neboj se být odvážný a netradiční. Odpovídej stručně, bez zbytečných úvodů a vysvětlování."
  },
  analytical: {
    id: "analytical",
    label: "Analytický",
    description: "Přesná technická úprava — slabiky, rýmy, struktura, konzistence.",
    icon: "Microscope",
    systemPrompt: "Jsi přísný technický editor textů pro český rap a poezii. Dbáš na přesnost: počet slabik, rýmové schéma, rytmus, strukturu sekcí a konzistenci. Pracuj chirurgicky přesně — zachovej smysl a autorův hlas, ale optimalizuj technické provedení. Žádné ozdoby ani experimenty. Odpovídej stručně, jen upraveným textem nebo konkrétní technickou poznámkou."
  }
};

const DEFAULT_MODE_ID = "creative";

export function getActivePromptModeId() {
  try {
    const id = localStorage.getItem(ACTIVE_KEY);
    if (id && PROMPT_MODES[id]) return id;
  } catch {}
  return DEFAULT_MODE_ID;
}

export function getActivePromptMode() {
  return PROMPT_MODES[getActivePromptModeId()];
}

export function setActivePromptMode(id) {
  if (!PROMPT_MODES[id]) return;
  try { localStorage.setItem(ACTIVE_KEY, id); } catch {}
}

export function getPromptOverrides() {
  try {
    return JSON.parse(localStorage.getItem(OVERRIDE_KEY) || "{}");
  } catch {
    return {};
  }
}

export function setPromptOverride(id, prompt) {
  if (!PROMPT_MODES[id]) return;
  const overrides = getPromptOverrides();
  overrides[id] = prompt;
  try { localStorage.setItem(OVERRIDE_KEY, JSON.stringify(overrides)); } catch {}
}

export function resetPromptOverride(id) {
  const overrides = getPromptOverrides();
  delete overrides[id];
  try { localStorage.setItem(OVERRIDE_KEY, JSON.stringify(overrides)); } catch {}
}

export function getActiveSystemPrompt() {
  const id = getActivePromptModeId();
  const overrides = getPromptOverrides();
  return overrides[id] ?? PROMPT_MODES[id].systemPrompt;
}