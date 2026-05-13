// Mini AI tools for the Track detail page.
// All agents use the unified aiChat so user provider/model is respected.
import { aiChat } from "@/config/aiConfig";

const PURE_OUTPUT = `Odpovídáš VÝHRADNĚ samotným výsledkem bez úvodu, vysvětlení nebo komentářů.`;

// 1) Spotify-ready format: clean structure, section labels, no production notes/SFX.
export async function formatForSpotify(lyrics) {
  const sys = `Jsi editor textů pro distribuci na streamovací platformy. ${PURE_OUTPUT}
Pravidla pro Spotify lyrics:
- Zachovej VŠECHNA slova původního textu, neměň význam ani rýmy.
- Sekce označ jako [Verse 1], [Chorus], [Bridge], [Outro], [Pre-Chorus] — anglicky, na samostatném řádku.
- Odstraň produkční poznámky typu "(Bass drop)", "(Sizzle)", "(Vocoder)", "*ad-lib*".
- Velká písmena na začátku každého řádku, žádná tečka na konci řádku.
- Mezi sekcemi prázdný řádek.
- Bez čísel řádků, bez markdownu, bez uvozovek.`;
  const prompt = `Naformátuj tento text pro Spotify Lyrics:\n\n${lyrics}`;
  return (await aiChat(sys, prompt))?.trim() || "";
}

// 2) Polish — fix small imperfections (typos, awkward rhymes, weak fillers) but keep structure.
export async function polishLyrics(lyrics, weaknesses = []) {
  const sys = `Jsi přísný editor českého rapu. ${PURE_OUTPUT}
Doladíš drobné nedokonalosti:
- oprav překlepy a gramatiku
- vyhladíš slabé výplně ("jakože", "no", "prostě") pokud nejsou stylové
- vylepšíš slabé rýmy nebo neohrabaný flow
- ZACHOVÁŠ původní strukturu, sekce a celkový smysl
- nic nepřidáváš ani neubíráš ze sekcí, jen vyhlazuješ`;
  const weakNote = weaknesses.length > 0
    ? `\nKonkrétní slabiny k řešení:\n${weaknesses.map(w => `- ${w}`).join('\n')}\n`
    : "";
  const prompt = `Dolaď tento text:${weakNote}\n${lyrics}`;
  return (await aiChat(sys, prompt))?.trim() || "";
}

// 3) Structure: first analyze + propose, return JSON.
export async function proposeStructureRewrite(lyrics, title = "") {
  const sys = `Jsi script doctor pro song structure. Odpovídej VÝHRADNĚ validním JSON bez markdownu.
JSON schema:
{
  "current_structure": "popis aktuální struktury v 1-2 větách",
  "issues": ["krátký problém 1", "krátký problém 2"],
  "proposed_changes": ["konkrétní změna 1", "konkrétní změna 2", "konkrétní změna 3"],
  "summary": "jedna věta proč to bude lepší"
}`;
  const prompt = `Analyzuj strukturu skladby${title ? ` "${title}"` : ""} a navrhni vylepšení (pořadí sekcí, délka, opakování, bridge, intro/outro):\n\n${lyrics}`;
  const raw = await aiChat(sys, prompt);
  try {
    const cleaned = raw.replace(/```json\s*|\s*```/g, "").trim();
    return JSON.parse(cleaned);
  } catch {
    return { current_structure: "", issues: [], proposed_changes: [raw?.slice(0, 300) || ""], summary: "" };
  }
}

// 3b) Apply structural rewrite as v2.
export async function applyStructureRewrite(lyrics, proposedChanges, title = "") {
  const sys = `Jsi script doctor pro song structure. ${PURE_OUTPUT}
Přepiš text dle navržených změn struktury. Zachovej hlas, témata a styl autora. Sekce označ např. [Verse 1], [Chorus], [Bridge].`;
  const prompt = `Skladba${title ? `: "${title}"` : ""}. Aplikuj tyto změny:\n${proposedChanges.map(c => `- ${c}`).join('\n')}\n\nPůvodní text:\n${lyrics}`;
  return (await aiChat(sys, prompt))?.trim() || "";
}

// 4) Completion plan based on rating breakdown / weaknesses / next_steps.
export async function buildCompletionPlan({ lyrics, title, score, breakdown, weaknesses, strengths, lyricsStatus }) {
  const sys = `Jsi produkční konzultant pro rap track. Odpovídej VÝHRADNĚ validním JSON bez markdownu.
JSON schema:
{
  "assessment": "1-2 věty kde skladba reálně je",
  "fastest_path": "jedna věta — nejrychlejší cesta k dokončení",
  "best_path": "jedna věta — kvalitativně nejlepší cesta",
  "steps": [
    { "order": 1, "title": "krátký název kroku", "action": "konkrétní akce v 1 větě", "effort": "low|medium|high", "impact": "low|medium|high" }
  ],
  "ready_for_release_when": "konkrétní podmínka kdy je text release-ready"
}
Steps: 3 až 6 kroků, seřazené dle priority.`;
  const ctx = `Skladba: "${title || '—'}"
Stav textu: ${lyricsStatus || '—'}
Skóre: ${score ?? '—'}/100
Breakdown: ${breakdown ? JSON.stringify(breakdown) : '—'}
Silné stránky: ${(strengths || []).join('; ') || '—'}
Slabiny: ${(weaknesses || []).join('; ') || '—'}

Text:
${lyrics?.slice(0, 1500) || '—'}`;
  const prompt = `Na základě tohoto navrhni plán dokončení:\n\n${ctx}`;
  const raw = await aiChat(sys, prompt);
  try {
    const cleaned = raw.replace(/```json\s*|\s*```/g, "").trim();
    return JSON.parse(cleaned);
  } catch {
    return { assessment: raw?.slice(0, 200) || "", fastest_path: "", best_path: "", steps: [], ready_for_release_when: "" };
  }
}