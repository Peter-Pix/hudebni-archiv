import { aiChat } from "@/config/aiConfig";

export async function rateLyrics(lyrics, trackTitle) {
  const system = `Jsi expert na český rap a hudbu. Hodnotíš texty písní. Odpovídej POUZE JSON objektem bez backticks nebo dalšího textu.`;
  const prompt = `Zhodnoť tento text písně "${trackTitle}".

Kritéria hodnocení:
1. Rýmové schéma a konzistentnost (0-25 bodů)
2. Rytmus a slabičná konzistentnost (0-25 bodů)
3. Obraznost a originalita metafor (0-25 bodů)
4. Síla hooků a zapamatovatelnost (0-25 bodů)

Vrať JSON:
{
  "score": 0-100,
  "status": "draft|in_progress|needs_work|good|done",
  "strengths": ["silná stránka 1", "silná stránka 2"],
  "weaknesses": ["slabina 1", "slabina 2"],
  "next_steps": ["co konkrétně udělat dál", "jak to opravit"],
  "breakdown": { "rhymes": 0-25, "rhythm": 0-25, "imagery": 0-25, "hooks": 0-25 }
}

Status pravidla: draft=text existuje, in_progress=rozpracováno, needs_work=pod 50 bodů, good=50-79, done=80+

Text:\n${lyrics}`;

  const raw = await aiChat(system, prompt);
  try {
    const clean = raw.replace(/```json|```/g, "").trim();
    return JSON.parse(clean);
  } catch {
    return { score: 50, status: "in_progress", strengths: [], weaknesses: [], next_steps: [], breakdown: {} };
  }
}