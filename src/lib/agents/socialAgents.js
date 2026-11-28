import { ollamaChat } from "@/api/ollamaCloud";

function safeJsonParse(raw, fallback) {
  try {
    const cleaned = raw.replace(/```json|```/g, "").trim();
    return JSON.parse(cleaned);
  } catch {
    return fallback;
  }
}

// Přečte celý text a vrátí, o čem skladba je. Bez tohoto briefu by obsah
// vznikl naslepo, bez znalosti toho, o čem text mluví.
export async function analyzeSongContext(lyrics, title) {
  const text = (lyrics || "").trim();
  if (!text) return null;
  const system = `Jsi hudební dramaturg. Čteš texty pozorně a doslova. Odpovídáš POUZE JSON objektem bez dalšího textu.`;
  const prompt = `Přečti CELÝ text písně a porozuměj mu. Neposuzuj kvalitu, jen přesně popiš, o čem skladba je.

Skladba: "${title || "Bez názvu"}"
Text:
${text.slice(0, 6000)}

Vrať JSON:
{
  "theme": "1 věta – konkrétně o čem skladba je",
  "story": "2–3 věty – co se v textu děje, kdo mluví a k čemu",
  "emotion": "dominantní emoce a její vývoj",
  "listener": "komu text mluví / s kým se posluchač ztotožní",
  "key_lines": ["2–4 nejsilnější verše doslova z textu"],
  "visual_motifs": ["3–5 konkrétních obrazů nebo motivů z textu"],
  "tone_words": ["3–5 slov vystihujících tón"],
  "avoid": "čemu se vyhnout, aby obsah neklouzal ke klišé"
}`;
  const raw = await ollamaChat(system, prompt);
  return safeJsonParse(raw, null);
}

function buildBriefBlock(brief) {
  if (!brief) return "(analýza není k dispozici, vycházej přímo z textu)";
  return [
    brief.theme ? `Téma: ${brief.theme}` : "",
    brief.story ? `Příběh: ${brief.story}` : "",
    brief.emotion ? `Emoce: ${brief.emotion}` : "",
    brief.listener ? `Komu mluví: ${brief.listener}` : "",
    brief.key_lines?.length ? `Nejsilnější verše: ${brief.key_lines.join(" / ")}` : "",
    brief.visual_motifs?.length ? `Motivy: ${brief.visual_motifs.join(", ")}` : "",
    brief.tone_words?.length ? `Tón: ${brief.tone_words.join(", ")}` : "",
    brief.avoid ? `Vyhni se: ${brief.avoid}` : "",
  ].filter(Boolean).join("\n") || "(analýza není k dispozici, vycházej přímo z textu)";
}

function contextBlock(context = {}) {
  const header = [
    context.title ? `Skladba: "${context.title}"` : "",
    context.genre?.length ? `Žánr: ${context.genre.join(", ")}` : "",
    context.bpm ? `BPM: ${Math.round(context.bpm)}` : "",
    `Nálada: ${context.mood || "neutrální"}`,
  ].filter(Boolean).join("\n");
  const lyrics = (context.lyrics || "").slice(0, 6000);
  return `${header}

O ČEM SKLADBA JE (analýza celého textu):
${buildBriefBlock(context.brief)}

CELÝ TEXT PÍSNĚ:
${lyrics || "(bez textu)"}`;
}

// Agent 1: Hook Extractor
export async function extractHook(lyrics, trackTitle) {
  const system = `Jsi expert na virální hudební marketing. Přečteš celý text písně a rozumíš mu. Odpovídej POUZE JSON objektem, bez dalšího textu nebo backticks.`;
  const prompt = `Přečti CELÝ text písně a najdi 3 nejlepší hooky pro sociální sítě.
Skladba: ${trackTitle}
Text:
${(lyrics || "").slice(0, 6000)}

Vyber verše, které vystihují, o čem skladba je, a fungují samostatně. U každého napiš, co o skladbě prozrazuje.
Vrať JSON: { "hooks": [{ "text": "...", "reason": "proč funguje a co říká o skladbě" }, ...] }`;
  const raw = await ollamaChat(system, prompt);
  const parsed = safeJsonParse(raw, null);
  if (parsed?.hooks?.length) return parsed.hooks;
  const firstLine = (lyrics || "").split("\n").find(l => l.trim()) || trackTitle;
  return [{ text: firstLine, reason: "první řádek" }];
}

// Agent 2: Caption Generator
export async function generateCaption(hook, platform, postType, mood, context = {}) {
  const platformRules = {
    tiktok: "krátký, provokativní, TikTok slang, max 150 znaků pro caption",
    instagram: "poetický, autentický, mid-length, vhodný pro Reels i statiku",
    facebook: "storytelling, trochu delší, přímá výzva k akci",
    twitter: "krátký úderný text, bez omáčky, max 200 znaků"
  };
  const system = `Jsi copywriter pro hudební umělce. Píšeš v češtině. Přečetl jsi celý text písně a víš, o čem skladba je. Odpovídej POUZE JSON objektem bez dalšího textu.`;
  const prompt = `Vygeneruj post pro ${platform}.

${contextBlock({ ...context, mood })}

Zvolený hook: "${hook}"
Typ: ${postType} (foto/video/story)
Pravidla: ${platformRules[platform] || platformRules.instagram}

Popisek musí být ukotvený v konkrétním tématu a příběhu téhle skladby. Používej konkrétní obrazy a fráze z textu. Žádné obecné fráze typu "nová energie", "něco pro vás" nebo "poslouchej".
Vrať JSON: { "caption": "...", "hashtags": ["#...", "...", "..."], "callToAction": "..." }
Hashtags: 5-10 kusů, mix velkých a niche tagů, vztažené k tématu skladby.`;
  const raw = await ollamaChat(system, prompt);
  return safeJsonParse(raw, { caption: raw, hashtags: [], callToAction: "" });
}

