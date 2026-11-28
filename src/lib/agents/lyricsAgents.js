// Additional AI agents for selection-aware lyrics editing.
// Uses the unified aiChat from aiConfig so user's chosen provider/model is respected.
import { aiChat } from "@/config/aiConfig";
import { getActiveSystemPrompt } from "@/config/promptModes";

const SYS_PURE = `Jsi expert na český rap a poezii. Odpovídej VŽDY pouze samotným výstupem bez úvodu, vysvětlení nebo poznámek.`;

// Generate N variants of a replacement for the given selection (line, lines, section, full).
// scope describes what is being replaced for the prompt.
export async function generateVariants({ original, scope, instruction, count = 3, context = "" }) {
  const sys = `${getActiveSystemPrompt()}\n\n${SYS_PURE} Vrať přesně ${count} variant. Každou variantu odděl řádkem '---'. Žádné nadpisy ani číslování.`;
  const prompt = `Přepiš následující ${scope}. ${instruction || "Navrhni lepší obraty, zachovej smysl, rytmus a styl."}
${context ? `Kontext písně:\n${context.slice(0, 500)}\n\n` : ""}Původní text:
${original}`;

  const result = await aiChat(sys, prompt);
  if (!result) return [];

  const parts = result
    .split(/^\s*---\s*$/m)
    .map(p => p.trim())
    .filter(p => p.length > 0);

  return parts.slice(0, count);
}

// Quick AI review of lyrics (returns short critique)
export async function reviewLyrics(text, context = "") {
  const sys = `${getActiveSystemPrompt()}\n\nJsi přísný editor textů pro český rap. Píšeš v 3-5 větách česky. Žádné odrážky, žádné nadpisy. Mluv konkrétně.`;
  const prompt = `Zhodnoť tento text: co funguje, co ne, jeden konkrétní tip co změnit.${context ? `\nKontext: ${context}` : ""}\n\nText:\n${text}`;
  return await aiChat(sys, prompt);
}

// Suggest a better phrasing — single best line replacement
export async function suggestBetterPhrasing(line, context = "") {
  const sys = `${getActiveSystemPrompt()}\n\n${SYS_PURE}`;
  const prompt = `Navrhni 3 lepší obraty pro tento řádek. Zachovej rytmus a smysl. Každý návrh na nový řádek, bez číslování.${context ? `\nKontext: ${context.slice(0, 300)}` : ""}\n\nŘádek: ${line}`;
  const result = await aiChat(sys, prompt);
  return result
    .split("\n")
    .map(r => r.replace(/^[-*•\d.)\s]+/, "").trim())
    .filter(r => r.length > 0 && r.length < 200)
    .slice(0, 3);
}

// Continue the current section: return ONLY the new lines to append.
export async function continueSection({ text = "", type = "Sloka", context = "" } = {}) {
  const sys = `${getActiveSystemPrompt()}\n\n${SYS_PURE}
Pokračuj plynule v psaní dané sekce písně ve stejném stylu, rytmu a rýmovém schématu. Vrať POUZE nové pokračování (1-2 verše), bez opakování již napsaného textu, bez uvozovek, bez vysvětlení a bez nadpisů.`;
  const prompt = `Sekce: ${type}.${context ? `\nKontext skladby:\n${context.slice(0, 400)}\n` : ""}
Dosavadní text sekce:
${text.trim() ? text : "(zatím prázdné, navrhni úvodní verš)"}

Pokračuj:`;
  const raw = await aiChat(sys, prompt);
  return (raw || "")
    .replace(/^```[a-z]*\s*|```$/gi, "")
    .replace(/^(pokračování|návrh|doplnění)\s*:\s*/i, "")
    .replace(/^["'„“]|["'“”]$/g, "")
    .trim();
}

// Quick rhyme suggestions for a word (uses the selected model).
export async function rhymeSuggestions(word, context = "", count = 8) {
  const sys = `${getActiveSystemPrompt()}\n\n${SYS_PURE}
Jsi expert na české rýmy pro rap. Pro dané slovo vrať ${count} funkčních českých rýmů (jedno slovo nebo krátký obrat). Každý rým na nový řádek, bez číslování a bez vysvětlení.`;
  const prompt = `Slovo: "${word}"${context ? `\nKontext textu:\n${context.slice(0, 300)}` : ""}`;
  const raw = await aiChat(sys, prompt);
  return (raw || "")
    .split("\n")
    .map(r => r.replace(/^[-*•\d.)\s]+/, "").replace(/[.,;:]+$/, "").trim())
    .filter(r => r && r.length <= 30 && r.toLowerCase() !== String(word).toLowerCase())
    .slice(0, count);
}