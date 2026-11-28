import { createClientFromRequest } from 'npm:@base44/sdk@0.8.63';

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const lyrics = typeof body.lyrics === 'string' ? body.lyrics.slice(0, 2000) : '';
    if (!lyrics.trim()) return Response.json({ error: 'Chybí text písně.' }, { status: 400 });

    const result = await base44.asServiceRole.integrations.Core.InvokeLLM({
      prompt: `Analyzuj emocionální náboj textu písně. Pro každou sekci (verse, chorus, bridge apod.) urči dominantní náladu a její intenzitu (0–10).
Doporuč také 3–4 vhodné barvy pro promo materiály na základě celkového emočního náboje.

Text:
${lyrics}

Odpovídej česky.`,
      response_json_schema: {
        type: "object",
        properties: {
          sections: {
            type: "array",
            items: {
              type: "object",
              properties: {
                name: { type: "string" },
                mood: { type: "string" },
                intensity: { type: "number" },
                note: { type: "string" }
              }
            }
          },
          overall_mood: { type: "string" },
          promo_colors: {
            type: "array",
            items: {
              type: "object",
              properties: {
                hex: { type: "string" },
                name: { type: "string" },
                reason: { type: "string" }
              }
            }
          },
          mood_summary: { type: "string" }
        }
      }
    });

    return Response.json(result);
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}