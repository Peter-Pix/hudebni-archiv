import { createClientFromRequest } from 'npm:@base44/sdk@0.8.63';

const PLATFORMS = new Set(['instagram', 'tiktok', 'twitter', 'facebook']);

const PLATFORM_RULES = {
  instagram: 'Instagram (Reels i statika): poetický a autentický tón, důraz na atmosféru.',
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

  let briefBlock = '';
  if (track.brief) briefBlock = `\n\nDŘÍVĚJŠÍ PŘEHLED SKLADBY (vodítko, ne dogma)\n${track.brief}`;

  return `KONTEXT SKLADBY\n${lines}\n\nCELÝ TEXT PÍSNĚ\n${track.lyrics || '(instrumentálka bez textu)'}${albumBlock}${briefBlock}`;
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
      brief: str(raw.ai_brief, 2000),
      album: cleanAlbum(raw.album),
    };

    const context = buildContext(track);

    const voice = await base44.entities.ArtistVoice.list('-created_date', 1)
      .then((items) => (Array.isArray(items) ? items[0] : null))
      .catch(() => null);

    const voiceBlock = voice?.summary
      ? `\n\nCHARAKTER UMĚLCE (drž se ho, ať obsah nezní jako někdo jiný)\n${voice.summary}${voice.tone ? `\nTón a jazyk: ${voice.tone}` : ''}${voice.avoid ? `\nVyhni se: ${voice.avoid}` : ''}`
      : '';

    const result = await base44.asServiceRole.integrations.Core.InvokeLLM({
      prompt: `Jsi kreativní ředitel nezávislého hudebního umělce. Vymýšlíš promo, které umělec natočí SÁM na iPhone, bez techniky, bez štábu a bez střihu.

${context}${voiceBlock}

NEJDŘÍV SI PŘEČTI CELÝ TEXT a urči (to vrať v "song_read"):
- o čem skladba konkrétně je – ne žánr, ale příběh, situace a postava,
- jakou emoci a náladu projektuje a co má posluchač cítit,
- které 2–3 verše jsou nejsilnější a fungují samostatně,
- nejlepší místo ze skladby pro zvukový podklad (refrén, druhý verš, drop, ticho před ním),
- čím tuhle jednu skladbu prodat nejlépe a nejautentičtěji – bez klišé typu "nová energie" nebo "něco pro vás".

Z TOHO pak postav celý balíček. Každý nápad musí vycházet z konkrétního verše nebo emoce téhle skladby.

PRAVIDLA PRO REELS (bez výjimky):
- Jeden záběr, jedna ruka, jeden telefon. Žádná technika, světla, stativ, mikrofon, herci, komparz, cesty na lokace ani střih.
- Nenavrhuj "natoč to u řeky za zlaté hodinky". Natáčí se tam, kde umělec právě je: pokoj, auto, chodba, balkon, výtah, koupelna, ulice před domem.
- Trik je v nápadu, pointě, vtipu nebo autenticitě. Ne v produkci a ne v efektu.
- Pointa musí být jasná i bez zvuku, a to do dvou sekund.
- Maximálně jedna věc na přípravu, a musí být po ruce.
- Nepiš scénář s více záběry. Popiš, co se stane v jednom nepřerušeném záběru.

Ostatní:
1. captions: 3 varianty popisku (krátká a úderná, střední a poetická, delší příběhová), ukotvené v téhle skladbě.
2. hooks: 5 hooků (3–7 slov) jako text na obrazovce v první sekundě. Konkrétní, z textu.
3. reels: 3 nápady na Reel/TikTok/Story do 15–20 s.
4. hashtags: 15–20 kusů, mix velkých a niche tagů, česky i anglicky.
5. best_time: nejlepší čas publikace.
6. visual_tip: co zvládne telefon – světlo v místnosti, úhel, oblečení, prostředí. Žádné lokace ani vybavení.
7. strategy_note: 1–2 věty, jak materiál zapadá do vydání.

U každého reelu vyplň: concept = co divák uvidí a v čem je pointa (1–2 věty), why_it_works = proč to lidé dokoukají a sdílí (1 věta), prepare = jedna věc k přípravě, shoot_time = kolik minut natáčení to zabere (např. "5 minut"), scenes = 1–2 kroky toho jednoho záběru.

Text_overlay piš přesně tak, jak se objeví ve videu. Vycházej z konkrétních frází z textu. Pokud je v kontextu album, využij jeho příběh a zařazení skladby. Nevymýšlej fakta, která v kontextu nejsou.
Odpovídej česky, konkrétně a bez obecných rad.`,
      response_json_schema: {
        type: "object",
        properties: {
          song_read: {
            type: "object",
            properties: {
              theme: { type: "string" },
              emotion: { type: "string" },
              mood: { type: "string" },
              best_lines: { type: "array", items: { type: "string" } },
              best_moment: { type: "string" },
              promo_angle: { type: "string" }
            }
          },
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
                why_it_works: { type: "string" },
                prepare: { type: "string" },
                shoot_time: { type: "string" },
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