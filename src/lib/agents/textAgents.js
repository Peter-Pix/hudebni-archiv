import { ollamaChat } from "@/api/ollamaCloud";
import { getActiveSystemPrompt } from "@/config/promptModes";

// Agent 1: Formatter (pure JS, no AI)
export function formatLyricsText(text, options = { capitalize: true, stripPunct: true, stripSpaces: true }) {
  if (!text) return "";
  return text
    .split("\n")
    .map(line => {
      let l = line;
      if (options.stripSpaces) l = l.replace(/  +/g, " ");
      l = l.trim();
      if (options.stripPunct) l = l.replace(/[.,;:!?]+$/, "");
      if (options.capitalize && l.length > 0) {
        l = l.charAt(0).toUpperCase() + l.slice(1);
      }
      return l;
    })
    .join("\n");
}

// Agent 2: Syllable Counter (pure JS, Czech)
export function countSyllables(line) {
  if (!line) return 0;
  const vowels = line.toLowerCase().match(/[aeiouyáéíóúůýěäöü]/g);
  return vowels ? vowels.length : 0;
}

export function annotateSyllables(text) {
  if (!text) return [];
  return text.split("\n").map(line => ({
    line,
    syllables: countSyllables(line)
  }));
}

// Agent 3: Rhyme Finder (Ollama)
export async function findRhymes(word, context = "") {
  const system = `${getActiveSystemPrompt()}\n\nJsi expert na českou poezii a rap. Odpovídej vždy jen jako seznam rýmů, bez dalšího textu. Formát: každý rým na nový řádek.`;
  const prompt = `Najdi 8 dobrých českých rýmů ke slovu "${word}". Kontext písně: ${context.slice(0, 200)}`;
  const result = await ollamaChat(system, prompt);
  return result
    .split("\n")
    .map(r => r.replace(/^[-*•\d.)\s]+/, "").trim())
    .filter(r => r.length > 0 && r.length < 40)
    .slice(0, 8);
}

// Agent 4: Flow Helper (Ollama)
export async function improveFlow(sectionText, sectionType, targetSyllables) {
  const system = `${getActiveSystemPrompt()}\n\nJsi expert na český rap. Uprav POUZE předložený text. Zachovej původní smysl a styl. Vrať POUZE upravený text, bez komentářů.`;
  const prompt = `Uprav tuto část písně (${sectionType}) tak, aby každý řádek měl přibližně ${targetSyllables} slabik. Neměň slova která rýmují. Text:\n\n${sectionText}`;
  return await ollamaChat(system, prompt);
}