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
  "mood": "1 věta – jak skladba působí: atmosféra, energie, prostředí, které v posluchači vyvolává",
  "listener": "komu text mluví / s kým se posluchač ztotožní",
  "key_lines": ["2–4 nejsilnější verše doslova z textu"],
  "best_part": "1–2 věty – nejlepší místo pro promo: který verš nebo refrén a proč funguje samostatně",
  "promo_angle": "1–2 věty – čím tuhle konkrétní skladbu prodat autenticky, bez klišé",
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
    brief.mood ? `Nálada: ${brief.mood}` : "",
    brief.listener ? `Komu mluví: ${brief.listener}` : "",
    brief.key_lines?.length ? `Nejsilnější verše: ${brief.key_lines.join(" / ")}` : "",
    brief.best_part ? `Nejlepší místo pro promo: ${brief.best_part}` : "",
    brief.promo_angle ? `Jak to prodat: ${brief.promo_angle}` : "",
    brief.visual_motifs?.length ? `Motivy: ${brief.visual_motifs.join(", ")}` : "",
    brief.tone_words?.length ? `Tón: ${brief.tone_words.join(", ")}` : "",
    brief.avoid ? `Vyhni se: ${brief.avoid}` : "",
  ].filter(Boolean).join("\n") || "(analýza není k dispozici, vycházej přímo z textu)";
}

export function voiceBlock(voice) {
  if (!voice?.summary) return "";
  return `CHARAKTER UMĚLCE (platí pro všechno, co píšeš):
${voice.summary}
${voice.tone ? `Tón a jazyk: ${voice.tone}` : ""}
${voice.themes?.length ? `Témata: ${voice.themes.join(", ")}` : ""}
${voice.signature_phrases?.length ? `Typické obraty: ${voice.signature_phrases.join(" / ")}` : ""}
${voice.attitude ? `Postoj: ${voice.attitude}` : ""}
${voice.visual_style ? `Vizuální styl: ${voice.visual_style}` : ""}
${voice.avoid ? `Vyhni se: ${voice.avoid}` : ""}`;
}

