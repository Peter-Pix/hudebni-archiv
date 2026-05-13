// Bulk AI agents for catalog-wide operations.
import { aiChat } from "@/config/aiConfig";

const PURE = `Odpovídej VÝHRADNĚ samotným výstupem bez úvodu, vysvětlení ani komentářů.`;

// Analyze multiple tracks and extract a unified tone/style guide.
export async function extractToneGuide(tracks) {
  const sys = `Jsi A&R analytik. Odpovídej VÝHRADNĚ validním JSON bez markdownu.
JSON schema:
{
  "tone": "1 věta — celkový tón",
  "vocabulary": "1 věta — typický slovník a obrazy",
  "rhyme_style": "1 věta — preferované rýmování",
  "do": ["co dělat 1", "co dělat 2", "co dělat 3"],
  "dont": ["čemu se vyhnout 1", "čemu se vyhnout 2"]
}`;
  const sample = tracks
    .filter(t => t.lyrics)
    .slice(0, 6)
    .map(t => `### ${t.title}\n${t.lyrics.slice(0, 500)}`)
    .join("\n\n");
  const prompt = `Analyzuj tyto skladby a vytáhni jednotný styl autora:\n\n${sample}`;
  const raw = await aiChat(sys, prompt);
  try {
    return JSON.parse(raw.replace(/```json\s*|\s*```/g, "").trim());
  } catch {
    return { tone: "", vocabulary: "", rhyme_style: "", do: [], dont: [] };
  }
}

// Rewrite a single track's lyrics to match a tone guide. Returns new lyrics text.
export async function unifyTrackToTone(lyrics, title, toneGuide) {
  const sys = `Jsi editor českého rapu. ${PURE}
Sjednoť tento text se zadaným stylem. Zachovej téma, smysl a strukturu sekcí. Nepřidávej nové sloky.`;
  const guide = `Tón: ${toneGuide.tone}
Slovník: ${toneGuide.vocabulary}
Rýmování: ${toneGuide.rhyme_style}
Dělat: ${(toneGuide.do || []).join("; ")}
Nedělat: ${(toneGuide.dont || []).join("; ")}`;
  const prompt = `Style guide:\n${guide}\n\nSkladba "${title}":\n${lyrics}`;
  return (await aiChat(sys, prompt))?.trim() || "";
}