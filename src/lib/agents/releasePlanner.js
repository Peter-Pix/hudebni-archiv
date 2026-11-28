// Release Planner Agent — plans a full campaign timeline for an album/single release.
// Outputs structured JSON with social posts, milestones, PR actions, and ad allocations
// spread evenly across the campaign duration.
import { aiChat } from "@/config/aiConfig";
import { voiceBlock } from "./socialAgents";

/**
 * Generate a master release plan.
 * @param {object} params
 * @param {object} params.album        — album entity (optional, if releasing single)
 * @param {object[]} params.tracks     — tracks involved (e.g. [single1, single2, single3, ...album tracks])
 * @param {object[]} params.singles    — pre-release singles in drop order (subset of tracks)
 * @param {string} params.releaseDate  — ISO date YYYY-MM-DD of main drop
 * @param {number} params.weeks        — campaign duration before release (default 8)
 * @param {string} params.goal         — free-text goal/positioning
 * @param {number} params.budget       — total ad budget (optional)
 */
export async function generateReleasePlan({ album, tracks, singles, releaseDate, weeks = 8, goal = "", budget = 0, voice = null }) {
  const isAlbum = !!album;
  const subject = isAlbum
    ? `albumu "${album.title}" (${tracks.length} skladeb)`
    : `singlu "${tracks[0]?.title || ""}"`;

  const singlesList = (singles || []).map((s, i) => `Single ${i + 1}: "${s.title}"`).join("\n") || "—";
  const tracksList = tracks.map(t => `- ${t.title}${t.genre?.length ? ` [${t.genre.slice(0, 2).join(", ")}]` : ""}`).join("\n");

  const sys = `Jsi A&R + release strategist pro českou rapovou scénu. Plánuješ rovnoměrné, takticky promyšlené kampaně.
Odpovídej VÝHRADNĚ validním JSON bez markdownu, bez backticků, bez komentářů.

PRAVIDLA ROZLOŽENÍ:
- Kampaň trvá ${weeks} týdnů PŘED release_date (release_date je den 0).
- Týden -${weeks} = nejdřívější aktivita (teaser/announcement), týden 0 = hlavní drop, týden +2 = post-release momentum.
- Singly rozprostři rovnoměrně — pokud jsou 3 singly za 8 týdnů, ideálně týden -8 (announce), -6 (single 1), -4 (single 2), -2 (single 3), 0 (album).
- Posty: 3–5 týdně, žádné mezery delší než 4 dny, mix platforem (TikTok > Instagram > Facebook), různé post_type.
- Taktika dní v týdnu: úterý/středa/pátek = drops & hooks, čtvrtek = teasery, neděle = behind-the-scenes.
- Milníky: cover reveal (-${Math.floor(weeks * 0.75)}T), pre-save link (-${Math.floor(weeks * 0.5)}T), playlist pitching (-2T), Spotify submit (-${Math.max(weeks - 1, 4)}T).
- PR: 2-3 pitch akce (blogy, rádia, podcasty) v 1. polovině kampaně.
- Ads: rozpočet rozděl na 3 fáze (awareness early, conversion mid, retargeting peak).
- Každý vizuální nápad musí umělec stihnout sám telefonem do 5 minut: žádná technika, herci, lokace ani střih. Rozhoduje vtip a pointa, ne produkce.

JSON SCHEMA:
{
  "summary": "1-2 věty — strategie kampaně",
  "phases": [
    { "name": "Awareness", "weeks": [-8, -6], "focus": "krátký popis" },
    { "name": "Build-up", "weeks": [-5, -3], "focus": "..." },
    { "name": "Peak", "weeks": [-2, 0], "focus": "..." },
    { "name": "Post-release", "weeks": [1, 2], "focus": "..." }
  ],
  "posts": [
    {
      "day_offset": -56,
      "platform": "tiktok|instagram|facebook",
      "post_type": "foto|video_15s|story|reel",
      "track_index": 0,
      "hook": "úderný hook 1 věta",
      "caption": "2-3 věty caption v češtině",
      "hashtags": ["tag1", "tag2", "tag3"]
    }
  ],
  "milestones": [
    {
      "day_offset": -42,
      "title": "Cover reveal",
      "category": "release|pr|ads|press|playlist|interview|production|other",
      "description": "1 věta co udělat",
      "budget": 0
    }
  ],
  "pr_actions": [
    { "day_offset": -35, "title": "Pitch BBarák", "description": "...", "category": "press" }
  ],
  "ad_plan": [
    { "phase": "Awareness", "day_offset_start": -56, "day_offset_end": -28, "platform": "tiktok|instagram|meta", "budget": 0, "objective": "awareness|engagement|conversion|retargeting" }
  ]
}

day_offset = záporné = před release, 0 = release_date, kladné = po release. Posty MUSÍ být seřazené chronologicky a být jich min. ${weeks * 3}, max ${weeks * 5}.`;

  const prompt = `${voiceBlock(voice)}

Naplánuj kampaň pro vydání ${subject}.

Release date: ${releaseDate}
Délka kampaně: ${weeks} týdnů
Goal: ${goal || "maximální dosah + streamy + playlist pickup"}
Ad budget: ${budget ? `${budget} Kč` : "neuvedeno"}

Pre-release singly v pořadí:
${singlesList}

Tracklist:
${tracksList}

Vrať plán jako JSON dle schématu.`;

  const raw = await aiChat(sys, prompt);
  try {
    const clean = raw.replace(/```json\s*|\s*```/g, "").trim();
    return JSON.parse(clean);
  } catch {
    return { summary: "", phases: [], posts: [], milestones: [], pr_actions: [], ad_plan: [] };
  }
}

/** Convert plan (with day_offset) to concrete dates relative to releaseDate (ISO). */
export function materializePlan(plan, releaseDate) {
  const base = new Date(releaseDate + "T00:00:00");
  const toIso = (offset) => {
    const d = new Date(base);
    d.setDate(d.getDate() + offset);
    return d.toISOString().split("T")[0];
  };

  return {
    summary: plan.summary || "",
    phases: plan.phases || [],
    posts: (plan.posts || []).map(p => ({ ...p, scheduled_date: toIso(p.day_offset) })),
    milestones: [
      ...(plan.milestones || []).map(m => ({ ...m, scheduled_date: toIso(m.day_offset) })),
      ...(plan.pr_actions || []).map(p => ({
        ...p,
        scheduled_date: toIso(p.day_offset),
        category: p.category || "pr",
      })),
    ],
    ad_plan: (plan.ad_plan || []).map(a => ({
      ...a,
      start_date: toIso(a.day_offset_start),
      end_date: toIso(a.day_offset_end),
    })),
  };
}