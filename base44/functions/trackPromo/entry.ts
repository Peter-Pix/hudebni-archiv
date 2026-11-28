import { createClientFromRequest } from 'npm:@base44/sdk@0.8.63';

const PLATFORMS = new Set(['instagram', 'tiktok', 'twitter', 'facebook']);

const PLATFORM_RULES = {
  instagram: 'Instagram (Reels i statika): poetický a autentický tón, důraz na vizuál a atmosféru.',
  tiktok: 'TikTok: rychlý spád, první sekunda musí zaujmout, text na obrazovce, sound-driven formát.',
  twitter: 'X / Twitter: krátký úderný text, bez omáčky, možnost vlákna.',
  facebook: 'Facebook: příběh, delší popisek, přímá výzva k akci a sdílení.',
};

function str(value, max) {
  return typeof value === 'string' ? value.slice(0, max) : '';
}

function safeUrl(value) {
  return typeof value === 'string' && value.startsWith('https://') ? value.slice(0, 500) : '';
}

function cleanGenre(value) {
  if (!Array.isArray(value)) return [];
  return value.slice(0, 10).map((g) => str(String(g), 40)).filter(Boolean);
}

function cleanAlbum(value) {
  if (!value || typeof value !== 'object') return null;
  const title = str(value.title, 200);
  if (!title) return null;
  const tracks = Array.isArray(value.tracks)
    ? value.tracks.slice(0, 20).map((t) => ({
        title: str(t?.title, 200),
        bpm: typeof t?.bpm === 'number' && Number.isFinite(t.bpm) ? Math.round(t.bpm) : null,
        genre: cleanGenre(t?.genre),
      })).filter((t) => t.title)
    : [];
  return {
    title,
    description: str(value.description, 900),
    release_date: str(value.release_date, 40),
    tracks,
  };
}

function buildContext(track) {
  const lines = [
    `Název: "${track.title}"`,
    track.bpm ? `BPM: ${Math.round(track.bpm)}` : '',
    track.key ? `Tónina: ${track.key}` : '',
    track.genre.length ? `Žánr: ${track.genre.join(', ')}` : '',
    track.rating ? `Hodnocení producenta: ${track.rating}/10` : '',
    track.status ? `Stav: ${track.status}` : '',
    track.releaseDate ? `Datum vydání: ${track.releaseDate}` : '',
  ].filter(Boolean).join('\n');

  let albumBlock = '';
  if (track.album) {
    const others = track.album.tracks
      .map((t) => `- "${t.title}"${t.bpm ? ` (${t.bpm} BPM)` : ''}${t.genre.length ? `, ${t.genre.join(', ')}` : ''}`)
      .join('\n');
    albumBlock = `\n\nALBUM\nNázev: "${track.album.title}"`;
    if (track.album.description) albumBlock += `\nPopis: ${track.album.description}`;
    if (track.album.release_date) albumBlock += `\nDatum vydání alba: ${track.album.release_date}`;
    if (others) albumBlock += `\nDalší skladby na albu:\n${others}`;
  }

  return `KONTEXT SKLADBY\n${lines}\n\nCELÝ TEXT PÍSNĚ\n${track.lyrics || '(instrumentálka bez textu)'}${albumBlock}`;
}

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const operation = typeof body.operation === 'string' ? body.operation : '';
    const raw = body.track || {};
    const title = str(raw.title, 200);
    if (!title) return Response.json({ error: 'Chybí skladba.' }, { status: 400 });

    const genre = cleanGenre(raw.genre);

    if (operation === 'image') {
      const coverImage = safeUrl(raw.cover_image);
      const result = await base44.asServiceRole.integrations.Core.GenerateImage({
        prompt: `Music single cover art for a song called "${title}". Genre: ${genre.join(', ') || 'electronic'}. Dark, moody, artistic, high quality album artwork, modern aesthetic, no text.`,
        existing_image_urls: coverImage ? [coverImage] : undefined,
      });
      return Response.json(result);
    }

    if (operation !== 'text') {
      return Response.json({ error: 'Neplatná operace.' }, { status: 400 });
    }

    const platform = PLATFORMS.has(body.platform) ? body.platform : 'instagram';
    const track = {
      title,
      bpm: typeof raw.bpm === 'number' && Number.isFinite(raw.bpm) ? raw.bpm : null,
      key: str(raw.key, 20),
      genre,
      rating: typeof raw.rating === 'number' && Number.isFinite(raw.rating) ? Math.round(raw.rating) : null,
      status: str(raw.track_status, 40),
      releaseDate: str(raw.release_date, 40),
      lyrics: str(raw.lyrics, 6000),
      album: cleanAlbum(raw.album),
    };

    const context = buildContext(track);

    const result = await base44.asServiceRole.integrations.Core.InvokeLLM({
      prompt: `Jsi zkušený hudební marketér a kreativní ředitel. Připrav kompletní promo balíček pro sociální sítě, který má přitáhnout nové fanoušky.

${context}

PLATFORMA: ${platform}
Pravidla platformy: ${PLATFORM_RULES[platform]}

Požadavky:
1. captions: 3 varianty popisku (krátká a úderná, střední a poetická, delší příběhová).
2. hooks: 5 krátkých hooků (3–7 slov) jako text na obrazovce v první sekundě videa. Musí být konkrétní, ne obecné.
3. reels: 3 konkrétní nápady na Reel/TikTok/Story, každý 15–30 s. Pro každý uveď: format ("reel", "tiktok" nebo "story"), title, concept (1–2 věty), hook, scenes (3–5 záběrů s seconds, visual, text_overlay, audio), sound_moment (přesné místo ve skladbě, např. drop v refrénu nebo první verš), cta.
4. hashtags: 15–20 kusů, mix velkých a niche tagů, česky i anglicky.
5. best_time: nejlepší čas publikace.
6. visual_tip: konkrétní vizuální směr (barvy, světlo, lokace).
7. strategy_note: 1–2 věty, jak materiál zapadá do vydání.

Text_overlay piš přesně tak, jak se objeví ve videu (krátké fráze).
Vycházej z konkrétních frází z textu písně. Pokud je v kontextu album, využij jeho příběh a zařazení skladby v tracklistu. Nevymýšlej fakta, která v kontextu nejsou.
Odpovídej česky, konkrétně a bez obecných rad.`,
      response_json_schema: {
        type: "object",
        properties: {
          captions: {
            type: "array",
            items: {
              type: "object",
              properties: {
                label: { type: "string" },
                text: { type: "string" }
              }
            }
          },
          hooks: {
            type: "array",
            items: { type: "string" }
          },
          reels: {
            type: "array",
            items: {
              type: "object",
              properties: {
                format: { type: "string" },
                title: { type: "string" },
                concept: { type: "string" },
                hook: { type: "string" },
                scenes: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      seconds: { type: "string" },
                      visual: { type: "string" },
                      text_overlay: { type: "string" },
                      audio: { type: "string" }
                    }
                  }
                },
                sound_moment: { type: "string" },
                cta: { type: "string" }
              }
            }
          },
          hashtags: { type: "array", items: { type: "string" } },
          best_time: { type: "string" },
          visual_tip: { type: "string" },
          strategy_note: { type: "string" }
        }
      }
    });

    return Response.json(result);
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}