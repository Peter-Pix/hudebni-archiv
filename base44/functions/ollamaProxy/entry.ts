import { createClientFromRequest } from 'npm:@base44/sdk@0.8.37';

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

function safeOllamaUrl(raw) {
  let u;
  try { u = new URL(raw); } catch { throw new Error('Invalid baseUrl'); }
  if (u.protocol !== 'https:' && u.protocol !== 'http:') throw new Error('baseUrl must use http or https');
  if (u.username || u.password) throw new Error('baseUrl must not contain credentials');
  const host = u.hostname.toLowerCase();
  const v4 = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (v4) {
    const a = Number(v4[1]); const b = Number(v4[2]);
    if (a === 0 || a === 10 || a === 127 || a >= 224 ||
        (a === 169 && b === 254) ||
        (a === 172 && b >= 16 && b <= 31) ||
        (a === 192 && b === 168) ||
        (a === 100 && b >= 64 && b <= 127)) {
      throw new Error('baseUrl host is not allowed');
    }
  } else if (host.includes(':')) {
    if (/^(\[)?(::1|0:0:0:0:0:0:0:0|fc|fd|fe80)/i.test(host)) throw new Error('baseUrl host is not allowed');
  } else if (host === 'localhost' || host.endsWith('.localhost') || host.endsWith('.local') || host.endsWith('.internal')) {
    throw new Error('baseUrl host is not allowed');
  }
  return u.href;
}

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const { apiKey, model, systemPrompt, userMessage, baseUrl } = await req.json();

    if (!apiKey) return Response.json({ error: 'Missing API key' }, { status: 400 });

    const c = await getCounter(base44, user);
    const blocked = checkLimits(c, user);
    if (blocked) {
      return Response.json({ error: `Dosažen ${blocked.scope} limit AI volání (${blocked.used}/${blocked.limit}). Zkuste to zítra nebo přejděte na vyšší plán v Plánech.` }, { status: 429 });
    }

    const url = safeOllamaUrl(baseUrl || 'https://ollama.com/api/chat');

    const ollamaRes = await fetch(url, {
      method: 'POST',
      redirect: 'error',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: model || 'llama3.2',
        stream: false,
        messages: [
          { role: 'system', content: systemPrompt || '' },
          { role: 'user', content: userMessage || '' }
        ]
      })
    });

    if (!ollamaRes.ok) {
      const errText = await ollamaRes.text();
      return Response.json({ error: `Ollama API error (${ollamaRes.status}): ${errText}` }, { status: ollamaRes.status });
    }

    const data = await ollamaRes.json();
    const content = data.message?.content || '';
    const { inT, outT } = estimateTokens(systemPrompt, userMessage, content, data);
    await increment(base44, c, inT, outT);
    return Response.json({ content });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});