import { createClientFromRequest } from 'npm:@base44/sdk@0.8.63';

const PLATFORMS = new Set(['instagram', 'tiktok', 'twitter', 'facebook']);

function safeUrl(value) {
  return typeof value === 'string' && value.startsWith('https://') ? value.slice(0, 500) : '';
}

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const operation = typeof body.operation === 'string' ? body.operation : '';
    const track = body.track || {};
    const title = String(track.title || '').slice(0, 200);
    if (!title) return Response.json({ error: 'Chybí skladba.' }, { status: 400 });

    const bpm = typeof track.bpm === 'number' && Number.isFinite(track.bpm) ? track.bpm : null;
    const key = String(track.key || '').slice(0, 20);
    const genre = Array.isArray(track.genre) ? track.genre.slice(0, 10).map((g) => String(g).slice(0, 40)) : [];
    const lyrics = String(track.lyrics || '').slice(0, 500);
    const coverImage = safeUrl(track.cover_image);

    if (operation === 'text') {
      const platform = PLATFORMS.has(body.platform) ? body.platform : 'instagram';
      const result = await base44.asServiceRole.integrations.Core.InvokeLLM({
        prompt: `Jsi expert na hudební marketing a sociální sítě. Vytvoř promo materiály pro skladbu na platformu ${platform}.

Skladba: "${title}"
BPM: ${bpm || 'neznámé'}
Tónina: ${key || 'neznámá'}
Žánr: ${genre.join(', ') || 'neznámý'}
Úryvek textu: ${lyrics || '(bez textu)'}

Vytvoř: caption, 3 různé varianty popisků (kratší, delší, emotivní), relevantní hashtags (15–20), nejlepší čas pro publikování, a tip na vizuál/video. Odpovídej česky.`,
        response_json_schema: {
          type: "object",
          properties: {
            captions: { type: "array", items: { type: "object", properties: { label: { type: "string" }, text: { type: "string" } } } },
            hashtags: { type: "array", items: { type: "string" } },
            best_time: { type: "string" },
            visual_tip: { type: "string" },
            strategy_note: { type: "string" }
          }
        }
      });
      return Response.json(result);
    }

    if (operation === 'image') {
      const result = await base44.asServiceRole.integrations.Core.GenerateImage({
        prompt: `Music single cover art for a song called "${title}". Genre: ${genre.join(', ') || 'electronic'}. Dark, moody, artistic, high quality album artwork, modern aesthetic, no text.`,
        existing_image_urls: coverImage ? [coverImage] : undefined
      });
      return Response.json(result);
    }

    return Response.json({ error: 'Neplatná operace.' }, { status: 400 });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}