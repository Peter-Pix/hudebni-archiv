import { createClientFromRequest } from 'npm:@base44/sdk@0.8.63';

const OPERATIONS = new Set(['names', 'promo', 'song', 'summary', 'social', 'visual', 'cover']);

function safeUrl(value) {
  return typeof value === 'string' && value.startsWith('https://') ? value.slice(0, 500) : '';
}

function cleanTracks(input) {
  if (!Array.isArray(input)) return [];
  return input.slice(0, 50).map((t) => ({
    title: String(t?.title || '').slice(0, 200),
    bpm: typeof t?.bpm === 'number' && Number.isFinite(t.bpm) ? t.bpm : null,
    key: String(t?.key || '').slice(0, 20),
    lyrics: String(t?.lyrics || '').slice(0, 300),
    genre: Array.isArray(t?.genre) ? t.genre.slice(0, 10).map((g) => String(g).slice(0, 40)) : [],
  }));
}

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const operation = typeof body.operation === 'string' ? body.operation : '';
    if (!OPERATIONS.has(operation)) return Response.json({ error: 'Neplatná operace.' }, { status: 400 });

    const album = body.album || {};
    const albumTitle = String(album.title || '').slice(0, 200);
    if (!albumTitle) return Response.json({ error: 'Chybí album.' }, { status: 400 });

    const releaseDate = String(album.release_date || '').slice(0, 40);
    const coverImage = safeUrl(album.cover_image);
    const tracks = cleanTracks(body.tracks);
    const genreList = [...new Set(tracks.flatMap((t) => t.genre))].join(', ');
    const lyricsContext = tracks.slice(0, 3).map((t) => t.lyrics).filter(Boolean).join('\n---\n');
    const tracklist = tracks.map((t, i) => `${i + 1}. ${t.title}${t.bpm ? ` (${Math.round(t.bpm)} BPM)` : ''}${t.key ? `, ${t.key}` : ''}`).join('\n');

    if (operation === 'cover') {
      const styleHint = String(body.style || '').slice(0, 200) || `${genreList || 'music'} album art`;
      const result = await base44.asServiceRole.integrations.Core.GenerateImage({
        prompt: `High quality album cover art for "${albumTitle}". Style: ${styleHint}. Dark moody aesthetic, artistic composition, no text, cinematic lighting, professional album artwork.`,
        existing_image_urls: coverImage ? [coverImage] : undefined
      });
      return Response.json(result);
    }

    let call;

    if (operation === 'names') {
      call = {
        prompt: `Jsi hudební A&R konzultant. Navrhni 8 různých nápadů na název pro album.

Stávající název: "${albumTitle}"
Žánry: ${genreList || 'neuvedeno'}
Počet tracků: ${tracks.length}
Ukázky textů:
${lyricsContext || '(bez textů)'}

Pro každý návrh uveď krátké odůvodnění. Navrhni různé styly: poetický, úderný, tajemný, jednoduchý, výrazný. Odpovídej česky.`,
        response_json_schema: {
          type: "object",
          properties: {
            suggestions: { type: "array", items: { type: "object", properties: { name: { type: "string" }, rationale: { type: "string" }, style: { type: "string" } } } }
          }
        }
      };
    } else if (operation === 'promo') {
      call = {
        prompt: `Jsi expert na hudební marketing. Vytvoř kompletní promo strategii pro album.

Album: "${albumTitle}"
Datum vydání: ${releaseDate || 'neplánováno'}
Žánry: ${genreList || 'neuvedeno'}
Počet tracků: ${tracks.length}

Navrhni: pre-release strategii (co dělat 4–6 týdnů před vydáním), release day akce, post-release aktivity, ideální singly k vydání, distribuční strategie, tip na vizuální identitu alba. Odpovídej česky.`,
        response_json_schema: {
          type: "object",
          properties: {
            pre_release: { type: "array", items: { type: "string" } },
            release_day: { type: "array", items: { type: "string" } },
            post_release: { type: "array", items: { type: "string" } },
            singles_recommendation: { type: "string" },
            distribution_tip: { type: "string" },
            visual_identity: { type: "string" }
          }
        }
      };
    } else if (operation === 'song') {
      const style = String(body.style || '').slice(0, 300) || `styl alba "${albumTitle}"`;
      call = {
        prompt: `Napiš originální píseň v ${style}. 
Žánry: ${genreList || 'neuvedeno'}
Referenční texty (pouze pro styl, nikoli kopírování):
${lyricsContext || '(žádné)'}

Napiš: název písně, intro (pokud sedí), verse 1, chorus, verse 2, chorus, bridge, outro. Použij strukturu [Verse 1], [Chorus] apod. Respondi pouze textem písně v českém nebo anglickém jazyce (dle stylu).`,
        response_json_schema: {
          type: "object",
          properties: {
            title: { type: "string" },
            lyrics: { type: "string" }
          }
        },
        model: "claude_sonnet_4_6"
      };
    } else if (operation === 'summary') {
      call = {
        prompt: `Napiš krátký textový souhrn alba pro tiskovou zprávu a promo materiály.\n\nAlbum: "${albumTitle}"\nŽánry: ${genreList || 'neuvedeno'}\nPočet tracků: ${tracks.length}\nTracklist:\n${tracklist}\nUkázky textů:\n${lyricsContext || '(bez textů)'}\n\nSouhrn by měl být 2–3 odstavce: hudební styl a nálada, příběh alba, doporučení pro fanoušky. Odpovídej česky.`,
        response_json_schema: { type: "object", properties: { summary: { type: "string" }, tagline: { type: "string" }, mood_keywords: { type: "array", items: { type: "string" } } } }
      };
    } else if (operation === 'social') {
      call = {
        prompt: `Vytvoř popisky skladeb pro sociální sítě na základě analýzy nálady a textů.\n\nAlbum: "${albumTitle}"\nŽánry: ${genreList}\n\nPro každý track vytvoř krátký popis (1–2 věty) pro Instagram/TikTok bio.\n\nTracky a texty:\n${tracks.map((t) => `- "${t.title}": ${t.lyrics.slice(0, 200) || '(bez textu)'}`).join('\n')}\n\nOdpovídej česky.`,
        response_json_schema: { type: "object", properties: { track_descriptions: { type: "array", items: { type: "object", properties: { title: { type: "string" }, description: { type: "string" }, mood: { type: "string" } } } } } }
      };
    } else {
      call = {
        prompt: `Navrhni vizuální styl pro promo materiály alba na základě nálady hudby a textů.\n\nAlbum: "${albumTitle}"\nŽánry: ${genreList}\nUkázky textů:\n${lyricsContext || '(bez textů)'}\n\nNavrhni: barevnou paletu (5 konkrétních hex barev), typografický styl, náladu vizuálů, doporučení pro fotky, tip na video styl, referenční umělce/vizuály. Odpovídej česky.`,
        response_json_schema: { type: "object", properties: { color_palette: { type: "array", items: { type: "string" } }, typography: { type: "string" }, mood_description: { type: "string" }, photo_tips: { type: "array", items: { type: "string" } }, video_style: { type: "string" }, references: { type: "array", items: { type: "string" } } } }
      };
    }

    const result = await base44.asServiceRole.integrations.Core.InvokeLLM(call);
    return Response.json(result);
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}