function contextBlock(context = {}) {
  const header = [
    context.title ? `Skladba: "${context.title}"` : "",
    context.genre?.length ? `Žánr: ${context.genre.join(", ")}` : "",
    context.bpm ? `BPM: ${Math.round(context.bpm)}` : "",
  ].filter(Boolean).join("\n");
  const lyrics = (context.lyrics || "").slice(0, 6000);
  return `${voiceBlock(context.voice)}

${header}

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
export async function generateCaption(hook, platform, postType, context = {}) {
  const platformRules = {
    tiktok: "krátký, provokativní, TikTok slang, max 150 znaků pro caption",
    instagram: "poetický, autentický, mid-length, vhodný pro Reels i statiku",
    facebook: "storytelling, trochu delší, přímá výzva k akci",
    twitter: "krátký úderný text, bez omáčky, max 200 znaků"
  };
  const system = `Jsi copywriter pro hudební umělce. Píšeš v češtině. Přečetl jsi celý text písně a víš, o čem skladba je. Odpovídej POUZE JSON objektem bez dalšího textu.`;
  const prompt = `Vygeneruj post pro ${platform}.

${contextBlock(context)}

Zvolený hook: "${hook}"
Typ: ${postType} (foto/video/story)
Pravidla: ${platformRules[platform] || platformRules.instagram}

Popisek musí být ukotvený v konkrétním tématu a příběhu téhle skladby. Používej konkrétní obrazy a fráze z textu. Žádné obecné fráze typu "nová energie", "něco pro vás" nebo "poslouchej". Musí znít jako tenhle umělec (charakter výše), ne jako obecný marketing.
Vrať JSON: { "caption": "...", "hashtags": ["#...", "...", "..."], "callToAction": "..." }
Hashtags: 5-10 kusů, mix velkých a niche tagů, vztažené k tématu skladby.`;
  const raw = await ollamaChat(system, prompt);
  return safeJsonParse(raw, { caption: raw, hashtags: [], callToAction: "" });
}

// Agent 3: Video Concept Generator
export async function generateVideoConcept(hook, trackTitle, context = {}) {
  const system = `Jsi režisér, který dělá virální videa jedním telefonem v ruce, bez techniky a bez štábu. Odpovídej POUZE JSON objektem.`;
  const prompt = `Vymysli video do 15–20 sekund, které umělec natočí sám na iPhone a stihne to do 5 minut od zmáčknutí nahrávání.

${contextBlock({ ...context, title: trackTitle })}

Zvolený hook: "${hook}"

Pravidla:
- Jeden nepřerušený záběr, jedna ruka, jeden telefon. Žádná technika, světla, stativ, mikrofon, herci, komparz, cesty na lokace ani střih.
- Natáčí se tam, kde umělec právě je: pokoj, auto, chodba, balkon, výtah, koupelna.
- Trik je v nápadu, pointě, vtipu nebo autenticitě. Ne v produkci a ne v efektu.
- Vycházej z nejsilnějšího verše a z emoce, kterou skladba nese (viz analýza výše). Pointa musí být jasná i bez zvuku, do dvou sekund.
- Co si připravíš, je nanejvýš jedna věc, kterou má člověk po ruce.

Vrať JSON: {
  "concept": "1–2 věty – co divák uvidí a v čem je pointa",
  "scenes": [{ "seconds": "0-15", "visual": "co přesně uděláš telefonem v jednom záběru", "text_overlay": "verš z písně na obrazovce", "audio": "co hraje" }],
  "hook_moment": "ve které vteřině přijde pointa",
  "vibe": "jak to bude vypadat a znít",
  "setup": "jedna věc, kterou si před natáčením připravíš",
  "shoot_time": "kolik minut to zabere, např. 5 minut",
  "why_it_works": "proč to lidé dokoukají a sdílí, jedna věta"
}

Odpověz úsporně: každá hodnota maximálně 15 slov, scény maximálně 2 a musí být součástí jednoho záběru. Mimo JSON nic nepřidávej.`;
  const raw = await ollamaChat(system, prompt);
  return safeJsonParse(raw, null);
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
export async function generatePostSeries(hook, trackTitle, platform, count, voice = null) {
  const system = `Jsi expert na série obsahu pro hudbu. Odpovídej POUZE JSON objektem.`;
  const prompt = `${voiceBlock(voice)}

Vygeneruj sérii ${count} navazujících postů pro ${platform}.
Hook/téma: "${hook}"
Skladba: ${trackTitle}

Každý post buduje na předchozím a drží charakter umělce výše.
Každý vizuální nápad musí jít natočit telefonem do 5 minut, bez techniky a bez střihu. Rozhoduje vtip a pointa, ne produkce.

Vrať JSON: {
  "series_title": "...",
  "posts": [{ "day": 1, "type": "foto/video/story", "caption": "...", "hashtags": ["..."], "note": "kreativní poznámka" }]
}`;
  const raw = await ollamaChat(system, prompt);
  return safeJsonParse(raw, { series_title: "", posts: [] });
}

// Krátký přehled skladeb v dávce — ukládá se k písni a používá se při generování.
export async function analyzeTrackBriefs(items) {
  const system = `Jsi hudební dramaturg. Ke každé skladbě napíšeš krátký, konkrétní přehled. Odpovídáš POUZE JSON objektem.`;
  const list = items.map((t, i) => `--- SKLADBA ${i + 1}
Název: ${t.title}
Text:
${(t.lyrics || "").slice(0, 1800)}`).join("\n\n");

  const prompt = `Pro každou skladbu níže napiš krátký přehled. Vycházej z textu, ne z názvu. Piš úsporně.

${list}

Vrať JSON: { "briefs": [
  { "theme": "max 20 slov, o čem skladba je", "story": "max 20 slov, co se v textu děje", "emotion": "1–2 slova", "mood": "2–3 slova, jak to působí", "key_lines": ["1 nejsilnější verš doslova z textu"], "best_part": "max 12 slov, nejlepší verš nebo místo pro promo", "visual_motifs": ["3 krátké obrazy z textu, které jde natočit telefonem"] }
] }
Stejné pořadí jako skladby. Žádný jiný text.`;
  const raw = await ollamaChat(system, prompt);
  const parsed = safeJsonParse(raw, { briefs: [] });
  return Array.isArray(parsed?.briefs) ? parsed.briefs : [];
}

// Charakter umělce z přehledů všech skladeb. Z něj vychází veškerý obsah.
export async function analyzeArtistVoice(briefs) {
  const system = `Jsi dramaturg a brand stratég. Z přehledů skladeb vyčteš, kdo ten umělec je a jak mluví. Odpovídáš POUZE JSON objektem.`;
  const lines = briefs
    .map(b => `- ${b.title || ""}: ${b.theme || ""} | emoce: ${b.emotion || ""} | motivy: ${(b.visual_motifs || []).join(", ")}`)
    .join("\n");

  const prompt = `Tohle jsou přehledy skladeb jednoho umělce:

${lines}

Popiš, kdo ten umělec je a jak mluví. Musí to sedět na všechny skladby, ne na jednu. Buď konkrétní, žádné prázdné fráze.

Vrať JSON: {
  "summary": "2–3 věty – kdo je, o čem píše, čím je jiný",
  "themes": ["3–5 opakujících se témat"],
  "tone": "jak mluví – tón, jazyk, míra humoru",
  "signature_phrases": ["3–5 obratů nebo slov, která používá"],
  "attitude": "postoj ke světu a k sobě",
  "visual_style": "jak vypadá jeho svět – čím je typický vizuálně, co jde natočit telefonem",
  "avoid": "čemu se vyhnout, aby obsah nezněl jako někdo jiný"
}`;
  const raw = await ollamaChat(system, prompt);
  return safeJsonParse(raw, null);
}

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