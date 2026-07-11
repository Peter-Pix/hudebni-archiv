import { createClientFromRequest } from 'npm:@base44/sdk@0.8.31';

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
    return await base44.entities.UsageCounter.create({ daily_count: 0, daily_date: day, monthly_count: 0, monthly_date: month });
  }
  let upd = {};
  if (c.daily_date !== day) { upd.daily_date = day; upd.daily_count = 0; }
  if (c.monthly_date !== month) { upd.monthly_date = month; upd.monthly_count = 0; }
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

async function increment(base44, c) {
  await base44.entities.UsageCounter.updateMany({ id: c.id }, { $inc: { daily_count: 1, monthly_count: 1 } });
}

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const apiKey = Deno.env.get('GEMINI_API_KEY');
    if (!apiKey) return Response.json({ error: 'GEMINI_API_KEY není nastavený v secrets' }, { status: 500 });

    const { model, systemPrompt, userMessage } = await req.json();

    const c = await getCounter(base44, user);
    const blocked = checkLimits(c, user);
    if (blocked) {
      return Response.json({ error: `Dosažen ${blocked.scope} limit AI volání (${blocked.used}/${blocked.limit}). Zkuste to zítra nebo přejděte na vyšší plán v Plánech.` }, { status: 429 });
    }

    const geminiModel = model || 'gemini-3-flash-preview';
    const gRes = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${geminiModel}:generateContent?key=${apiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: systemPrompt || '' }] },
        contents: [{ parts: [{ text: userMessage || '' }] }]
      })
    });

    if (!gRes.ok) {
      const errText = await gRes.text();
      return Response.json({ error: `Gemini API error (${gRes.status}): ${errText}` }, { status: gRes.status });
    }

    const data = await gRes.json();
    const content = data.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('') || '';
    await increment(base44, c);
    return Response.json({ content });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});