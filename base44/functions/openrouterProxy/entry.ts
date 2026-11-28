import { createClientFromRequest } from 'npm:@base44/sdk@0.8.37';
import { openRouterModelOrNull, MAX_OUTPUT_TOKENS } from '../../shared/modelGuard.ts';

const TIER_LIMITS = {
  free: { daily: 10, monthly: 100 },
  hobby: { daily: 100, monthly: 1000 },
  pro: { daily: 200, monthly: 5000 }
};

function todayStr() { return new Date().toISOString().slice(0, 10); }
function monthStr() { return new Date().toISOString().slice(0, 7); }

async function getCounter(base44, user) {
  const day = todayStr(), month = monthStr();
  let list = await base44.entities.UsageCounter.filter({ created_by_id: user.id });
  let c = list[0];
  if (!c) {
    return await base44.entities.UsageCounter.create({
      daily_count: 0, daily_date: day, monthly_count: 0, monthly_date: month,
      daily_input_tokens: 0, daily_output_tokens: 0, monthly_input_tokens: 0, monthly_output_tokens: 0
    });
  }
  let upd = {};
  if (c.daily_date !== day) { upd.daily_date = day; upd.daily_count = 0; upd.daily_input_tokens = 0; upd.daily_output_tokens = 0; }
  if (c.monthly_date !== month) { upd.monthly_date = month; upd.monthly_count = 0; upd.monthly_input_tokens = 0; upd.monthly_output_tokens = 0; }
  if (Object.keys(upd).length) {
    await base44.entities.UsageCounter.update(c.id, upd);
    c = { ...c, ...upd };
  }
  return c;
}

function checkLimits(c, user) {
  if (user.role === 'admin') return null;
  const limits = TIER_LIMITS[user.tier || 'free'];
  if (!limits) return null;
  if (c.daily_count >= limits.daily) return { scope: 'denní', limit: limits.daily, used: c.daily_count };
  if (c.monthly_count >= limits.monthly) return { scope: 'měsíční', limit: limits.monthly, used: c.monthly_count };
  return null;
}

function estimateTokens(systemPrompt, userMessage, content, data) {
  let inT = 0, outT = 0;
  if (data && data.usageMetadata) { inT = data.usageMetadata.promptTokenCount || 0; outT = data.usageMetadata.candidatesTokenCount || 0; }
  else if (data && data.usage) { inT = data.usage.prompt_tokens || 0; outT = data.usage.completion_tokens || 0; }
  else if (data && (data.prompt_eval_count != null || data.eval_count != null)) { inT = data.prompt_eval_count || 0; outT = data.eval_count || 0; }
  if (!inT) inT = Math.ceil(((systemPrompt || '') + (userMessage || '')).length / 3);
  if (!outT) outT = Math.ceil((content || '').length / 3);
  return { inT, outT };
}

async function increment(base44, c, inT, outT) {
  await base44.entities.UsageCounter.updateMany({ id: c.id }, {
    $inc: { daily_count: 1, monthly_count: 1, daily_input_tokens: inT, daily_output_tokens: outT, monthly_input_tokens: inT, monthly_output_tokens: outT }
  });
}

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const apiKey = Deno.env.get('OPENROUTER_API_KEY');
    if (!apiKey) {
      return Response.json({ error: 'OPENROUTER_API_KEY není nastavený v secrets' }, { status: 500 });
    }

    const { model, systemPrompt, userMessage, temperature } = await req.json();

    const orModel = openRouterModelOrNull(model);
    if (!orModel) return Response.json({ error: 'Neplatný model.' }, { status: 400 });

    const c = await getCounter(base44, user);
    const blocked = checkLimits(c, user);
    if (blocked) {
      return Response.json({ error: `Dosažen ${blocked.scope} limit AI volání (${blocked.used}/${blocked.limit}). Zkuste to zítra nebo přejděte na vyšší plán v Plánech.` }, { status: 429 });
    }

    const orRes = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
        'X-Title': 'Hudebni Archiv'
      },
      signal: AbortSignal.timeout(60000),
      body: JSON.stringify({
        model: orModel,
        stream: false,
        max_tokens: MAX_OUTPUT_TOKENS,
        temperature: typeof temperature === 'number' && Number.isFinite(temperature) ? Math.min(2, Math.max(0, temperature)) : 0.7,
        messages: [
          { role: 'system', content: systemPrompt || '' },
          { role: 'user', content: userMessage || '' }
        ]
      })
    });

    if (!orRes.ok) {
      const errText = await orRes.text();
      return Response.json({ error: `OpenRouter API error (${orRes.status}): ${errText}` }, { status: orRes.status });
    }

    const data = await orRes.json();
    const content = data.choices?.[0]?.message?.content || '';
    const { inT, outT } = estimateTokens(systemPrompt, userMessage, content, data);
    await increment(base44, c, inT, outT);
    return Response.json({ content });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});