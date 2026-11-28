import { createClientFromRequest } from 'npm:@base44/sdk@0.8.63';

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const lyrics = typeof body.lyrics === 'string' ? body.lyrics.slice(0, 6000) : '';
    if (!lyrics.trim()) return Response.json({ error: 'Chybí text písně.' }, { status: 400 });

    const result = await base44.asServiceRole.integrations.Core.InvokeLLM({
      prompt: `Jsi asistent pro kontrolu textu písní. Zkontroluj následující text písně a najdi překlepy (ne záměrné stylizace jako odstraněná interpunkce, sleng, nebo opakování — jen skutečné překlepy). Vrať pouze pole slov která jsou překlepy.

Text:
${lyrics}`,
      response_json_schema: {
        type: "object",
        properties: {
          typos: { type: "array", items: { type: "string" } }
        }
      }
    });

    return Response.json(result);
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}