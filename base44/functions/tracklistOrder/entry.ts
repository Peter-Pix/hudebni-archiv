import { createClientFromRequest } from 'npm:@base44/sdk@0.8.63';

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const input = Array.isArray(body.tracks) ? body.tracks.slice(0, 30) : [];
    const tracks = input.map((t) => ({
      title: String(t?.title || '').slice(0, 200),
      bpm: typeof t?.bpm === 'number' && Number.isFinite(t.bpm) ? t.bpm : null,
      key: String(t?.key || '').slice(0, 20),
      lyrics: String(t?.lyrics || '').slice(0, 200),
    }));
    if (!tracks.length) return Response.json({ error: 'Chybí skladby.' }, { status: 400 });

    const tracksInfo = tracks.map((t, i) =>
      `#${i + 1} "${t.title}" — BPM: ${t.bpm || '?'}, Tónina: ${t.key || '?'}, Text: ${t.lyrics || '(bez textu)'}`
    ).join('\n');

    const result = await base44.asServiceRole.integrations.Core.InvokeLLM({
      prompt: `Jsi hudební producent. Analyzuj tracklist alba a navrhni 3 varianty optimálního pořadí tracků. Identifikuj také nejslabší track.

Tracky:
${tracksInfo}

Pro každou variantu uveď: název varianty, popis (1 věta), pořadí tracků (čísla), a krátké odůvodnění.
Identifikuj nejméně vhodný track pro album a proč.
Odpovídej česky.`,
      response_json_schema: {
        type: "object",
        properties: {
          variants: {
            type: "array",
            items: {
              type: "object",
              properties: {
                name: { type: "string" },
                description: { type: "string" },
                order: { type: "array", items: { type: "number" } },
                rationale: { type: "string" }
              }
            }
          },
          weak_track: {
            type: "object",
            properties: {
              track_number: { type: "number" },
              title: { type: "string" },
              reason: { type: "string" }
            }
          },
          overall_notes: { type: "string" }
        }
      }
    });

    return Response.json(result);
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}