import { createClientFromRequest } from 'npm:@base44/sdk@0.8.37';
import { geminiModelOrNull, MAX_OUTPUT_TOKENS } from '../../shared/modelGuard.ts';
import { getCounter, checkLimits, increment } from '../../shared/usageGuard.ts';

function estimateTokens(systemPrompt, userMessage, content, data) {
  let inT = 0, outT = 0;
  if (data && data.usageMetadata) { inT = data.usageMetadata.promptTokenCount || 0; outT = data.usageMetadata.candidatesTokenCount || 0; }
  else if (data && data.usage) { inT = data.usage.prompt_tokens || 0; outT = data.usage.completion_tokens || 0; }
  else if (data && (data.prompt_eval_count != null || data.eval_count != null)) { inT = data.prompt_eval_count || 0; outT = data.eval_count || 0; }
  if (!inT) inT = Math.ceil(((systemPrompt || '') + (userMessage || '')).length / 3);
  if (!outT) outT = Math.ceil((content || '').length / 3);
  return { inT, outT };
}

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const apiKey = Deno.env.get('GEMINI_API_KEY');
    if (!apiKey) return Response.json({ error: 'GEMINI_API_KEY není nastavený v secrets' }, { status: 500 });

    const { model, systemPrompt, userMessage } = await req.json();

    const geminiModel = geminiModelOrNull(model);
    if (!geminiModel) return Response.json({ error: 'Neplatný model.' }, { status: 400 });

    const c = await getCounter(base44, user);
    const blocked = checkLimits(c, user);
    if (blocked) {
      return Response.json({ error: `Dosažen ${blocked.scope} limit AI volání (${blocked.used}/${blocked.limit}). Zkuste to zítra nebo přejděte na vyšší plán v Plánech.` }, { status: 429 });
    }

    const gRes = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${geminiModel}:generateContent?key=${apiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(60000),
      body: JSON.stringify({
        system_instruction: { parts: [{ text: systemPrompt || '' }] },
        contents: [{ parts: [{ text: userMessage || '' }] }],
        generationConfig: { maxOutputTokens: MAX_OUTPUT_TOKENS }
      })
    });

    if (!gRes.ok) {
      const errText = await gRes.text();
      return Response.json({ error: `Gemini API error (${gRes.status}): ${errText}` }, { status: gRes.status });
    }

    const data = await gRes.json();
    const content = data.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('') || '';
    const { inT, outT } = estimateTokens(systemPrompt, userMessage, content, data);
    await increment(base44, c, inT, outT);
    return Response.json({ content });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});