// Agent 3: Video Concept Generator
export async function generateVideoConcept(hook, trackTitle, mood, context = {}) {
  const system = `Jsi kreativní ředitel pro hudební videa na TikTok a Instagram Reels. Přečetl jsi celý text písně a víš, o čem je. Odpovídej POUZE JSON objektem.`;
  const prompt = `Vymysli koncept krátkého videa MAX 15 VTEŘIN, který dramatizuje konkrétní příběh téhle skladby.

${contextBlock({ ...context, title: trackTitle, mood })}

Zvolený hook: "${hook}"

Pravidla:
- Koncept musí vycházet z příběhu a tématu skladby, ne z obecné "atmosféry".
- Každá scéna musí být konkrétní obraz nebo motiv z textu.
- Text na obrazovce ber z reálných veršů písně.

Vrať JSON: {
  "concept": "jednověté shrnutí, které říká, o čem video je",
  "scenes": [{ "seconds": "0-4", "visual": "...", "text_overlay": "...", "audio": "..." }],
  "hook_moment": "ve které vteřině přijde nejsilnější moment",
  "vibe": "estetika a barevnost"
}`;
  const raw = await ollamaChat(system, prompt);
  return safeJsonParse(raw, { concept: raw, scenes: [], hook_moment: "0-3s", vibe: "" });
}

// Agent 4: Campaign Planner
export async function planCampaign(albumOrTrack, releaseDate, durationWeeks, goal) {
  const system = `Jsi stratég hudebního marketingu. Myslíš dlouhodobě. Odpovídej POUZE JSON objektem.`;
  const prompt = `Vytvoř ${durationWeeks}týdenní kampaňový plán pro: "${albumOrTrack}"
Datum vydání: ${releaseDate}
Cíl: ${goal}

Vrať JSON: {
  "campaign_name": "...",
  "phases": [
    { "name": "Teaser", "weeks": "1-2", "goal": "...", "post_types": ["..."], "frequency": "X/týden" },
    { "name": "Drop", "weeks": "3-4", "goal": "...", "post_types": ["..."], "frequency": "X/týden" },
    { "name": "Sustain", "weeks": "5-8", "goal": "...", "post_types": ["..."], "frequency": "X/týden" }
  ],
  "content_pillars": ["...", "...", "..."],
  "key_dates": [{ "week": 1, "action": "...", "platform": "..." }]
}`;
  const raw = await ollamaChat(system, prompt);
  return safeJsonParse(raw, { campaign_name: albumOrTrack, phases: [], content_pillars: [], key_dates: [] });
}

// Agent 5: Series Generator
export async function generatePostSeries(hook, trackTitle, platform, count) {
  const system = `Jsi expert na série obsahu pro hudbu. Odpovídej POUZE JSON objektem.`;
  const prompt = `Vygeneruj sérii ${count} navazujících postů pro ${platform}.
Hook/téma: "${hook}"
Skladba: ${trackTitle}

Každý post buduje na předchozím. Vrať JSON: {
  "series_title": "...",
  "posts": [{ "day": 1, "type": "foto/video/story", "caption": "...", "hashtags": ["..."], "note": "kreativní poznámka" }]
}`;
  const raw = await ollamaChat(system, prompt);
  return safeJsonParse(raw, { series_title: "", posts: [] });
}

// Agent 6: Mood Analyzer (keyword-based, no AI)
export function analyzeMood(lyrics) {
  if (!lyrics) return "neutrální";
  const moodMap = {
    "tmavý": ["noc", "tma", "ztráta", "sám", "prázdno", "déšť", "konec"],
    "energický": ["oheň", "síla", "jdem", "vpřed", "rychl", "tep", "bít"],
    "romantický": ["láska", "srdce", "ty", "spolu", "cítím", "blízko"],
    "filozofický": ["smysl", "čas", "pravda", "svět", "proč", "duše", "hledat"],
    "vzdorovitý": ["sám", "bez", "nikdo", "nechci", "dost", "zpět", "dám"]
  };
  const lower = lyrics.toLowerCase();
  const scores = {};
  for (const [mood, words] of Object.entries(moodMap)) {
    scores[mood] = words.filter(w => lower.includes(w)).length;
  }
  const top = Object.entries(scores).sort((a, b) => b[1] - a[1])[0];
  return top && top[1] > 0 ? top[0] : "neutrální";
}

export const MOODS = ["tmavý", "energický", "romantický", "filozofický", "vzdorovitý", "neutrální"];
export const PLATFORMS = [
  { id: "tiktok", label: "TikTok", color: "bg-red-500/20 text-red-700 border-red-500/30" },
  { id: "instagram", label: "Instagram", color: "bg-purple-500/20 text-purple-700 border-purple-500/30" },
  { id: "facebook", label: "Facebook", color: "bg-blue-500/20 text-blue-700 border-blue-500/30" },
  { id: "twitter", label: "X / Twitter", color: "bg-slate-500/20 text-slate-700 border-slate-500/30" }
];
export const POST_TYPES = [
  { id: "foto", label: "Foto s popiskem" },
  { id: "video_15s", label: "Video 15s" },
  { id: "story", label: "Story" },
  { id: "reel", label: "Reel" }
];